import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { chromium } from "playwright";
import { applyEdit, openEditor, preview, saveDraft, submitVersion } from "./browser.js";
import { checkEdit, prepare } from "./editor.js";
import { auditRecords } from "./audit.js";

const fixture = JSON.parse(await readFile(new URL("../docs/samples/editor/draft-roundtrip.json", import.meta.url)));
const original = structuredClone(fixture.previewData);
original.lemmaContent.html = original.lemmaContent.html.replace("开展活动", "开展会动");
const edit = prepare(original, {
  paragraphId: "paragraph-01", original: fixture.edit.from, replacement: fixture.edit.to
});

test("检查草稿往返数据、重复原文和丢失模块", () => {
  const reopened = structuredClone(fixture.previewData);
  reopened.isBaikeV6 = 1;
  delete reopened.lemmaContent.module["image-01"].data.picStatus;
  const diff = checkEdit(original, reopened, edit);
  assert.equal(diff.section, "活动场地");
  assert.equal(diff.before, "社团在示例校区开展会动。");
  assert.equal(diff.after, "社团在示例校区开展活动。");
  assert.equal(diff.before.slice(diff.change.before.start, diff.change.before.end), "会动");
  assert.equal(diff.after.slice(diff.change.after.start, diff.change.after.end), "活动");
  assert.deepEqual(diff.addedReferences, []);
  delete reopened.lemmaContent.module["image-01"];
  assert.throws(() => checkEdit(original, reopened, edit), /模块/);
  assert.throws(() => prepare(original, { paragraphId: edit.paragraphId, original: "不在段落", replacement: "改" }), /恰好/);
});

test("stdio 客户端发现工具并收到结构化输入校验", async () => {
  const client = new Client({ name: "test-client", version: "1.0.0" });
  await client.connect(new StdioClientTransport({
    command: process.execPath, args: [new URL("server.js", import.meta.url).pathname], stderr: "pipe"
  }));
  try {
    const list = await client.listTools();
    assert.deepEqual(list.tools.map(tool => tool.name), [
      "baike_open_login", "baike_get_audit", "baike_get_entry", "baike_prepare_edit",
      "baike_preview_edit", "baike_save_draft", "baike_submit_edit"
    ]);
    assert.ok(list.tools.every(tool => tool.inputSchema.type === "object"));
    const result = await client.callTool({ name: "baike_save_draft", arguments: { editId: "wrong" } });
    assert.equal(result.isError, true);
    const submit = await client.callTool({ name: "baike_submit_edit", arguments: {
      editId: "00000000-0000-4000-8000-000000000000", reason: "更正措辞"
    } });
    assert.ok(submit.isError);
  } finally {
    await client.close();
  }
});

test("正式送审填写原因并区分受理、接口拒绝和未知结果", async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage();
  const responses = [
    { errno: 0, status: true },
    { errno: 470002 },
    {}
  ];
  const reasons = [];
  const statuses = [];
  try {
    await page.route("https://baike.baidu.com/editor/**", route => {
      if (route.request().method() === "POST") {
        reasons.push(new URLSearchParams(route.request().postData()).get("modifyReason"));
        return route.fulfill({ json: responses.shift() });
      }
      return route.fulfill({ contentType: "text/html", body: `<!doctype html><meta charset="utf-8">
        <button onclick="document.querySelector('dialog').showModal()">提交</button>
        <dialog>词条修改原因<textarea placeholder="输入其他原因..."></textarea>
          <button onclick="fetch('/editor/submit/versionsubmit', {
            method:'POST', body:new URLSearchParams({modifyReason:document.querySelector('textarea').value})
          })">提交</button>
        </dialog>` });
    });
    let attempts = 0;
    for (const reason of ["更正措辞", "补充来源", "整理排版"]) {
      await page.goto("https://baike.baidu.com/editor/load/editload");
      statuses.push(await submitVersion(page, reason, () => { attempts++; }));
    }
    assert.deepEqual(reasons, ["更正措辞", "补充来源", "整理排版"]);
    assert.equal(attempts, 3);
    assert.deepEqual(statuses, [
      { status: "submitted" },
      { status: "submission_rejected", errno: 470002 },
      { status: "submission_unknown" }
    ]);
  } finally {
    await browser.close();
  }
});

