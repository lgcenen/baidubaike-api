import { parseFragment } from "parse5";
import { isDeepStrictEqual } from "node:util";

function descendants(node) {
  return [node, ...(node.childNodes ?? []).flatMap(descendants)];
}

function attribute(node, name) {
  return node.attrs?.find(item => item.name === name)?.value;
}

export function paragraphs(snapshot) {
  const nodes = descendants(parseFragment(snapshot.lemmaContent.html));
  let section = "";
  return nodes.flatMap(node => {
    const children = () => descendants(node);
    const text = () => children().map(child => child.value ?? "").join("");
    if (["h2", "h3", "h4"].includes(node.tagName)) section = text();
    const id = attribute(node, "data-id");
    if (node.tagName !== "p" || !id) return [];
    const references = children()
      .filter(child => attribute(child, "class")?.split(/\s+/).includes("scapegoat-ref"))
      .map(child => attribute(child, "data-id"));
    return [{ id, section, text: text(), references }];
  });
}

export function paragraph(snapshot, id) {
  const matches = paragraphs(snapshot).filter(item => item.id === id);
  if (matches.length !== 1) throw new Error("目标段落缺失或标识重复，请重新读取词条。");
  return matches[0];
}

export function prepare(snapshot, { paragraphId, original, replacement, source }) {
  const target = paragraph(snapshot, paragraphId);
  const index = target.text.indexOf(original);
  if (index < 0 || target.text.indexOf(original, index + 1) >= 0) {
    throw new Error("目标段落中原文必须恰好出现一次。");
  }
  if (original === replacement && !source) throw new Error("请提供实际改动。");
  return {
    paragraphId, section: target.section, original, replacement, source,
    before: target.text,
    after: target.text.slice(0, index) + replacement + target.text.slice(index + original.length)
  };
}

export function checkEdit(before, after, edit) {
  const originalInfo = before.lemmaInfo;
  if (String(originalInfo.lemmaId) !== String(after.lemmaInfo.lemmaId)
      || String(originalInfo.versionId) !== String(after.lemmaInfo.versionId)) {
    throw new Error("词条或基准版本已变化，请重新读取。");
  }
  const target = paragraph(after, edit.paragraphId);
  const plainParagraphs = data => paragraphs(data).map(({ references, ...item }) => item);
  const expected = plainParagraphs(before).map(item =>
    item.id === edit.paragraphId ? { ...item, text: edit.after } : item);
  if (!isDeepStrictEqual(expected, plainParagraphs(after)) || target.text !== edit.after) {
    throw new Error("序列化正文与预期改动不一致。");
  }
  const sortedKeys = value => Object.keys(value).sort();
  if (!isDeepStrictEqual(sortedKeys(before.lemmaContent.module), sortedKeys(after.lemmaContent.module))) {
    throw new Error("原有模块标识发生变化。");
  }
  const beforeRefs = new Set(Object.values(before.lemmaReference).map(ref => ref.uuid));
  const afterRefs = new Map(Object.values(after.lemmaReference).map(ref => [ref.uuid, ref]));
  if ([...beforeRefs].some(id => !afterRefs.has(id))) throw new Error("原有参考资料缺失。");
  const added = target.references.filter(id => !beforeRefs.has(id) && afterRefs.has(id));
  const originalAnchors = paragraphs(before).map(item => [item.id, item.references]);
  const remainingAnchors = paragraphs(after).map(item => [item.id, item.references.filter(id => beforeRefs.has(id))]);
  if (!isDeepStrictEqual(originalAnchors, remainingAnchors)
      || (edit.source && (added.length !== 1 || afterRefs.size !== beforeRefs.size + 1))
      || (!edit.source && afterRefs.size !== beforeRefs.size)) {
    throw new Error("参考资料与正文角标不符合预期。");
  }
  if (edit.source) {
    const reference = afterRefs.get(added[0]);
    if (reference.title !== edit.source.title || reference.site !== edit.source.site
        || (reference.url && reference.url !== edit.source.url)) {
      throw new Error("新增参考资料的标题、网站或网址与输入不符。");
    }
  }
  return editDiff({
    ...edit, after: target.text,
    addedReferences: added.map(id => {
      const { title, site, orderNumber, url } = afterRefs.get(id);
      return { title, site, orderNumber, url: url ?? edit.source.url };
    })
  });
}

export function editDiff(edit) {
  const start = edit.before.indexOf(edit.original);
  return {
    section: edit.section,
    paragraphId: edit.paragraphId,
    before: edit.before,
    after: edit.after,
    change: edit.original === edit.replacement ? null : {
      before: { text: edit.original, start, end: start + edit.original.length },
      after: { text: edit.replacement, start, end: start + edit.replacement.length }
    },
    addedReferences: edit.addedReferences ?? (edit.source ? [edit.source] : [])
  };
}
