# 编辑器接口目录

这些接口均来自编辑页或任务编辑相关页面。当前详细请求和响应说明仍集中在[编辑页生命周期](../../workflows/editor-lifecycle.md)中；后续补抓接口时，按[文档整理规范](../../conventions.md)拆成独立文件。

| 编号 | 方法 | 路径 | 当前说明位置 | 验证状态 |
| --- | --- | --- | --- | --- |
| E01 | `POST` | `/editor/helper/intercept` | [AI 智能检测](../../workflows/editor-lifecycle.md#ai智能检测) | 已实测 |
| E02 | `GET` | `/api/wikisubmit/geturlinfos` | [参考资料 URL 解析](../../workflows/editor-lifecycle.md#添加参考资料) | 已实测 |
| E03 | `POST` | `/editor/preview/preview` | [预览](../../workflows/editor-lifecycle.md#预览) | 已实测 |
| E04 | `POST` | `/editor/draft/draftsubmit` | [存草稿](../../workflows/editor-lifecycle.md#存草稿) | 已实测 |
| E05 | `POST` | `/editor/helper/modifycheck` | [提交前检查](../../workflows/editor-lifecycle.md#已确认的前置检查接口) | 已实测 |
| E06 | `POST` | `/editor/submit/versionsubmit` | [最终提交](../../workflows/editor-lifecycle.md#最终提交接口) | 已实测 |
| E07 | `POST` | `/ajax/coverlemma` | [版本覆盖](../../workflows/editor-lifecycle.md#任务页中的版本覆盖) | 已实测 |
| E08 | `POST` | `/wikitask/api/submitaipatrollemma` | [版本覆盖](../../workflows/editor-lifecycle.md#任务页中的版本覆盖) | 已实测 |

## 页面初始化相关接口

以下接口已在编辑页加载过程中观察到，但目前不单独维护完整接口文档：

- `GET /wikitask/api/getlemmataskdetail`
- `GET /api/common/checkprivilege`
- `GET /editor/check/getlofteditprivilege`
- `GET /api/personal/guarantee`
- `GET /api/discussion/issuetype?scene=edit-page`
- `GET /api/wikiad/getsquirrels`
- `GET /editor/prop/getuserprop`
- `GET /api/wikisubmit/lastnotify`
