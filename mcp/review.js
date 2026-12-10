import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

function escapeHtml(text) {
  return String(text ?? "").replace(/[&<>"']/g, char =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function externalUrl(value) {
  try {
    const url = new URL(value);
    if (["https:", "http:"].includes(url.protocol) && !url.username && !url.password) {
      return escapeHtml(url.href);
    }
  } catch {
    return "";
  }
  return "";
}

function paragraph(text, part, tag) {
  const { start, end } = part ?? {};
  if (!part || start === end) return escapeHtml(text);
  return escapeHtml(text.slice(0, start))
    + `<${tag}>${escapeHtml(text.slice(start, end))}</${tag}>`
    + escapeHtml(text.slice(end));
}

export function renderReview({ title, diff, entryUrl, label = "提交前预览" }) {
  const refItems = diff.addedReferences.map(ref => {
    const link = externalUrl(ref.url);
    const order = ref.orderNumber == null ? "" : `<span class="number">[${escapeHtml(ref.orderNumber)}]</span>`;
    const text = escapeHtml(ref.title);
    const citation = link ? `<a href="${link}" target="_blank" rel="noopener noreferrer">${text}</a>` : text;
    return `<li>${order}<div>${citation}${ref.site ? `<small>${escapeHtml(ref.site)}</small>` : ""}</div></li>`;
  }).join("");
  const entry = externalUrl(entryUrl);
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>${escapeHtml(title)} · 词条修改对比</title>
<style>
  :root { color-scheme: light; font-family: "PingFang SC", "Microsoft YaHei", system-ui, sans-serif; color: #19263d; background: #f5f7fb; }
  * { box-sizing: border-box; }
  body { margin: 0; }
  a { color: #214f9a; text-underline-offset: .22em; }
  a:hover { color: #153368; }
  a:focus-visible { outline: 2px solid #305fc6; outline-offset: 4px; }
  .bar { background: #152747; color: #fff; }
  .bar-inner, main { width: min(1140px, calc(100% - 72px)); margin-inline: auto; }
  .bar-inner { min-height: 61px; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
  .bar strong { font-size: 15px; font-weight: 670; letter-spacing: .06em; }
  .status { font-size: 13px; color: #e0eaff; display: flex; align-items: center; gap: 8px; }
  .status::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: #a6bfff; }
  main { padding-block: clamp(31px, 6vw, 65px); }
  .heading { display: flex; justify-content: space-between; align-items: end; gap: 14px; }
  h1 { margin: 0; font-size: clamp(29px, 4vw, 48px); line-height: 1.18; letter-spacing: -.04em; overflow-wrap: anywhere; }
  .entry-link { flex: none; font-size: 14px; padding-block: 6px; }
  .section { margin: 13px 0 27px; color: #55627a; font-size: 15px; }
  .comparison { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1px; border: 1px solid #d7dfeb; background: #d7dfeb; border-radius: 12px; overflow: clip; }
  .pane { background: #fff; }
  .pane h2 { position: sticky; top: 0; margin: 0; padding: 15px 25px; border-bottom: 1px solid #e0e6f0; background: #f9fafc; font-size: 15px; line-height: 1.5; }
  .label { display: inline-block; width: 23px; font: 700 18px ui-monospace, monospace; }
  .old .label { color: #a93838; }
  .new .label { color: #166346; }
  .paragraph { margin: 0; padding: 25px; min-height: 173px; font-size: clamp(15px, 1.4vw, 17px); line-height: 2; white-space: pre-wrap; overflow-wrap: anywhere; }
  del, ins { font-weight: 630; text-decoration: none; border-radius: 3px; box-decoration-break: clone; -webkit-box-decoration-break: clone; }
  del { color: #842627; background: #fbe4e4; box-shadow: inset 0 -2px #dc8e8c; }
  ins { color: #11563b; background: #dcf4e6; box-shadow: inset 0 -2px #7bbd9a; }
  .references { margin-top: 32px; border-top: 1px solid #d7dfeb; padding: 22px 0; }
  .references h2 { margin: 0 0 12px; font-size: 15px; }
  .references p, small { display: block; margin: 0; font-size: 14px; color: #55627a; }
  .references ul { list-style: none; margin: 0; padding: 0; }
  .references li { display: flex; gap: 12px; padding: 8px 0; overflow-wrap: anywhere; }
  .number { color: #214f9a; font-variant-numeric: tabular-nums; }
  @media (max-width: 680px) {
    .bar-inner, main { width: calc(100% - 32px); }
    .comparison { grid-template-columns: 1fr; }
    .pane h2 { padding: 12px 16px; }
    .paragraph { padding: 16px; min-height: auto; }
    .section { margin-bottom: 19px; }
  }
  @media print {
    :root, .pane h2 { background: #fff; }
    .bar { background: #fff; color: #19263d; }
    .status { color: #19263d; }
    .entry-link { display: none; }
    del, ins { print-color-adjust: exact; }
  }
</style>
</head>
<body>
<header class="bar"><div class="bar-inner"><strong>词条修改对比</strong><span class="status">${escapeHtml(label)}</span></div></header>
<main>
  <div class="heading">
    <h1>${escapeHtml(title)}</h1>
    ${entry ? `<a class="entry-link" href="${entry}" target="_blank" rel="noopener noreferrer">打开原词条 ↗</a>` : ""}
  </div>
  <p class="section">正文 / ${escapeHtml(diff.section || "未命名章节")}</p>
  <section class="comparison" aria-label="正文前后对比">
    <article class="pane old"><h2><span class="label" aria-hidden="true">−</span>修改前</h2><p class="paragraph">${paragraph(diff.before, diff.change?.before, "del")}</p></article>
    <article class="pane new"><h2><span class="label" aria-hidden="true">+</span>修改后</h2><p class="paragraph">${paragraph(diff.after, diff.change?.after, "ins")}</p></article>
  </section>
  <section class="references"><h2>新增参考资料</h2>${refItems ? `<ul>${refItems}</ul>` : "<p>无新增参考资料</p>"}</section>
</main>
</body>
</html>
`;
}

export async function saveReview(data) {
  const directory = await mkdtemp(join(tmpdir(), "baike-review-"));
  const path = join(directory, "review.html");
  await writeFile(path, renderReview(data), { mode: 0o600 });
  return { reviewPath: path, reviewUrl: pathToFileURL(path).href };
}