test("驳回记录按词条 ID 和页码过滤，原因转成纯文本", () => {
  const row = {
    lemmaId: 101, lemmaTitle: "测试义项", commitId: 300, createTime: 1700000000,
    url: "/item/example/101?private=sample",
    reasons: [{ desc: "<h2>来源不足</h2><p>请补充A &amp; B<br>核对原文</p><script>ignore</script>" }],
    mentorComment: [{ reasonTitle: "标题过宽", reasonCnt: 1 }],
    extData: { notifyTel: "PRIVATE" }
  };
  const data = { errno: 0, data: { range: [1, 2], pages: {
    1: [row], 2: [row, { ...row, lemmaId: 102 }]
  } } };
  const query = { lemmaId: "101", fromPage: 2, pageCount: 1 };
  const matches = auditRecords(data, "rejected", query);
  assert.equal(matches.length, 1);
  assert.deepEqual(matches[0].reasons, ["来源不足\n请补充A & B\n核对原文"]);
  assert.deepEqual(matches[0].mentorComments, [{ title: "标题过宽", count: 1 }]);
  assert.equal(matches[0].url, "https://baike.baidu.com/item/example/101");
  assert.equal(JSON.stringify(matches).includes("PRIVATE"), false);
  assert.throws(() => auditRecords({ errno: 1234 }, "rejected", query), /未返回有效/);
});

test("Chrome 走通表单预览、局部编辑、草稿保存和重开", async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const context = await browser.newContext();
  let draft;
  const pageHtml = data => `<!doctype html><meta charset="utf-8">
    <div id="J-lemma-main-content"><div id="body" contenteditable="true">${data.lemmaContent.html}</div></div>
    <form action="/editor/preview/preview?t=1" method="post" target="_blank">
      <input name="data" type="hidden"><button>预览</button>
    </form>
    <button id="save">存草稿</button>
    <div id="J-editor-top-bar"><button title="参考资料" onclick="document.querySelector('#add').hidden=false">引用</button></div>
    <button id="add" hidden onclick="document.querySelector('dialog').showModal()">添加新参考资料</button>
    <dialog><input placeholder="输入网址"><input placeholder="文章名字"><input placeholder="网站名称">
    <button id="confirm">确定</button></dialog>
    <script>
      const snapshot = ${JSON.stringify(data)};
      function collect() {
        snapshot.lemmaContent.html = document.querySelector("#body").innerHTML;
        return JSON.stringify(snapshot);
      }
      document.querySelector("form").onsubmit = () => {
        document.querySelector("input[name=data]").value = collect();
      };
      document.querySelector("#save").onclick = () => fetch("/editor/draft/draftsubmit", {
        method: "POST", body: new URLSearchParams({ data: collect() })
      });
      document.querySelector("#confirm").onclick = () => {
        const [url, title, site] = [...document.querySelectorAll("dialog input")].map(input => input.value);
        snapshot.lemmaReference[1] = { uuid: "ref-02", orderNumber: 2, url, title, site };
        const anchor = document.createElement("img");
        anchor.className = "scapegoat-ref";
        anchor.dataset.id = "ref-02";
        anchor.src = "/ref/2.svg";
        document.querySelector("p[data-id='paragraph-01']").append(anchor);
        document.querySelector("dialog").close();
      };
    </script>`;
  try {
    await context.route("https://baike.baidu.com/editor/**", async route => {
      const request = route.request();
      const path = new URL(request.url()).pathname;
      if (path === "/editor/preview/preview") {
        await route.fulfill({ contentType: "text/html", body: "<p>服务端预览</p>" });
      } else if (path === "/editor/draft/draftsubmit") {
        draft = JSON.parse(new URLSearchParams(request.postData()).get("data"));
        await route.fulfill({ json: { errno: 0, data: { draftId: 601 } } });
      } else {
        await route.fulfill({ contentType: "text/html", body: pageHtml(draft ?? original) });
      }
    });
    const page = await openEditor(context, { url: "https://baike.baidu.com/item/example/101" });
    const { snapshot: baseline } = await preview(page);
    await applyEdit(page, edit);
    const { snapshot: edited } = await preview(page);
    checkEdit(baseline, edited, edit);
    assert.equal(await saveDraft(page), "601");
    const reopened = await openEditor(context, { draftId: "601" });
    const { snapshot: draftBaseline } = await preview(reopened);
    checkEdit(baseline, draftBaseline, edit);
    const secondEdit = prepare(draftBaseline, {
      paragraphId: "paragraph-01", original: "示例校区", replacement: "示例学校",
      source: { url: "https://example.invalid/source", title: "示例来源", site: "示例站点" }
    });
    await applyEdit(reopened, secondEdit);
    const diff = checkEdit(draftBaseline, (await preview(reopened)).snapshot, secondEdit);
    assert.deepEqual(diff.addedReferences, [{ ...secondEdit.source, orderNumber: 2 }]);
    assert.equal(await saveDraft(reopened), "601");
    const updated = await openEditor(context, { draftId: "601" });
    checkEdit(draftBaseline, (await preview(updated)).snapshot, secondEdit);
  } finally {
    await browser.close();
  }
});
