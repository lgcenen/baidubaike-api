# 编辑页流程

## 适用范围

- 页面：`https://baike.baidu.com/editor/load/editload`
- 场景：研究编辑页中的 `AI智能检测`、`预览`、`存草稿`、`提交`、任务页 `版本覆盖` 的调用链
- 说明：本文档基于浏览器页面实测和前端运行时代码检视整理；`AI智能检测`、`预览`、`存草稿`、`提交`、任务页 `版本覆盖` 均已做过真实页面验证，但部分弹窗分支仍未穷尽

## 鉴权与上下文

- 页面依赖登录态
- 多个接口依赖 `tk`
- 编辑页内会维护一份当前词条的序列化 JSON，供预览、检测、草稿、提交共用

## 页面初始化时的已观测请求

以下请求会在编辑页加载过程中出现：

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/wikitask/api/getlemmataskdetail` | 任务上下文详情 |
| `GET` | `/api/common/checkprivilege` | 权限检查 |
| `GET` | `/editor/check/getlofteditprivilege` | 阁楼编辑相关权限检查 |
| `GET` | `/api/personal/guarantee` | 个人保障/服务相关信息 |
| `GET` | `/api/discussion/issuetype?scene=edit-page` | 编辑页反馈问题类型 |
| `GET` | `/api/wikiad/getsquirrels` | 页面广告/引导位数据 |
| `POST` | `/editor/helper/intercept` | 编辑检测接口；页面初始加载和手动重检时都会触发 |

## 编辑数据序列化

页面内部会把当前编辑内容序列化为 JSON 字符串。

当前实测中，至少存在两种序列化结果：

- 预览/最终提交使用的整页序列化数据
- 编辑检测使用的序列化数据

从运行时代码看，这些序列化数据至少包含以下部分：

- `lemmaInfo`
- `lemmaAbstract`
- `lemmaBasicInfo`
- `lemmaContent`
- `lemmaReference`

部分链路还会带上：

- `extendModules`
- `isBaikeV6`
- 当前光标/路径相关信息

当前已直接抓到的 `versionsubmit.data` 顶层键包括：

- `lemmaInfo`
- `lemmaAbstract`
- `lemmaBasicInfo`
- `lemmaContent`
- `lemmaReference`
- `extendModules`
- `isBaikeV6`

其中当前实测里：

- `lemmaContent` 至少包含 `html`、`module`
- `lemmaBasicInfo` 至少包含 `tplContent`、`customContent`
- 长词条提交时，整页序列化数据可达到 `100 KB+`

## AI智能检测

### 触发方式

- 页面初始化时会自动触发
- 点击右侧 `AI智能检测` 区域的 `重新检测` 会再次触发

### 已确认接口

- 方法：`POST`
- 路径：`/editor/helper/intercept`

### 已确认请求参数

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `data` | string | 当前编辑内容的序列化 JSON |
| `tk` | string | 当前编辑页使用的 CSRF Token |
| `onlyDiff` | integer | 当前样例为 `0` |
| `forceWhole` | integer | 条件出现；部分调用链中可附带 |

请求体为表单编码，例如：

```text
data=<JSON_STRING>&tk=<TK>&onlyDiff=0
```

### 已确认响应结构

```json
{
  "errno": 0,
  "errmsg": "",
  "data": {
    "warning": [],
    "notice": [],
    "notice_plus": [
      {
        "ruleId": 0,
        "partType": 0,
        "title": "<TITLE>",
        "detail": "<DETAIL_HTML>",
        "locateType": "<LOCATE_TYPE>",
        "isNew": 0,
        "location": {
          "pid": null
        },
        "reportLevel": "<REPORT_LEVEL>",
        "commonRes": [],
        "belongGroup": 0
      }
    ]
  }
}
```

### 当前结论

- `AI智能检测` 的核心接口就是 `/editor/helper/intercept`
- 返回结果按 `warning`、`notice`、`notice_plus` 分组
- 页面右侧的 AI 面板和提交前的编辑检测都复用了这条接口

## 添加参考资料

### 触发方式

- 在正文编辑区点击工具栏的“参考资料”按钮
- 选择 `添加新参考资料`
- 当前仅直接实测过弹窗中的 `网络资料` 类型

### 已确认的 URL 解析接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/api/wikisubmit/geturlinfos` | 根据输入网址解析文章标题和网站名称 |

### `geturlinfos` 已确认请求参数

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `url` | string | 目标网页地址 |
| `tk` | string | 当前编辑页使用的 CSRF Token |
| `_` | string | 当前样例中存在的附加参数 |

当前实测请求形式为：

```text
/api/wikisubmit/geturlinfos?url=<ENCODED_URL>&tk=<TK>&_=<VALUE>
```

