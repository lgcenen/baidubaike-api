# 词条局部编辑、预览与草稿重开

2026-12-09 在已登录的桌面端浏览器验证。测试对象是已有义项，含正文引用、图片、图册和表格。修改一处正文的名称用字，保留段落原有参考资料，保存到个人草稿箱。

## 页面入口

| 步骤 | 页面和参数 | 实测结果 |
| --- | --- | --- |
| 打开原词条 | 在词条页点击顶部「编辑」 | 夜间可能出现维护提示。确认后打开词条编辑页。 |
| 载入词条 | `/editor/load/editload?lemmaTitle=<ENCODED_TITLE>&lemmaId=<LEMMA_ID>&entry=lemma_pc` | 编辑页显示概述、信息栏、正文、模块和参考资料。 |
| 取得整页数据 | 编辑页点击「预览」 | 页面以 `POST` 提交隐藏表单到 `/editor/preview/preview?t=<TIMESTAMP>`，`input[name=data]` 的值为整页 JSON，页面在新标签渲染预览。 |
| 保存草稿 | 编辑页点击「存草稿」 | 个人中心的草稿箱新增目标词条记录。 |
| 打开草稿箱 | `/usercenter/lemmas#drafts` | 在目标记录内点击「继续编辑」。 |
| 恢复草稿 | 链接为 `/wikisubmit/draftload?entry=us_draft&type=draft&id=<DRAFT_ID>`，打开后进入 `/editor/draft/draftload?type=draft&draftId=<DRAFT_ID>&entry=us_draft` | 链接中的 `id` 与最终页面的 `draftId` 一致。正文恢复保存后的修改。 |

本次观察了原编辑页和草稿编辑页的预览表单，以及点「存草稿」后的草稿记录和重开结果。页面初始化的原始数据响应、草稿保存请求体和中转页的 HTTP 状态码尚待本轮抓取。草稿保存接口的既有记录见[编辑页生命周期](editor-lifecycle.md#存草稿)。

## 验证结果

- 修改前、修改后和重开草稿后，编辑器正文均有 3 张表格、25 个二三级标题、93 个 `img` 节点。节点计数包含引用角标和编辑器内部渲染的图片。
- 服务端预览显示了修改后的词句和正确的参考资料序号。保存前、重开后两份表单中，目标段落的 `img.scapegoat-ref[data-id]` 都能关联同一参考项的 `uuid`，角标图片序号与参考项的 `orderNumber` 一致。
- 两份表单的 `lemmaInfo` 一致，包括同一个 `versionId`。本次表单中的 `lemmaId` 与 `versionId` 均为数字。
- 两份表单的 `lemmaContent.html` 一致。按模块 ID 对照，均保留 19 个图片、2 个图册、3 个表格模块。按 `uuid` 对照，均保留 48 条参考资料。

## 重开后的序列化差异

| 路径 | 保存前与重开后的变化 |
| --- | --- |
| `isBaikeV6` | 从布尔值 `true` 变为数字 `1`。 |
| `lemmaAbstract.absImg` | 对象内容有差异，概述正文 `lemmaAbstract.content` 一致。 |
| `lemmaContent.module` | 19 个图片模块的 `picStatus` 有变化，复查的一项重开后省略该字段。两个图册模块的 `pics` 内容有变化。 |
| `lemmaReference` | 按 `uuid` 匹配后，41 条参考项的 `encodeUrl` 有变化。 |

适配器可用正文片段、`versionId`、模块 ID 和引用 `uuid` 校验草稿恢复结果。处理局部改动时，沿用当前快照中与此次改动无关的字段。允许接收上表观察到的类型与字段差异。

[脱敏测试样例](../samples/editor/draft-roundtrip.json)保留了预览表单的七个顶层键，并缩减了正文、图片、表格及参考资料。样例值为虚构，修改前段落按页面观察重建。样例可用于离线测试文本编辑和引用、模块关联。
