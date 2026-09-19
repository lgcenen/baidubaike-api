# 任务详情页流程

## 适用范围

- 页面：`https://baike.baidu.com/wikitask/view`
- 场景：研究任务详情页中的 `添加词条` 行为
- 说明：本文档基于浏览器页面实测整理；示例均已脱敏，不保留真实任务 ID、真实词条名、真实词条 ID、真实时间

## 核心结论

- `添加词条` 不是直接写接口，而是“弹窗输入 -> 标题校验 -> 写入任务”两段流程
- 弹窗输入框不是普通单行输入，而是支持按 `Enter` 把词条转换成标签
- 当前实测里，前置校验接口是 `POST /api/common/checklemmatitles`
- 最终写接口是 `POST /wikitask/api/submitappendtask`

## 页面入口

- 入口位置：任务详情页 `任务词条` 区域右上角 `添加词条`
- 旁边的“搜索词条名称”输入框不等于添加弹窗的真实提交输入框

## 添加词条弹窗

点击 `添加词条` 后，页面会弹出单独的词条输入层。

当前直接观测到的结构包括：

- 弹窗标题：`添加词条`
- 输入控件：`textarea.wgt-taskLemmaInput-input`
- 提示文案：
  - `请输入需要完成的任务词条，按Enter回车键确定；粘贴在此的词条请用『换行区分』`
  - `按Enter回车键分隔，每次最多可添加200个词条`
- 操作按钮：
  - `取消`
  - `确定`

## 输入阶段的前端行为

当前实测里，词条标题不是“输入后直接提交”，而是要先进入输入池。

### 已确认的 DOM 形态

```html
<div class="wgt-taskLemmaInput-pool">
  <span class="sticker polysemant" data-title="<ENCODED_TITLE>">
    <span class="tag-con"><RELATE_TITLE></span>
    <a class="J-tasklemma-unfold"></a>
    <a class="remove">×</a>
  </span>
  <div class="wgt-taskLemmaInput-input-container">
    <pre><RELATE_TITLE>\n<br><br></pre>
    <textarea class="wgt-taskLemmaInput-input"></textarea>
  </div>
  <div class="wgt-taskLemmaInput-cover"></div>
</div>
```

### 当前结论

- 在弹窗里输入标题后，按 `Enter` 会先把输入内容转换成标签
- 当前实测样例里，生成的标签类名为 `sticker polysemant`
- 标签里会出现：
  - 展开/处理多义词入口 `J-tasklemma-unfold`
  - 删除入口 `remove`
- 当前更准确的理解是：
  - 这类标签表示词条标题已输入，但义项尚未最终选定
  - 如果是未选定义项的词条，页面会要求先“选择义项”或“创建义项”
  - 未完成这一步前，词条不能真正追加到任务中

## 前置校验接口

### 已确认接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `POST` | `/api/common/checklemmatitles` | 校验输入标题并解析为可提交的词条对象 |

### 当前结论

- 点击弹窗 `确定` 后，页面会先触发这条接口
- 当前更接近“义项选择前置校验”而不是普通去重校验
- 当输入的是尚未选定义项的词条时，页面会提示需要先选择或创建义项，否则无法添加到任务中
- 当前实测能确认它确实参与了“添加词条”流程
- 但本轮未完整保留其请求体和响应体，仍需后续补抓

## 最终写接口

### 已确认接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `POST` | `/wikitask/api/submitappendtask` | 把新词条追加到任务词条池中 |

### 已确认请求参数

| 参数 | 类型 | 说明 |
| --- | --- | --- |
| `taskId` | string \| integer | 当前任务 ID |
| `taskLemmas[0][relateId]` | string \| integer | 被追加词条的 relate ID |
| `taskLemmas[0][relateTitle]` | string | 被追加词条标题 |
| `taskLemmas[0][relateDesc]` | string | 被追加词条义项描述 |

当前实测请求体形态：

```text
taskId=<TASK_ID>&taskLemmas[0][relateId]=<RELATE_ID>&taskLemmas[0][relateTitle]=<RELATE_TITLE>&taskLemmas[0][relateDesc]=<RELATE_DESC>
```

说明：

- 参数名里的 `[0]` 表明接口支持批量提交
- 结合弹窗文案“每次最多可添加200个词条”，当前高概率支持一次提交多个词条对象

### 已确认响应结构

```json
{
  "errno": 0,
  "errmsg": "",
  "invalidLemmas": [],
  "existLemmas": [],
  "taskLemmaIds": {
    "<RELATE_ID>###<RELATE_TITLE>###<RELATE_DESC>": {
      "task_name": "<RELATE_TITLE>",
      "task_brief": "",
      "task_info": {
        "relate_id": "<RELATE_ID>",
        "relate_title": "<RELATE_TITLE>",
        "relate_desc": "<RELATE_DESC>",
        "classify": ["<CLASSIFY_1>", "<CLASSIFY_2>"],
        "limit_flag": 0,
        "difficulty": 0,
        "pass_count": 0,
        "week_avg_pv": 0
      },
      "task_config": {
        "task_type": 0,
        "grant_reward_auto": false,
        "task_done_succ_limit": 1,
        "same_time_join_user_limit": 1,
        "task_online_time_config": {
          "type": 0
        },
        "view_policy": {
          "version": 1,
          "policy": "1",
          "sub_policies": [
            {
              "name": "<POLICY_NAME>"
            }
          ]
        }
      },
      "task_status": 0,
      "audit_status": 0
    }
  },
  "addLemmaAutoPassedPrivilege": false
}
```

### 当前结论

- `invalidLemmas`：当前高概率表示无效词条列表
- `existLemmas`：当前高概率表示已存在于任务中的词条列表
- `taskLemmaIds`：
  - 键不是单一 ID，而是 `<RELATE_ID>###<RELATE_TITLE>###<RELATE_DESC>` 这种复合键
  - 值中同时返回了任务词条的显示信息、分类信息、限制信息和审核状态
- `addLemmaAutoPassedPrivilege`：当前实测为布尔值，业务含义仍待继续确认

## 成功提示

当前实测中，成功追加后页面会弹出提示：

```text
添加词条成功
```

并显示确认按钮：

```text
我知道了
```

## 当前仍未完全还原的点

- `/api/common/checklemmatitles` 的完整请求体
- `/api/common/checklemmatitles` 的完整响应结构
- 多义词标签 `sticker polysemant` 的展开处理逻辑
- `task_status`、`audit_status`、`addLemmaAutoPassedPrivilege` 的精确定义
- 追加成功后，列表页何时刷新出新词条的精确机制

## 安全说明

- `添加词条` 是写操作
- 文档只记录页面可见请求与返回结构，不包含任何登录绕过、权限绕过或风控规避内容