### `geturlinfos` 已确认响应结构

```json
{
  "errno": 0,
  "errmsg": "",
  "data": {
    "title": "<PARSED_TITLE>",
    "website": "<PARSED_WEBSITE>"
  }
}
```

### 当前弹窗行为结论

- 在 `网络资料` 类型下，弹窗当前已直接观测到的字段有：
  - `输入网址`
  - `文章名字`
  - `网站名称`
  - `发表日期`
  - `引文日期`
- 输入网址后，页面会调用 `/api/wikisubmit/geturlinfos`
- 返回的 `title`、`website` 会用于自动填充弹窗中的对应输入框

### 点击“确定”后的当前结论

- 当前实测中，没有观测到单独的“创建参考资料”写接口
- 点击弹窗 `确定` 后，页面当前表现更像是：
  1. 把新参考资料写入本地编辑状态
  2. 在当前光标位置插入新的正文引用标记
  3. 触发一次 `/editor/helper/intercept`

### 当前边界

- 上述结论只直接覆盖 `添加新参考资料 -> 网络资料`
- `引用已有参考资料` 路径尚未单独复核
- 图书、论文等其他参考资料类型尚未逐项实测
- 当前只能确认 URL 解析接口；若存在其他类型专用接口，仍需继续抓包验证

## 预览

### 触发方式

- 点击顶部 `预览` 按钮

### 当前调用方式

`预览` 不是通过页面内 XHR/`fetch` 请求完成的，而是通过隐藏表单直接提交：

- 页面内存在表单 `document.preview`
- 表单方法：`POST`
- 目标：`_blank`
- 表单 action：`/editor/preview/preview?t=<TIMESTAMP>`
- 表单字段：`data`

当前按钮逻辑等价于：

```js
const form = document.preview;
form.action = "/editor/preview/preview?t=" + Date.now();
form.target = "_blank";
document.getElementById("J-preview_data").value = "<SERIALIZED_JSON>";
form.submit();
```

### 已确认接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `POST` | `/editor/preview/preview` | 根据当前编辑内容渲染预览页 |

### 当前结论

- `预览` 会新开标签页
- 预览数据直接来自当前编辑页序列化 JSON，而不是先保存草稿
- 预览页为服务端渲染结果，不是单纯前端本地拼装
- 可从编辑页预览表单中的 `input[name=data]` 读取页面刚提交的整页 JSON。

## 存草稿

### 触发方式

- 点击顶部 `存草稿` 按钮

### 当前前端链路

当前按钮的运行时代码表明：

- 普通路径会调用草稿保存封装函数
- 如果是高质词条特殊场景，会额外带上 `saveType=15`

### 已确认接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `POST` | `/editor/draft/draftsubmit` | 保存编辑内容到草稿箱 |

### 已确认请求参数

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `data` | string | 当前编辑内容的序列化 JSON |
| `draftId` | string \| integer | 当前草稿 ID；条件出现 |
| `originalDesc` | string | 原始义项描述；条件出现 |
| `createType` | string \| integer | 创建类型；条件出现 |
| `tk` | string | 当前编辑页使用的 CSRF Token |
| `saveType` | integer | 高质词条特殊场景下观测到 `15` |

### 当前结论

- `存草稿` 是写操作
- 当前已经通过真实点击确认目标接口和核心参数
- 当前实测中，即使请求里 `draftId` 为空，也可以由服务端新分配草稿 ID
- 当前实测成功后，页面会出现“草稿保存成功”提示

### 已确认响应结构

```json
{
  "errno": 0,
  "errmsg": "",
  "data": {
    "draftId": "<DRAFT_ID>"
  }
}
```

已有词条从草稿箱重新进入编辑页的地址和序列化差异见[词条局部编辑、预览与草稿重开](editor-draft-roundtrip.md)。

## 提交

### 触发方式

- 点击顶部 `提交` 按钮

### 当前前端主链路

从真实点击和组件实例运行时代码看，提交不是一次性直接请求，而是多段检查后才进入最终提交：

1. 顶部 `提交` 按钮触发前置方法
2. 重新请求 `/api/personal/guarantee`
3. 热点/建议更新检查
4. 编辑检测
5. 如有问题，弹出确认或引导面板
6. 打开“词条修改原因”弹窗，并拉取通知/道具相关数据
7. 选择或填写修改原因
8. 最终调用版本提交接口

### 已确认的前置检查接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/api/personal/guarantee` | 提交前再次读取个人保障/服务相关信息 |
| `POST` | `/editor/helper/modifycheck` | 热点更新内容检查 |
| `POST` | `/editor/helper/intercept` | 提交前编辑检测 |
| `GET` | `/api/wikisubmit/lastnotify` | 获取上次通知信息 |
| `GET` | `/editor/prop/getuserprop` | 获取可用道具列表 |

