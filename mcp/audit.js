import { parseFragment } from "parse5";

const origin = "https://baike.baidu.com";
const listPath = "/api/usercenter/getlemmas";
export const auditStatuses = ["auditing", "passed", "rejected"];

function plainText(markup) {
  if (typeof markup !== "string") return "";
  const read = node => {
    if (node.nodeName === "#text") return node.value;
    if (["script", "style", "template"].includes(node.tagName)) return "";
    if (node.tagName === "br") return "\n";
    const text = (node.childNodes ?? []).map(read).join("");
    return /^(h[1-6]|p|div|li)$/.test(node.tagName ?? "") ? `${text}\n` : text;
  };
  return read(parseFragment(markup)).split("\n").map(line => line.trim()).filter(Boolean).join("\n");
}

function publicItemUrl(value) {
  if (typeof value !== "string" || !value) return undefined;
  try {
    const url = new URL(value, origin);
    if (url.origin === origin && url.pathname.startsWith("/item/")) return url.origin + url.pathname;
  } catch {
    return undefined;
  }
}

export function auditRecords(data, status, { lemmaId, title, fromPage, pageCount }) {
  if (data?.errno !== 0 || !Array.isArray(data.data?.range) || data.data.range.length !== 2
      || !data.data.range.every(Number.isInteger)) {
    throw new Error(`百度百科未返回有效的 ${status} 列表，请检查登录状态。`);
  }
  const pages = data.data.pages ?? {};
  return Object.entries(pages).flatMap(([page, rows]) => {
    const number = Number(page);
    if (number < fromPage || number >= fromPage + pageCount || !Array.isArray(rows)) return [];
    return rows.filter(row => row
      && (!lemmaId || String(row.lemmaId) === lemmaId)
      && (!title || row.lemmaTitle === title))
      .map(row => ({
        status,
        lemmaId: row.lemmaId == null ? undefined : String(row.lemmaId),
        title: row.lemmaTitle,
        description: row.lemmaDesc,
        url: publicItemUrl(row.url),
        commitId: row.commitId == null ? undefined : String(row.commitId),
        versionId: row.versionId == null ? undefined : String(row.versionId),
        submittedAt: timestamp(row.createTime),
        auditedAt: timestamp(row.auditTime),
        ...(status === "rejected" ? {
          reasons: (Array.isArray(row.reasons) ? row.reasons : [])
            .map(reason => plainText(reason?.desc)).filter(Boolean),
          mentorComments: (Array.isArray(row.mentorComment) ? row.mentorComment : [])
            .map(comment => ({ title: plainText(comment?.reasonTitle), count: comment?.reasonCnt }))
            .filter(comment => comment.title)
        } : {})
      }));
  });
}

function timestamp(value) {
  const seconds = Number(value);
  return Number.isInteger(seconds) && seconds > 0 && seconds < 100000000000
    ? new Date(seconds * 1000).toISOString() : undefined;
}

async function readStatus(context, status, query) {
  const page = await context.newPage();
  try {
    const responsePromise = page.waitForResponse(response => {
      const url = new URL(response.url());
      return url.origin === origin && url.pathname === listPath
        && response.request().method() === "GET" && url.searchParams.get("type") === status;
    }, { timeout: 12000 }).catch(() => null);
    await page.goto(`${origin}/usercenter/lemmas#${status}`, { waitUntil: "domcontentloaded" });
    const response = await responsePromise;
    if (!response?.ok()) throw new Error(`无法读取 ${status} 列表，请先在 MCP 的 Chrome 窗口登录百度百科。`);
    const url = new URL(response.url());
    const from = Number(url.searchParams.get("from"));
    const count = Number(url.searchParams.get("count"));
    const covered = query.fromPage >= from && query.fromPage + query.pageCount <= from + count;
    const result = covered ? await response.json() : await page.evaluate(async ({ url, fromPage, pageCount }) => {
      const target = new URL(url);
      target.searchParams.set("from", String(fromPage));
      target.searchParams.set("count", String(pageCount));
      target.searchParams.set("_", String(Date.now()));
      const response = await fetch(target, { credentials: "same-origin", signal: AbortSignal.timeout(12000) });
      return response.ok ? response.json() : null;
    }, { url: response.url(), fromPage: query.fromPage, pageCount: query.pageCount }).catch(() => null);
    return auditRecords(result, status, query);
  } finally {
    await page.close();
  }
}

export async function queryAudit(context, { status, limit, ...query }) {
  const statuses = status ? [status] : auditStatuses;
  const records = [];
  for (const state of statuses) records.push(...await readStatus(context, state, query));
  records.sort((a, b) => (b.submittedAt ?? "").localeCompare(a.submittedAt ?? ""));
  return {
    statuses,
    fromPage: query.fromPage,
    pageCount: query.pageCount,
    matchCount: records.length,
    records: records.slice(0, limit)
  };
}
