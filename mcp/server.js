import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { checkEdit, editDiff, paragraphs, prepare } from "./editor.js";
import { applyEdit, launchBrowser, openEditor, preview, saveDraft, submitVersion } from "./browser.js";
import { auditStatuses, queryAudit } from "./audit.js";
import { saveReview } from "./review.js";

const server = new McpServer({ name: "baidubaike-editor", version: "0.1.0" });
const snapshots = new Map();
const edits = new Map();
let browser;
let queue = Promise.resolve();

async function context() {
  if (browser) return browser;
  browser = await launchBrowser();
  browser.once("close", () => { browser = undefined; });
  return browser;
}

function tool(name, description, inputSchema, handler) {
  server.registerTool(name, { description, inputSchema }, input => {
    const result = queue.then(async () => {
      try {
        const data = await handler(input);
        return { content: [{ type: "text", text: JSON.stringify(data) }], structuredContent: data };
      } catch (error) {
        const message = error instanceof Error ? error.message.split("\n")[0] : "操作失败。";
        return { isError: true, content: [{ type: "text", text: message }] };
      }
    });
    queue = result.then(() => undefined);
    return result;
  });
}

tool("baike_open_login", "打开本地 Chrome 中的百度百科页面，供用户登录。", z.object({}), async () => {
  const page = await (await context()).newPage();
  await page.goto("https://baike.baidu.com/", { waitUntil: "domcontentloaded" });
  return { url: page.url(), message: "请在此 Chrome 窗口中登录百度百科，完成后再调用读取工具。" };
});

async function readSnapshot(selector) {
  const page = await openEditor(await context(), selector);
  try {
    return (await preview(page)).snapshot;
  } finally {
    await page.close();
  }
}

const draftId = z.string().regex(/^\d+$/);
tool("baike_get_audit", "查询当前百度账号的审核中、已通过和未通过版本。未通过记录会附上可用的驳回说明和导师评语。",
  z.strictObject({
    lemmaId: draftId.optional(),
    title: z.string().trim().min(1).optional(),
    status: z.enum(auditStatuses).optional(),
    fromPage: z.number().int().min(1).max(10000).default(1),
    pageCount: z.number().int().min(1).max(10).default(3),
    limit: z.number().int().min(1).max(50).default(10)
  }), async input => queryAudit(await context(), input));

const selector = z.strictObject({ url: z.string().url().optional(), draftId: draftId.optional() });
tool("baike_get_entry", "从百度百科词条直链或草稿 ID 读取可编辑的正文和版本。",
  selector, async input => {
    if (Boolean(input.url) === Boolean(input.draftId)) {
      throw new Error("请提供一个词条链接或一个草稿 ID。");
    }
    const data = await readSnapshot(input);
    const snapshotId = randomUUID();
    snapshots.set(snapshotId, { data, selector: input });
    return {
      snapshotId, ...data.lemmaInfo,
      paragraphs: paragraphs(data),
      references: Object.values(data.lemmaReference).map(({ uuid, title, name, orderNumber }) =>
        ({ uuid, title: title || name, orderNumber }))
    };
  });