### `modifycheck` 已确认请求参数

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `tk` | string | 当前编辑页使用的 CSRF Token |
| `updateLocation` | array | 从页面热点信息中提取的更新位置 |
| `data` | string | 当前编辑内容的整页序列化 JSON |

### 当前实测到的提交前检查结果

- `/editor/helper/modifycheck` 在当前成功样例中返回空数组，表示没有额外拦截项
- `/editor/helper/intercept` 会在提交链路里被再次调用
- 当前成功样例中，提交按钮点击后页面内 AI 面板先更新为“共检测出 0 个问题”

### 修改原因弹窗

当前实测中，提交前会弹出“词条修改原因”层，至少包含：

- 多个预设修改原因按钮
- 一个自定义原因输入框
- 短信通知开关
- 道具入口
- `取消` / `提交` 操作按钮

当前结论：

- 不会直接从编辑页主按钮立刻提交
- 必须经过修改原因弹窗这一步

### 最终提交接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `POST` | `/editor/submit/versionsubmit` | 提交编辑版本 |

### `versionsubmit` 已确认请求参数

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `commitFrom` | string | 提交来源 |
| `commitEntry` | string | 提交入口 |
| `createFrom` | string | 创建来源 |
| `data` | string | 当前编辑内容的整页序列化 JSON |
| `draftId` | string \| integer | 当前草稿 ID；当前实测中参数名会保留，值可为空 |
| `modifyReason` | string | 修改原因；当前实测需在弹窗中选择或填写 |
| `nowNotifyState` | integer | 短信通知状态；当前成功样例为 `1` |
| `tk` | string | 当前编辑页使用的 CSRF Token |

当前已直接抓到的成功请求顶层参数为：

```text
commitFrom=
commitEntry=lemma_pc
createFrom=lemma_pc
data=<SERIALIZED_JSON>
draftId=
modifyReason=<MODIFY_REASON>
nowNotifyState=1
tk=<TK>
```

运行时代码仍显示，不同场景下还可能继续追加：

- `originalDesc`
- `isEnterpriseSpecial`
- 其他业务扩展参数

### 高质词条特殊分支

当前运行时代码还显示了两条高质词条相关分支：

- 高质词条作者提交时，可能直接走带 `saveType=15` 的特殊提交参数
- 高质词条保存草稿时，也可能附带 `saveType=15`

### 当前结论

- `提交` 不是单接口直达，而是“改动检查 + 编辑检测 + 弹窗确认 + 最终提交”的组合流程
- `/editor/helper/intercept` 在提交链路里会再次被调用
- `/api/wikisubmit/lastnotify` 用于弹窗中的通知状态初始化
- `/editor/submit/versionsubmit` 是当前已确认的最终提交接口
- 当前已通过真实点击验证 `versionsubmit` 会成功提交版本
- 当前已直接抓到成功响应体，响应会返回 `successPage`
- 当前实测成功后，页面会根据 `successPage` 跳转到 `/wikisubmit/submitsuccess`
- 长词条的 `modifycheck`、`intercept`、`versionsubmit` 请求体都可能超过 `100 KB`

### 从个人草稿送审

2026-12-09 从个人中心草稿箱重开一个已有词条的草稿。在编辑器预览并核对基准版本后，点击「提交」，在「词条修改原因」弹窗填写自定义说明，再点击弹窗内的「提交」。

本次 `versionsubmit` 请求携带原来的 `draftId`，另包含 `originalDesc`。接口返回 HTTP 200、`errno=0`、`status=true`，页面进入 `/wikisubmit/submitsuccess`。随后在个人中心 `/usercenter/lemmas#auditing` 查到该词条。

2026-12-11 通过 MCP 从现有词条读取基准版本，修改一段正文并预览后，调用 `baike_submit_edit` 填写修改原因并送审。随后通过 `baike_get_audit` 查到本次提交处于审核中。同一服务会话内重复调用原 `editId` 返回首次结果。[MCP 使用说明](../../mcp/README.md)

### `versionsubmit` 已确认响应结构

```json
{
  "errno": 0,
  "errmsg": "",
  "status": true,
  "successPage": "/wikisubmit/submitsuccess?newLemmaId=<LEMMA_ID>&lemmaTitle=<LEMMA_TITLE>&submitTime=<SUBMIT_TIME>&isCreate=0&modReason=<MOD_REASON>"
}
```

## 任务页中的版本覆盖

### 适用场景

- 当前直接实测的是带任务参数的编辑页，例如：
  - `entry=task_sys`
  - `taskId=<TASK_ID>`
  - `joinId=<JOIN_ID>`
