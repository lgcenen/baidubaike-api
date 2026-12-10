# 百度百科编辑 MCP

需要 Node.js 22 或更新版本，以及本机的 Google Chrome。

```sh
cd mcp
npm ci
npm test
```

在 MCP 客户端配置本地 stdio 服务。将 `/path/to/baidubaike-api` 替换成仓库路径。

```json
{
  "mcpServers": {
    "baike": {
      "command": "node",
      "args": ["/path/to/baidubaike-api/mcp/server.js"]
    }
  }
}
```

第一次调用 `baike_open_login`，在打开的 Chrome 中登录个人百度账号。该窗口使用独立的持久化浏览器配置，默认位于 `mcp/.browser-profile`。可以通过 `BAIKE_PROFILE` 指定其他独立目录。

## 查审核结果

`baike_get_audit` 查询当前账号的审核中、已通过和未通过记录。可用 `lemmaId` 或完整的 `title` 筛选，支持 `status`（`auditing`、`passed`、`rejected`）。例如用 `{"title":"词条名","status":"rejected"}` 查驳回原因和导师评语。

默认读取每种状态前 3 页，按提交时间由近及远返回最多 10 条。用 `fromPage`、`pageCount` 和 `limit` 翻查旧记录。空结果表示所查页内无匹配项。

## 编辑和预览

1. 用 `baike_get_entry` 打开含义项 ID 的词条链接，或者传入个人草稿的 `draftId`。
2. 用 `baike_prepare_edit` 传入快照 ID、段落 ID、唯一原文和替换文本。传入包含 `url`、`title`、`site` 的 `source` 可在该处添加网络参考资料。调用返回差异和编辑 ID。
3. 用 `baike_preview_edit` 应用改动。Chrome 会打开百度百科预览，并打开独立的前后对比页。返回的 `reviewPath` 是可在浏览器重开的本地 HTML，`diff` 提供完整段落、改动位置和新增引用。可以先看对比页，再决定是否送审。
4. 用 `baike_save_draft` 保存已预览的改动。工具会返回草稿 ID，并尝试重开校验。通过草稿 ID 再调用读取工具，即可继续编辑该草稿。
5. 用户要求正式送审时，用 `baike_submit_edit` 传入已预览的 `editId` 和修改原因 `reason`。同一会话也可提交已保存且重开校验通过的编辑。

`submitted` 表示百度已受理送审。用 `baike_get_audit` 跟踪审核结果。`submission_rejected` 表示提交请求被接口拒绝，工具会返回错误码。`submission_unknown` 时先在个人中心核对记录。同一服务会话内再次调用相同 `editId` 会返回首次送审结果。

首版正文编辑支持单段落内的连续普通文本。参考资料入口依据桌面编辑器界面，遇到页面改版或插入结果无法验证时，预览调用会返回错误。浏览器测试使用脱敏测试数据和本地拦截响应。[百度百科接口记录](../docs/workflows/editor-draft-roundtrip.md)
