import { chromium } from "playwright";
import { fileURLToPath } from "node:url";

const origin = "https://baike.baidu.com";
const timeout = 12000;
const isPath = (url, path) => {
  const parsed = new URL(url);
  return parsed.origin === origin && parsed.pathname === path;
};

export function editorUrl({ url, draftId }) {
  if (draftId) {
    const parameters = new URLSearchParams({ type: "draft", draftId, entry: "us_draft" });
    return origin + "/editor/draft/draftload?" + parameters;
  }
  let item;
  try { item = new URL(url); } catch { throw new Error("请提供包含词条 ID 的百度百科链接。"); }
  const match = /^\/item\/([^/]+)\/(\d+)\/?$/.exec(item.pathname);
  if (item.origin !== origin || !match) throw new Error("请提供包含词条 ID 的百度百科链接。");
  const parameters = new URLSearchParams({
    lemmaTitle: decodeURIComponent(match[1]), lemmaId: match[2], entry: "lemma_pc"
  });
  return origin + "/editor/load/editload?" + parameters;
}

export async function launchBrowser() {
  const options = { headless: false, channel: "chrome", timeout: 20000 };
  const context = await chromium.launchPersistentContext(
    process.env.BAIKE_PROFILE || fileURLToPath(new URL(".browser-profile", import.meta.url)), options
  );
  context.setDefaultTimeout(timeout);
  context.setDefaultNavigationTimeout(25000);
  return context;
}

export async function openEditor(context, selector) {
  const page = await context.newPage();
  try {
    const url = editorUrl(selector);
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: "预览", exact: true }).waitFor();
    if (!isPath(page.url(), new URL(url).pathname)) throw new Error("编辑页跳转到了其他页面。");
    const draftPrompt = page.getByRole("dialog").filter({
      hasText: "该词条有草稿，是否要恢复草稿内容进行编辑？", visible: true
    });
    if (!selector.draftId && await draftPrompt.isVisible()) {
      await draftPrompt.getByText("取消", { exact: true }).click();
      await draftPrompt.waitFor({ state: "hidden" });
    }
    const skipGuide = page.getByText("跳过引导", { exact: true });
    if (await skipGuide.isVisible()) {
      await skipGuide.click();
      await skipGuide.waitFor({ state: "hidden" });
    }
    return page;
  } catch {
    await page.close();
    throw new Error("无法打开百度百科编辑器。请在 MCP 的 Chrome 窗口登录，并确认词条可编辑。");
  }
}

export async function preview(page, { keepOpen = false } = {}) {
  const formRequest = page.context().waitForEvent("request", {
    predicate: request => request.method() === "POST"
      && isPath(request.url(), "/editor/preview/preview"),
    timeout
  });
  const popupPromise = page.waitForEvent("popup", { timeout });
  const [request, popup] = await Promise.all([
    formRequest, popupPromise, page.getByRole("button", { name: "预览", exact: true }).click()
  ]);
  try {
    await popup.waitForLoadState("domcontentloaded");
    const response = await request.response();
    if (!response?.ok() || popup.url() !== request.url()) {
      throw new Error("百度百科预览页加载失败。");
    }
    const raw = new URLSearchParams(request.postData() ?? "").get("data");
    const snapshot = JSON.parse(raw ?? "null");
    if (!snapshot?.lemmaInfo?.versionId || typeof snapshot.lemmaContent?.html !== "string"
        || !snapshot.lemmaContent.module || !snapshot.lemmaReference) {
      throw new Error("预览表单没有返回可识别的整页快照。");
    }
    return { snapshot, url: popup.url() };
  } finally {
    if (!keepOpen) await popup.close();
  }
}