- `版本覆盖` 是任务面板中的专用动作，不属于普通编辑页顶部的 `提交`

### 触发方式

- 在右侧任务面板点击 `版本覆盖`

### 当前前端行为

- 第一次点击 `版本覆盖` 本身不会直接发请求
- 页面会先弹出“请确认覆盖版本并选择版本覆盖原因”弹窗
- 当前直接观测到的弹窗元素包括：
  - 原版本更新时间
  - `查看` 链接
  - 预设原因按钮
  - 自定义原因输入框
  - `取消`
  - `确认`

### 已确认接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `POST` | `/ajax/coverlemma` | 执行版本覆盖提交 |
| `POST` | `/wikitask/api/submitaipatrollemma` | 把本次覆盖动作回写到任务系统 |

### `/ajax/coverlemma` 已确认请求参数

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `lemmaId` | string \| integer | 当前词条 ID |
| `lemmamodify` | string | 版本覆盖原因；来自预设按钮或自定义输入 |
| `versionId` | string \| integer | 要恢复到的目标版本 ID |
| `t` | integer | 当前样例中的时间戳参数 |
| `patrolLemma` | integer | 当前实测固定为 `1` |

当前实测请求体形态：

```text
lemmaId=<LEMMA_ID>&lemmamodify=<MODIFY_REASON>&versionId=<TARGET_VERSION_ID>&t=<TIMESTAMP>&patrolLemma=1
```

### `/ajax/coverlemma` 已确认响应结构

```json
{
  "errno": 0,
  "submit": {
    "result": "success",
    "callback": null,
    "data": "{\"newlemmaid\":null,\"lemmaid\":\"<TASK_LEMMA_ID>\",\"sublemmaid\":\"<TASK_SUBLEMMA_ID>\",\"submittime\":\"<SUBMIT_TIME>\",\"modifyreason\":\"<MODIFY_REASON>\",\"lemmatitle\":\"<LEMMA_TITLE>\",\"isCreate\":null}"
  }
}
```

说明：

- `submit.data` 当前返回的是 JSON 字符串，不是已展开对象
- 返回里的 `lemmaid`、`sublemmaid` 不应直接与请求体中的百科词条 ID 混用

### `/wikitask/api/submitaipatrollemma` 已确认请求参数

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `lemmaId` | string \| integer | 当前词条 ID |
| `lemmaTitle` | string | 当前词条标题 |
| `taskId` | string \| integer | 当前任务 ID |
| `type` | string | 当前实测固定为 `cover_lemma` |
| `joinId` | string \| integer | 当前任务参与 ID |

当前实测请求体形态：

```text
lemmaId=<LEMMA_ID>&lemmaTitle=<LEMMA_TITLE>&taskId=<TASK_ID>&type=cover_lemma&joinId=<JOIN_ID>
```

### `/wikitask/api/submitaipatrollemma` 已确认响应结构

```json
{
  "errno": 0,
  "errmsg": ""
}
```

### 当前结论

- `版本覆盖` 的真实写入动作发生在弹窗 `确认` 之后
- 当前实测里，覆盖成功后会先出现“提交成功，即将退出该任务～”提示
- 当前页面脚本随后尝试退出/关闭任务页
- 在本次抓包里，没有观测到额外的表单提交或页面跳转请求；核心写链路就是：
  1. `/ajax/coverlemma`
  2. `/wikitask/api/submitaipatrollemma`

## 运行时代码中已观测到的相关错误码

这些错误码来自页面前端代码中的映射表，适用于草稿/提交相关请求的错误提示：

| 错误码 | 含义 |
| --- | --- |
| `470001` | 参数错误 |
| `470002` | 数据校验失败 |
| `1221` | 提交内容存在冲突 |
| `1222` | 提交内容无任何修改 |
| `1223` | 系统正在处理历史数据，请稍后重试 |
| `1224` | 词条已被其他用户抢先提交审核，可选择保存草稿后稍后重试 |
| `1225` | 词条已被其他用户修改，需要在最新版本基础上编辑 |

## 当前未直接实测的部分

以下内容尚未完全复核：

- 提交弹窗内自定义原因分支的参数差异
- 短信通知开关不同状态下 `nowNotifyState` 的取值变化
- 道具分支对最终提交参数的影响
- 高质词条 `saveType=15` 的真实提交分支

## 安全说明

- `存草稿`、`提交` 都是写操作
- 如果需要继续验证真实写入请求，建议先由人工手动修改词条内容，再执行点击测试
- 对外文档中不要保留真实词条名、真实 ID、真实时间、真实手机号、真实 IP、真实 `tk`