tool("baike_prepare_edit", "以指定段落的唯一原文准备局部编辑。提供来源时在改动位置插入参考资料。",
  z.object({
    snapshotId: z.string().uuid(), paragraphId: z.string().min(1),
    original: z.string().min(1), replacement: z.string().regex(/^[^\r\n]*$/),
    source: z.object({
      url: z.string().url().refine(value => /^https?:\/\//i.test(value)),
      title: z.string().min(1), site: z.string().min(1)
    }).optional()
  }), async input => {
    const base = snapshots.get(input.snapshotId);
    if (!base) throw new Error("此快照已失效，请重新读取。");
    const edit = prepare(base.data, input);
    const editId = randomUUID();
    edits.set(editId, { base, edit, state: "prepared" });
    return { editId, paragraphId: edit.paragraphId, before: edit.before, after: edit.after,
      source: edit.source, diff: editDiff(edit) };
  });

function getEdit(id) {
  const entry = edits.get(id);
  if (!entry) throw new Error("此编辑已失效，请重新读取和准备改动。");
  return entry;
}

function checkBaseline(base, live) {
  for (const key of ["lemmaInfo", "lemmaContent"]) {
    const before = key === "lemmaContent" ? base[key].html : base[key];
    const now = key === "lemmaContent" ? live[key].html : live[key];
    if (!isDeepStrictEqual(before, now)) throw new Error("词条版本或草稿正文已经变化，请重新读取。");
  }
}

async function checkPublishedVersion(base) {
  const { lemmaId, lemmaTitle, versionId } = base.lemmaInfo;
  const path = `/item/${encodeURIComponent(lemmaTitle)}/${lemmaId}`;
  const published = await readSnapshot({ url: "https://baike.baidu.com" + path });
  if (String(published.lemmaInfo.lemmaId) !== String(lemmaId)
      || String(published.lemmaInfo.versionId) !== String(versionId)) {
    throw new Error("正式词条的基准版本已变化，请重新读取后处理草稿。");
  }
}

const editInput = z.object({ editId: z.string().uuid() });
tool("baike_preview_edit", "打开百度百科预览并返回经核对的完整段落对比、改动位置和新增引用。可在正式送审前展示给用户。",
  editInput, async ({ editId }) => {
    const entry = getEdit(editId);
    if (entry.state === "previewed") return entry.previewResult;
    if (entry.state !== "prepared") throw new Error("此编辑已尝试保存，请重新读取草稿。");
    const page = await openEditor(await context(), entry.base.selector);
    try {
      checkBaseline(entry.base.data, (await preview(page)).snapshot);
      await applyEdit(page, entry.edit);
      const result = await preview(page, { keepOpen: true });
      const diff = checkEdit(entry.base.data, result.snapshot, entry.edit);
      const { lemmaTitle, lemmaId } = result.snapshot.lemmaInfo;
      const entryUrl = `https://baike.baidu.com/item/${encodeURIComponent(lemmaTitle)}/${lemmaId}`;
      const review = await saveReview({ title: lemmaTitle, diff, entryUrl });
      const reviewTab = await page.context().newPage();
      const reviewOpened = await reviewTab.goto(review.reviewUrl).then(() => true, async () => {
        await reviewTab.close();
        return false;
      });
      const previewResult = { editId, previewUrl: result.url, ...review, reviewOpened, diff };
      Object.assign(entry, { page, previewResult, state: "previewed" });
      return previewResult;
    } catch (error) {
      await page.close();
      throw error;
    }
  });

tool("baike_save_draft", "保存已预览的编辑，并重开草稿校验正文、引用和模块。",
  editInput, async ({ editId }) => {
    const entry = getEdit(editId);
    if (entry.state === "saved") return entry.result;
    if (entry.state !== "previewed") throw new Error("请先完成预览，或在草稿箱核对上一次写入。");
    if (entry.submissionResult) throw new Error("已尝试正式送审，请先核对审核记录。");
    checkBaseline(entry.base.data, await readSnapshot(entry.base.selector));
    if (entry.base.selector.draftId) await checkPublishedVersion(entry.base.data);
    checkEdit(entry.base.data, (await preview(entry.page)).snapshot, entry.edit);
    entry.state = "attempted";
    const id = await saveDraft(entry.page);
    entry.result = { draftId: id, draftUrl: `https://baike.baidu.com/usercenter/lemmas#drafts`, verified: false };
    entry.state = "saved";
    try {
      const saved = await readSnapshot({ draftId: id });
      checkEdit(entry.base.data, saved, entry.edit);
      entry.savedSnapshot = saved;
      entry.result.verified = true;
      if (entry.base.selector.draftId && entry.base.selector.draftId !== id) {
        entry.result.message = "百科返回了新的草稿 ID，请在草稿箱核对原记录。";
      }
    } catch {
      entry.result.message = "草稿已保存，重开验证未通过，请在草稿箱核对。";
    }
    await entry.page.close();
    return entry.result;
  });

tool("baike_submit_edit", "按用户要求将已预览的改动正式提交百度百科审核，返回送审结果。",
  z.strictObject({ editId: z.string().uuid(), reason: z.string().trim().min(1).max(200) }),
  async ({ editId, reason }) => {
    const entry = getEdit(editId);
    if (entry.submissionResult) return entry.submissionResult;
    if (entry.state !== "previewed" && !entry.savedSnapshot) {
      throw new Error("请先预览，或重新读取并核对草稿。");
    }
    const saved = entry.savedSnapshot;
    const activeSelector = saved ? { draftId: entry.result.draftId } : entry.base.selector;
    checkBaseline(saved ?? entry.base.data, await readSnapshot(activeSelector));
    if (activeSelector.draftId) await checkPublishedVersion(entry.base.data);

    const page = saved ? await openEditor(await context(), activeSelector) : entry.page;
    const details = {
      editId, lemmaId: String(entry.base.data.lemmaInfo.lemmaId),
      auditUrl: "https://baike.baidu.com/usercenter/lemmas#auditing"
    };
    try {
      const { snapshot } = await preview(page);
      if (saved) checkBaseline(saved, snapshot);
      checkEdit(entry.base.data, snapshot, entry.edit);
      const outcome = await submitVersion(page, reason, () => {
        entry.submissionResult = { ...details, status: "submission_unknown" };
      });
      entry.submissionResult = { ...details, ...outcome };
      return entry.submissionResult;
    } finally {
      if (saved || entry.submissionResult) await page.close().catch(() => {});
    }
  });

await server.connect(new StdioServerTransport());
process.stdin.once("end", () => browser?.close().catch(() => {}));
