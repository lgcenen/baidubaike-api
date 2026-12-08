# 文档总索引

本仓库按三个层次组织：

- `api/`：单个接口的请求、响应和字段事实
- `workflows/`：页面操作及多个接口组成的调用链
- `models/`：跨接口复用的数据结构和序列化模型

## 接口目录

| 编号 | 方法 | 路径 | 领域 | 读写 | 说明 |
| --- | --- | --- | --- | --- | --- |
| U01 | `GET` | `/api/usercenter/getlemmas` | 用户中心 | 读 | 词条版本、反馈和草稿列表 |
| E01 | `POST` | `/editor/helper/intercept` | 编辑器 | 读 | AI 智能检测 |
| E02 | `GET` | `/api/wikisubmit/geturlinfos` | 编辑器 | 读 | 解析网络资料 URL |
| E03 | `POST` | `/editor/preview/preview` | 编辑器 | 读 | 生成预览页 |
| E04 | `POST` | `/editor/draft/draftsubmit` | 编辑器 | 写 | 保存草稿 |
| E05 | `POST` | `/editor/helper/modifycheck` | 编辑器 | 读 | 提交前检查 |
| E06 | `POST` | `/editor/submit/versionsubmit` | 编辑器 | 写 | 提交词条版本 |
| E07 | `POST` | `/ajax/coverlemma` | 编辑器/任务 | 写 | 版本覆盖前置调用 |
| E08 | `POST` | `/wikitask/api/submitaipatrollemma` | 编辑器/任务 | 写 | 版本覆盖任务写入 |
| T01 | `POST` | `/api/common/checklemmatitles` | 任务 | 读 | 校验待添加词条 |
| T02 | `POST` | `/wikitask/api/submitappendtask` | 任务 | 写 | 添加词条到任务 |

编辑器相关接口的现状和来源页面见[编辑器接口目录](api/editor/README.md)。

## 工作流

- [编辑页生命周期](workflows/editor-lifecycle.md)：检测、预览、存草稿、提交和版本覆盖
- [词条局部编辑、预览与草稿重开](workflows/editor-draft-roundtrip.md)：现有词条的编辑入口、草稿链接、往返差异和测试样例
- [任务页添加词条](workflows/task-add-lemma.md)：输入、义项校验和任务写入

## 数据模型

- [编辑页 `data` 数据模型](models/editor-data.md)

## MCP

- [百度百科编辑 MCP 开发清单](mcp.md)

## 新增记录

新增接口时，请先复制[抓包整理模板](request-template.md)，并遵循[文档整理规范](conventions.md)。
