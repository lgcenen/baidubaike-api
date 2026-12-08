# baidubaike-api

非官方百度百科接口文档整理。

本仓库只整理浏览器可见请求的调用方式和字段含义，不提供登录绕过、签名破解或风控规避内容。

## 使用前说明

- 这些接口不是公开承诺稳定的官方 OpenAPI，参数和返回结构可能随时变化。
- 不要把 `Cookie`、`BDUSS`、`tk`、用户 ID、设备 ID 等敏感信息提交到仓库。
- 如果接口依赖登录态，请使用你自己的有效会话，并自行评估使用范围和合规风险。

## 文档入口

- [文档总索引](docs/index.md)
- [文档整理规范](docs/conventions.md)
- [百度百科编辑 MCP](mcp/README.md)

## 文档目录

- [获取词条版本列表](docs/api/usercenter/getlemmas.md)
- [编辑器接口目录](docs/api/editor/README.md)
- [编辑页生命周期](docs/workflows/editor-lifecycle.md)
- [编辑页 data 数据模型](docs/models/editor-data.md)
- [任务页添加词条流程](docs/workflows/task-add-lemma.md)
- [抓包整理模板](docs/request-template.md)

## 当前进度

- 已整理：`GET /api/usercenter/getlemmas` 的 `type=passed`
- 已整理：`GET /api/usercenter/getlemmas` 的 `type=auditing`
- 已整理：`GET /api/usercenter/getlemmas` 的 `type=rejected`
- 已整理：`GET /api/usercenter/getlemmas` 的 `type=feedback`
- 已整理：`GET /api/usercenter/getlemmas` 的 `type=drafts`
- 已整理：编辑页中的 `AI智能检测`、`预览`、`存草稿`、`提交` 调用链
- 已整理：任务编辑页 `版本覆盖` 的弹窗与双接口写链路
- 已整理：任务详情页 `添加词条` 的弹窗、前置校验与写接口
- 已整理：编辑页 `data=` 的序列化结构和控件映射
- 已整理：正文表格模块与 21 类 `TYPE_CARD_*` 词条模块的 data/schema 结构
- 已整理：编辑页“添加参考资料（网络资料）”的 URL 解析请求与本地写入行为

## 推荐整理流程

1. 在浏览器开发者工具中抓到目标请求。
2. 复制为 `cURL`，先去掉或替换敏感凭证。
3. 提供一份真实响应样例。
4. 尽量说明页面上的触发动作，例如“用户中心 -> 已通过词条列表”。
5. 如果同一接口抓到多次，附上 2 到 3 份样例，方便判断哪些参数是动态的。