export async function applyEdit(page, edit) {
  const paragraph = page.locator(`#J-lemma-main-content p[data-id=${JSON.stringify(edit.paragraphId)}]`);
  await paragraph.click();
  const selected = await paragraph.evaluateAll((nodes, { paragraphId, original, before }) => {
    const matches = nodes.filter(node => node.getAttribute("data-id") === paragraphId);
    if (matches.length !== 1 || matches[0].textContent.replace(/\u200b/g, "") !== before) return false;
    const target = matches[0];
    const editable = target.closest('[contenteditable="true"]');
    if (!editable) return false;
    editable.focus();
    const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const start = node.data.indexOf(original);
      if (start === -1) continue;
      const range = document.createRange();
      range.setStart(node, start);
      range.setEnd(node, start + original.length);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      return true;
    }
    return false;
  }, edit);
  if (!selected) throw new Error("编辑器无法安全选中目标文字。请重新读取或选择不跨格式节点的原文。");
  if (edit.original !== edit.replacement) {
    if (edit.replacement) await page.keyboard.insertText(edit.replacement);
    else await page.keyboard.press("Backspace");
  } else if (edit.source) {
    await page.keyboard.press("ArrowRight");
  }
  if (!edit.source) return;

  const toolbar = page.locator("#J-editor-top-bar");
  const referenceMenu = toolbar.locator('[title*="参考资料"], [aria-label*="参考资料"], [class*="ref-btn_"]').first();
  const addReference = page.getByText("添加新参考资料", { exact: true });
  try {
    await referenceMenu.and(toolbar.locator(":not(.disabled)")).waitFor({ timeout: 3000 });
  } catch {
    throw new Error("百度百科编辑器当前未启用参考资料工具。");
  }
  await referenceMenu.hover();
  if (await addReference.isVisible()) {
    await addReference.click();
  } else if ((await referenceMenu.getAttribute("class"))?.includes("ref-btn_")) {
    // Activate the rendered menu action without moving focus away from the text selection.
    await addReference.dispatchEvent("click");
  } else {
    await referenceMenu.click();
    await addReference.click();
  }
  const dialog = page.getByRole("dialog").filter({ visible: true });
  const field = (name, label) => dialog.locator(`input[name="${name}"]:visible`)
    .or(dialog.getByPlaceholder(label, { exact: true })).first();
  const urlField = field("url", "输入网址");
  const resolved = page.waitForResponse(response =>
    isPath(response.url(), "/api/wikisubmit/geturlinfos"), { timeout: 5000 }).catch(() => null);
  await urlField.fill(edit.source.url);
  await urlField.press("Tab");
  await resolved;
  await field("title", "文章名字").fill(edit.source.title);
  await field("site", "网站名称").fill(edit.source.site);
  const confirm = dialog.getByText("确定", { exact: true });
  await confirm.click();
  await dialog.waitFor({ state: "hidden" });
}

export async function saveDraft(page) {
  const [response] = await Promise.all([
    page.waitForResponse(response =>
      response.request().method() === "POST" && isPath(response.url(), "/editor/draft/draftsubmit")),
    page.getByRole("button", { name: "存草稿", exact: true }).click()
  ]).catch(() => { throw new Error("草稿保存结果待确认，请先在个人中心核对。"); });
  const result = await response.json().catch(() => null);
  if (!result) throw new Error("草稿保存结果待确认，请先在个人中心核对。");
  const id = String(result.data?.draftId ?? "");
  if (response.ok() && result.errno === 0 && /^\d+$/.test(id)) return id;
  if (result.errno === 0) throw new Error("百度百科返回成功，草稿编号待从个人中心核对。");
  throw new Error(`百度百科未确认保存，错误码 ${Number(result.errno) || "未知"}。`);
}

export async function submitVersion(page, reason, onAttempt) {
  await page.getByRole("button", { name: "提交", exact: true }).click();
  const dialog = page.getByRole("dialog").filter({ hasText: "词条修改原因", visible: true });
  try {
    await dialog.getByPlaceholder("输入其他原因...").fill(reason);
  } catch {
    throw new Error("百度百科尚未进入修改原因弹窗，请查看编辑器中的提交前检查。");
  }

  const response = page.waitForResponse(result =>
    result.request().method() === "POST" && isPath(result.url(), "/editor/submit/versionsubmit"),
  { timeout: 18000 }).catch(() => null);
  onAttempt();
  const [result] = await Promise.all([
    response,
    dialog.getByRole("button", { name: "提交", exact: true }).click().catch(() => null)
  ]);
  const body = await result?.json().catch(() => null);
  if (result?.ok() && body?.errno === 0 && body.status === true) return { status: "submitted" };
  if (Number.isInteger(body?.errno) && body.errno !== 0) {
    return { status: "submission_rejected", errno: body.errno };
  }
  return { status: "submission_unknown" };
}
