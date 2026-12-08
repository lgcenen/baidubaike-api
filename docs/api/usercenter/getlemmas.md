# 获取词条版本列表

## 接口信息

- 方法：`GET`
- 路径：`https://baike.baidu.com/api/usercenter/getlemmas`
- 场景：获取用户中心中的词条版本列表
- 当前已确认类型：`type=passed`、`type=auditing`、`type=rejected`、`type=feedback`、`type=drafts`

## 鉴权与上下文

从当前抓包样例看，这个接口依赖登录态。

- 需要有效 `Cookie`
- 需要请求参数 `tk`
- 观测到的来源页面：`https://baike.baidu.com/usercenter/lemmas`

`tk` 是百度百科编辑系统使用的 CSRF Token。它通常和当前登录态、页面上下文相关，并且可能会过期。公开文档中不要提交真实值。

## Query 参数

| 参数 | 类型 | 必填 | 示例 | 说明 |
| --- | --- | --- | --- | --- |
| `tk` | string | 是 | `<TK>` | 百度百科编辑系统使用的 CSRF Token |
| `type` | string | 是 | `passed` | 词条列表类型；当前已确认 `passed`、`auditing`、`rejected`、`feedback`、`drafts` |
| `filter` | string | 条件必填 | `all` | 过滤条件；`passed` 已确认 `all`、`created`、`complex`、`good`、`featured`，`auditing`、`rejected`、`drafts` 当前只确认 `all`，`feedback` 不使用该参数 |
| `from` | integer | 是 | `1` | 起始页码，返回结果从该页开始 |
| `count` | integer | 是 | `5` | 本次请求连续返回的页数；例如 `from=6&count=5` 时返回页码 `6` 到 `10`。当前实测上限为 `10`，`count>=11` 时返回 `errno=470002` |
| `size` | integer | 条件必填 | `15` | 每页条目数；在 `passed`、`auditing`、`rejected`、`drafts` 中使用，`feedback` 不使用该参数 |
| `_` | string \| integer | 条件必填 | `1773679899555` | `passed`、`auditing`、`rejected`、`drafts` 中参数名 `_` 需要保留；观测上常传毫秒时间戳，也可以为空字符串。`feedback` 可省略该参数 |

## 已确认的 `type` 取值

| `type` | 说明 | 状态 |
| --- | --- | --- |
| `passed` | 已通过版本列表 | 已提供请求和响应样例 |
| `auditing` | 待通过 / 审核中版本列表 | 已提供请求和响应样例 |
| `rejected` | 未通过 / 已驳回版本列表 | 已提供请求和响应样例 |
| `feedback` | 反馈记录列表 | 已提供请求和响应样例 |
| `drafts` | 草稿箱列表 | 已提供请求和响应样例 |

## 已确认的 `filter` 取值

| `type` | `filter` | 说明 | 状态 |
| --- | --- | --- | --- |
| `passed` | `all` | 已通过全部版本 | 已提供请求和响应样例 |
| `passed` | `created` | 创建版本，当前实测对应 `isCreated=1` 的已通过版本 | 已通过页面与接口实测确认 |
| `passed` | `complex` | 复杂版本筛选，当前实测对应 `isComplex=1` 的已通过版本 | 已通过页面与接口实测确认 |
| `passed` | `good` | 优质版本，筛选 `isGood=1` 的条目 | 已提供请求和响应样例 |
| `passed` | `featured` | 特色词条，筛选 `isFeatured=1` 的条目 | 已提供请求和响应样例 |
| `auditing` | `all` | 审核中全部版本 | 已提供请求和响应样例 |
| `rejected` | `all` | 未通过全部版本 | 已提供请求和响应样例 |
| `drafts` | `all` | 草稿箱全部草稿 | 已提供请求和响应样例 |

## 请求示例

以下示例是脱敏后的观测请求，保留了常见上下文头，但不代表这些头全部都是最小必需项。

```bash
curl 'https://baike.baidu.com/api/usercenter/getlemmas?tk=<TK>&type=passed&filter=all&from=1&count=5&size=15&_=<TIMESTAMP>' \
  -H 'Accept: application/json, text/javascript, */*; q=0.01' \
  -H 'Referer: https://baike.baidu.com/usercenter/lemmas' \
  -H 'X-Requested-With: XMLHttpRequest' \
  -H 'User-Agent: Mozilla/5.0' \
  -b 'BDUSS=<YOUR_BDUSS>; BAIDUID=<YOUR_BAIDUID>; ...'
```

### 已通过优质版本请求示例

```bash
curl 'https://baike.baidu.com/api/usercenter/getlemmas?tk=<TK>&type=passed&filter=good&from=1&count=5&size=15&_=<TIMESTAMP>' \
  -H 'Accept: application/json, text/javascript, */*; q=0.01' \
  -H 'Referer: https://baike.baidu.com/usercenter/lemmas' \
  -H 'X-Requested-With: XMLHttpRequest' \
  -H 'User-Agent: Mozilla/5.0' \
  -b 'BDUSS=<YOUR_BDUSS>; BAIDUID=<YOUR_BAIDUID>; ...'
```

### 已通过创建版本请求示例

```bash
curl 'https://baike.baidu.com/api/usercenter/getlemmas?tk=<TK>&type=passed&filter=created&from=1&count=5&size=15&_=<TIMESTAMP>' \
  -H 'Accept: application/json, text/javascript, */*; q=0.01' \
  -H 'Referer: https://baike.baidu.com/usercenter/lemmas' \
  -H 'X-Requested-With: XMLHttpRequest' \
  -H 'User-Agent: Mozilla/5.0' \
  -b 'BDUSS=<YOUR_BDUSS>; BAIDUID=<YOUR_BAIDUID>; ...'
```

### 已通过复杂版本请求示例

```bash
curl 'https://baike.baidu.com/api/usercenter/getlemmas?tk=<TK>&type=passed&filter=complex&from=1&count=5&size=15&_=<TIMESTAMP>' \
  -H 'Accept: application/json, text/javascript, */*; q=0.01' \
  -H 'Referer: https://baike.baidu.com/usercenter/lemmas' \
  -H 'X-Requested-With: XMLHttpRequest' \
  -H 'User-Agent: Mozilla/5.0' \
  -b 'BDUSS=<YOUR_BDUSS>; BAIDUID=<YOUR_BAIDUID>; ...'
```

### 已通过特色词条请求示例

```bash
curl 'https://baike.baidu.com/api/usercenter/getlemmas?tk=<TK>&type=passed&filter=featured&from=1&count=5&size=15&_=<TIMESTAMP>' \
  -H 'Accept: application/json, text/javascript, */*; q=0.01' \
  -H 'Referer: https://baike.baidu.com/usercenter/lemmas' \
  -H 'X-Requested-With: XMLHttpRequest' \
  -H 'User-Agent: Mozilla/5.0' \
  -b 'BDUSS=<YOUR_BDUSS>; BAIDUID=<YOUR_BAIDUID>; ...'
```

### 审核中版本请求示例

```bash
curl 'https://baike.baidu.com/api/usercenter/getlemmas?tk=<TK>&type=auditing&filter=all&from=1&count=5&size=15&_=<TIMESTAMP>' \
  -H 'Accept: application/json, text/javascript, */*; q=0.01' \
  -H 'Referer: https://baike.baidu.com/usercenter/lemmas' \
  -H 'X-Requested-With: XMLHttpRequest' \
  -H 'User-Agent: Mozilla/5.0' \
  -b 'BDUSS=<YOUR_BDUSS>; BAIDUID=<YOUR_BAIDUID>; ...'
```

### 未通过版本请求示例

```bash
curl 'https://baike.baidu.com/api/usercenter/getlemmas?tk=<TK>&type=rejected&filter=all&from=1&count=5&size=15&_=<TIMESTAMP>' \
  -H 'Accept: application/json, text/javascript, */*; q=0.01' \
  -H 'Referer: https://baike.baidu.com/usercenter/lemmas' \
  -H 'X-Requested-With: XMLHttpRequest' \
  -H 'User-Agent: Mozilla/5.0' \
  -b 'BDUSS=<YOUR_BDUSS>; BAIDUID=<YOUR_BAIDUID>; ...'
```

### 反馈记录请求示例

```bash
curl 'https://baike.baidu.com/api/usercenter/getlemmas?tk=<TK>&type=feedback&from=1&count=1' \
  -H 'Accept: application/json, text/plain, */*' \
  -H 'Referer: https://baike.baidu.com/usercenter/lemmas' \
  -H 'User-Agent: Mozilla/5.0' \
  -b 'BDUSS=<YOUR_BDUSS>; BAIDUID=<YOUR_BAIDUID>; ...'
```

### 草稿箱请求示例

```bash
curl 'https://baike.baidu.com/api/usercenter/getlemmas?tk=<TK>&type=drafts&filter=all&from=1&count=5&size=15&_=<TIMESTAMP>' \
  -H 'Accept: application/json, text/javascript, */*; q=0.01' \
  -H 'Referer: https://baike.baidu.com/usercenter/lemmas?autoRefreshed=1' \
  -H 'X-Requested-With: XMLHttpRequest' \
  -H 'User-Agent: Mozilla/5.0' \
  -b 'BDUSS=<YOUR_BDUSS>; BAIDUID=<YOUR_BAIDUID>; ...'
```

### Python 示例

```python
import requests

url = "https://baike.baidu.com/api/usercenter/getlemmas"
params = {
    "tk": "<TK>",
    "type": "passed",  # auditing / rejected / feedback / drafts
    "from": 1,
    "count": 5,
}

if params["type"] != "feedback":
    params["filter"] = "all"  # passed 可改为 created / complex / good / featured
    params["size"] = 15
    params["_"] = "<TIMESTAMP>"
headers = {
    "Accept": "application/json, text/javascript, */*; q=0.01",
    "Referer": "https://baike.baidu.com/usercenter/lemmas",
    "X-Requested-With": "XMLHttpRequest",
    "User-Agent": "Mozilla/5.0",
}
cookies = {
    "BDUSS": "<YOUR_BDUSS>",
    "BAIDUID": "<YOUR_BAIDUID>",
}

resp = requests.get(url, params=params, headers=headers, cookies=cookies, timeout=20)
resp.raise_for_status()
data = resp.json()
print(data["errno"])
print(data["data"]["pages"]["1"][0]["lemmaId"])
```

### JavaScript 示例

```js
const url = new URL("https://baike.baidu.com/api/usercenter/getlemmas");
url.search = new URLSearchParams({
  tk: "<TK>",
  type: "passed", // auditing / rejected / feedback / drafts
  from: "1",
  count: "5",
}).toString();

if (!url.searchParams.has("type") || url.searchParams.get("type") !== "feedback") {
  url.searchParams.set("filter", "all"); // passed 可改为 created / complex / good / featured
  url.searchParams.set("size", "15");
  url.searchParams.set("_", "<TIMESTAMP>");
}

const response = await fetch(url, {
  headers: {
    Accept: "application/json, text/javascript, */*; q=0.01",
    Referer: "https://baike.baidu.com/usercenter/lemmas",
    "X-Requested-With": "XMLHttpRequest",
  },
  credentials: "include",
});

const data = await response.json();
console.log(data.errno);
console.log(data.data.pages["1"][0].lemmaId);
```

## 响应示例（节选）

### `type=passed&filter=all`

```json
{
  "errno": 0,
  "data": {
    "range": [1, 5],
    "size": 15,
    "pages": {
      "1": [
        {
          "versionId": "<VERSION_ID>",
          "lemmaId": "<LEMMA_ID>",
          "baseVersionId": "<BASE_VERSION_ID>",
          "createTime": "<CREATE_TIME>",
          "auditTime": "<AUDIT_TIME>",
          "type": 34,
          "lemmaTitle": "<LEMMA_TITLE>",
          "lemmaDesc": "<LEMMA_DESC>",
          "url": "/item/<ENCODED_TITLE>/<LEMMA_ID>",
          "isComplex": 0,
          "isGood": 1,
          "isFeatured": 1,
          "isCreated": 0,
          "isCovered": 0,
          "isWap": 0,
          "isPersonal": 0,
          "modified": null
        }
      ]
    }
  }
}
```

### `type=passed&filter=good / featured`

根据当前提供的样例，`filter=good` 与 `filter=featured` 的响应结构和 `filter=all` 相同。当前样例返回结果一致，是因为这批条目同时满足 `isGood=1`、`isFeatured=1`；两个筛选条件本身可以分开出现，不应视为等价。

```json
{
  "errno": 0,
  "data": {
    "range": [1, 1],
    "size": 15,
    "pages": {
      "1": [
        {
          "versionId": "<VERSION_ID>",
          "lemmaId": "<LEMMA_ID>",
          "baseVersionId": "<BASE_VERSION_ID>",
          "createTime": "<CREATE_TIME>",
          "auditTime": "<AUDIT_TIME>",
          "type": 34,
          "lemmaTitle": "<LEMMA_TITLE>",
          "lemmaDesc": "<LEMMA_DESC>",
          "url": "/item/<ENCODED_TITLE>/<LEMMA_ID>",
          "isComplex": 0,
          "isGood": 1,
          "isFeatured": 1,
          "isCreated": 0,
          "isCovered": 0,
          "isWap": 0,
          "isPersonal": 0,
          "modified": null
        },
        {
          "versionId": "<VERSION_ID>",
          "lemmaId": "<LEMMA_ID>",
          "baseVersionId": "<BASE_VERSION_ID>",
          "createTime": "<CREATE_TIME>",
          "auditTime": "<AUDIT_TIME>",
          "type": 35,
          "lemmaTitle": "<LEMMA_TITLE>",
          "lemmaDesc": "<LEMMA_DESC>",
          "url": "/item/<ENCODED_TITLE>/<LEMMA_ID>",
          "isComplex": 1,
          "isGood": 1,
          "isFeatured": 1,
          "isCreated": 0,
          "isCovered": 0,
          "isWap": 0,
          "isPersonal": 0,
          "modified": null
        }
      ]
    }
  }
}
```

### `type=passed&filter=created / complex`

`filter=created` 与 `filter=complex` 的响应结构也与 `filter=all` 相同。

- `filter=created` 当前实测返回的条目均满足 `isCreated=1`，并对应创建版本筛选。
- `filter=complex` 当前实测返回的条目均满足 `isComplex=1`；其中既包含 `type=1`，也包含 `type=35`，因此它筛选的是“复杂版本”，不只是普通复杂版本。

### `type=auditing`

```json
{
  "errno": 0,
  "data": {
    "range": [1, 1],
    "size": 15,
    "pages": {
      "1": [
        {
          "commitId": "<COMMIT_ID>",
          "lemmaId": "<LEMMA_ID>",
          "lemmaTitle": "<LEMMA_TITLE>",
          "lemmaDesc": "<LEMMA_DESC>",
          "createTime": "<CREATE_TIME>",
          "isCreated": 0,
          "isComplex": 0,
          "extData": {
            "newEditor": 1,
            "isBaikeV6": 1,
            "isFrontV6": 1,
            "lemmaId": "<EXT_LEMMA_ID>",
            "subLemmaId": "<SUB_LEMMA_ID>",
            "notify": true,
            "notifyTel": "<REDACTED_PHONE>",
            "wapEdit": 0,
            "isSapp": 0,
            "origAuditArea": 87,
            "origCommandNo": "<ORIG_COMMAND_NO>",
            "uip": "<REDACTED_IP>"
          },
          "url": "/item/<ENCODED_TITLE>/<LEMMA_ID>",
          "isWap": 0,
          "isPersonal": 0
        }
      ]
    }
  }
}
```

### `type=rejected`

```json
{
  "errno": 0,
  "data": {
    "range": [1, 1],
    "size": 15,
    "pages": {
      "1": [
        {
          "commitId": "<COMMIT_ID>",
          "lemmaId": "<LEMMA_ID>",
          "lemmaTitle": "<LEMMA_TITLE>",
          "lemmaDesc": "<LEMMA_DESC>",
          "createTime": "<CREATE_TIME>",
          "auditTime": "<AUDIT_TIME>",
          "url": "/item/<ENCODED_TITLE>/<LEMMA_ID>",
          "reasons": [],
          "showChatButton": 0,
          "isBaikeV6": 1,
          "isWap": 0,
          "isPersonal": 0,
          "showPersonalGuide": true,
          "mentorComment": [
            {
              "reasonTitle": "您编辑的义项名错误",
              "reasonCnt": 1
            },
            {
              "reasonTitle": "您编辑的内容缺乏对应的参考资料",
              "reasonCnt": 6
            }
          ],
          "waitForPersonal": 1,
          "kpdClassify": [
            {
              "id": "<CLASSIFY_ID>",
              "name": "网络红人"
            }
          ]
        },
        {
          "commitId": "<COMMIT_ID>",
          "lemmaId": "<LEMMA_ID>",
          "lemmaTitle": "<LEMMA_TITLE>",
          "lemmaDesc": "<LEMMA_DESC>",
          "createTime": "<CREATE_TIME>",
          "auditTime": "<AUDIT_TIME>",
          "url": "/item/<ENCODED_TITLE>/<LEMMA_ID>",
          "reasons": [
            {
              "desc": "<h2>...</h2><p>...</p>",
              "help": "https://baike.baidu.com/item/...",
              "discuss": "http://baike.baidu.com/user/question"
            }
          ],
          "showChatButton": 0,
          "isBaikeV6": 1,
          "isWap": 0,
          "isPersonal": 0,
          "showPersonalGuide": true,
          "waitForPersonal": 0,
          "isPersonalEdit": 0,
          "kpdClassify": [
            {
              "id": "<CLASSIFY_ID>",
              "name": "虚拟人物"
            }
          ]
        }
      ]
    }
  }
}
```

### `type=feedback`

```json
{
  "errno": 0,
  "data": {
    "range": [1, 1],
    "size": 1,
    "total": 1,
    "pages": {
      "1": [
        {
          "commitId": "<COMMIT_ID>",
          "lemmaId": "<LEMMA_ID>",
          "lemmaTitle": "<LEMMA_TITLE>",
          "lemmaDesc": "<LEMMA_DESC>",
          "createTime": "<CREATE_TIME>",
          "isCreated": 0,
          "isComplex": 34,
          "extData": {
            "newEditor": 1,
            "isBaikeV6": 1,
            "isFrontV6": 1,
            "lemmaId": "<EXT_LEMMA_ID>",
            "subLemmaId": "<SUB_LEMMA_ID>",
            "notify": true,
            "notifyTel": "<REDACTED_PHONE>",
            "wapEdit": 0,
            "isSapp": 0,
            "origAuditArea": 87,
            "origCommandNo": "<ORIG_COMMAND_NO>",
            "uip": "<REDACTED_IP>",
            "isPartial": 0
          },
          "auditArea": 98,
          "versionId": "<VERSION_ID>",
          "auditTime": "<AUDIT_TIME>",
          "auditReason": {
            "tag": [],
            "comment": "",
            "preAuditArea": 87
          },
          "auditStatus": 1,
          "manualArea": "用户协作审核区",
          "url": "/item/<ENCODED_TITLE>/<LEMMA_ID>",
          "isWap": 0,
          "isPersonal": 0
        }
      ]
    }
  }
}
```

### `type=drafts`

```json
{
  "errno": 0,
  "data": {
    "range": [1, 3],
    "size": 15,
    "pages": {
      "1": [
        {
          "draftId": "<DRAFT_ID>",
          "lemmaId": "<LEMMA_ID>",
          "lemmaTitle": "<LEMMA_TITLE>",
          "lemmaDesc": "<LEMMA_DESC>",
          "createTime": "<CREATE_TIME>",
          "isCreated": 0,
          "isWap": 0,
          "url": "/item/<ENCODED_TITLE>/<LEMMA_ID>"
        },
        {
          "draftId": "<DRAFT_ID>",
          "lemmaId": "<LEMMA_ID_OR_0>",
          "lemmaTitle": "<LEMMA_TITLE>",
          "lemmaDesc": "<LEMMA_DESC>",
          "createTime": "<CREATE_TIME>",
          "isCreated": 1,
          "isWap": 0,
          "url": null
        },
        {
          "draftId": "<DRAFT_ID>",
          "lemmaId": "<LEMMA_ID_OR_0>",
          "lemmaTitle": "<LEMMA_TITLE>",
          "lemmaDesc": "<LEMMA_DESC>",
          "createTime": "<CREATE_TIME>",
          "isCreated": 2,
          "isWap": 0,
          "url": null
        }
      ]
    }
  }
}
```

## 响应字段

### 顶层字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `errno` | integer | 错误码，`0` 表示成功 |
| `data` | object | 业务数据 |

### `data` 字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `range` | integer[] | 本次返回的页码范围，例如 `[1, 5]` |
| `size` | integer | 每页条目数 |
| `total` | integer | 总条目数；当前已确认只在 `feedback` 返回 |
| `pages` | object | 以页码字符串为键的结果集 |

### `pages[n][]` 通用字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `lemmaId` | integer | 词条 ID；新建词条审核失败时可能为 `0` |
| `createTime` | integer | 创建时间，Unix 时间戳，秒 |
| `lemmaTitle` | string | 词条标题 |
| `lemmaDesc` | string | 词条简介 |
| `url` | string \| null | 词条相对路径；新建词条未生成正式页面时可能为 `null` |
| `isWap` | integer | WAP 标记，`0/1` |
| `isPersonal` | integer | 个人相关标记，`0/1` |

### `isCreated` 枚举

| 值 | 说明 |
| --- | --- |
| `0` | 不是新建，表示编辑已有词条 |
| `1` | 新建词条 |
| `2` | 在已有同名词条的情况下新建，通常可理解为新建义项 |

### `isComplex` 已知规则

| 值 | 说明 |
| --- | --- |
| `0` | 普通版本 |
| `1` | 复杂版本 |

补充规则：

- 在 `feedback` 响应中，`isComplex` 与 `type` 相同。
- 因此当 `feedback.type=34` 时，`feedback.isComplex=34`。
- 同理，如果 `feedback.type=35`，则 `feedback.isComplex` 也应为 `35`。

### `type` 已确认取值

| 值 | 说明 |
| --- | --- |
| `0` | 普通版本 |
| `1` | 复杂版本 |
| `34` | 优质 + 特色版本 |
| `35` | 复杂 + 优质 + 特色版本 |

### `type=passed` 条目特有字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `versionId` | integer | 当前版本 ID |
| `baseVersionId` | integer | 基础版本 ID |
| `auditTime` | integer | 审核时间，Unix 时间戳，秒 |
| `type` | integer | 版本类型，当前已确认 `0`、`1`、`34`、`35`，见下方 `type` 已确认取值 |
| `isComplex` | integer | 版本复杂度标记，见下方 `isComplex` 已知规则 |
| `isCreated` | integer | 创建状态标记，见下方 `isCreated` 枚举 |
| `isGood` | integer | 是否优质内容标记，`0/1` |
| `isFeatured` | integer | 是否精选标记，`0/1` |
| `isCovered` | integer | 覆盖标记，`0/1` |
| `modified` | object \| null | 后续被修改的信息，没有则为 `null` |

### `type=auditing` 条目特有字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `commitId` | integer | 当前待审核提交 ID |
| `isCreated` | integer | 创建状态标记，见下方 `isCreated` 枚举 |
| `isComplex` | integer | 版本复杂度标记，见下方 `isComplex` 已知规则 |
| `extData` | object | 审核中版本的扩展信息 |

### `type=rejected` 条目特有字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `commitId` | integer | 当前被驳回提交 ID |
| `auditTime` | integer | 驳回时间，Unix 时间戳，秒 |
| `reasons` | object[] | 结构化驳回原因列表，可能为空 |
| `mentorComment` | object[] | 导师评语摘要列表，可能不存在或为空 |
| `showChatButton` | integer | 是否显示沟通按钮；当前实测样例固定为 `0` |
| `isBaikeV6` | integer | 是否百科 V6 标记；当前实测样例固定为 `1` |
| `showPersonalGuide` | boolean | 是否显示个人引导；当前实测样例固定为 `true` |
| `waitForPersonal` | integer | 是否等待个人处理；当前实测存在 `0/1` |
| `isPersonalEdit` | integer | 是否个人编辑标记，部分记录存在；当前实测样例值为 `0` |
| `kpdClassify` | object[] | 分类信息列表 |

### `type=feedback` 条目特有字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `commitId` | integer | 当前反馈记录对应的提交 ID |
| `versionId` | integer | 版本 ID |
| `auditTime` | integer | 审核时间，Unix 时间戳，秒 |
| `auditArea` | integer | 当前审核区域编号，含义待补充 |
| `manualArea` | string | 人工审核区域名称 |
| `auditStatus` | integer | 审核状态码；当前样例中为 `1`，精确枚举待确认 |
| `auditReason` | object | 审核原因信息 |
| `isCreated` | integer | 创建状态标记，见下方 `isCreated` 枚举 |
| `isComplex` | integer | 版本复杂度标记；在 `feedback` 中该字段与 `type` 相同，见下方 `isComplex` 已知规则 |
| `extData` | object | 任务上下文扩展信息 |

### `type=drafts` 条目特有字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `draftId` | integer | 草稿 ID |
| `isCreated` | integer | 创建状态标记，见下方 `isCreated` 枚举 |

### `modified` 字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `versionId` | integer | 修改后的版本 ID |
| `lemmaId` | integer | 词条 ID |
| `auditTime` | integer | 修改版本审核时间，Unix 时间戳，秒 |
| `uid` | integer | 修改者用户 ID |
| `extFlag` | integer | 扩展标记，含义待补充 |

### `extData` 字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `newEditor` | integer | 是否新编辑器标记，`0/1`，基于样例推测 |
| `isBaikeV6` | integer | 是否百科 V6 标记，`0/1`，基于样例推测 |
| `isFrontV6` | integer | 是否前端 V6 标记，`0/1`，基于样例推测 |
| `lemmaId` | integer | 任务内关联词条 ID，不同于外层百科 `lemmaId` |
| `subLemmaId` | integer | 任务内子词条 / 子义项 ID |
| `notify` | boolean | 是否启用通知，基于样例推测 |
| `notifyTel` | string | 通知手机号，敏感字段，公开示例应脱敏 |
| `wapEdit` | integer | 是否来自 WAP 编辑，`0/1`，基于样例推测 |
| `isSapp` | integer | 是否来自某 App 端标记，基于样例推测 |
| `origAuditArea` | integer | 任务上下文中的原审核区域编号 |
| `origCommandNo` | integer | 任务上下文中的原命令编号 |
| `uip` | string | 用户 IP，敏感字段，公开示例应脱敏 |
| `isPartial` | integer | 是否部分编辑标记，`0/1`，基于样例推测 |

### `auditReason` 字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `tag` | array | 审核标签列表；当前样例为空数组 |
| `comment` | string | 审核备注 |
| `preAuditArea` | integer | 之前的审核区域编号；当前样例中与 `extData.origAuditArea` 一致 |

### `reasons[]` 字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `desc` | string | 驳回原因说明，可能包含 HTML 片段 |
| `help` | string | 帮助页面链接，可能为空字符串 |
| `discuss` | string | 反馈或讨论页面链接 |

### `mentorComment[]` 字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `reasonTitle` | string | 驳回原因标题摘要 |
| `reasonCnt` | integer | 该原因出现次数 |

### `kpdClassify[]` 字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | integer | 分类 ID |
| `name` | string | 分类名称 |

## 调用结果解读

- `pages` 是一个以页码为键的对象，不是扁平数组。
- 当前样例中：
  - `from=1`
  - `count=5`
  - `size=15`
- 目前样例表明：`from` 是起始页码，`count` 是连续返回的页数，`size` 是每页条目数。
- 当前实测中，`count` 的最大可用值为 `10`；当 `count>=11` 时接口返回 `errno=470002`。
- 例如：`from=1&count=5&size=15` 时，`passed` 样例返回页码 `1` 到 `5`，每页最多 `15` 条。
- 再例如：`from=6&count=5&size=15` 时，`passed` 样例返回页码 `6` 到 `10`，每页最多 `15` 条。
- 如果实际剩余页数不足 `count`，返回范围会缩短到最后一页。比如 `drafts` 样例请求 `from=1&count=5`，实际只返回页码 `1` 到 `3`。
- 从请求形态看，`passed`、`auditing`、`rejected`、`feedback`、`drafts` 共用同一接口，但不是完全相同的参数集合。
- `passed`、`auditing`、`rejected`、`drafts` 的样例都带了 `filter=all`、`size=15` 和参数 `_`。
- `feedback` 的请求只需要 `tk`、`type`、`from`、`count`，并在响应中额外返回 `total`。
- `_` 在已观测的 `passed`、`auditing`、`rejected`、`drafts` 请求里，参数名不能省略；值既可以是毫秒时间戳，也可以为空字符串。
- `feedback` 当前实测未携带 `_` 也能正常返回；携带空值 `_=` 也可返回。
- `type=passed` 下，`filter=created`、`filter=complex`、`filter=good`、`filter=featured` 的响应结构都与 `filter=all` 相同。
- `filter=created` 当前实测对应创建版本筛选。
- `filter=complex` 当前实测对应复杂版本筛选，结果中既可能出现 `type=1`，也可能出现 `type=35`。
- `type=passed` 下，`filter=good` 与 `filter=featured` 的响应结构与 `filter=all` 相同。
- 当前 `good` 和 `featured` 样例返回结果一致，是因为这批样例条目同时满足 `isGood=1`、`isFeatured=1`；两者是独立标记，可以分开出现。
- `passed` 返回的是已审核通过的版本信息，主键更接近 `versionId`。
- `auditing` 返回的是待审核提交信息，主键更接近 `commitId`，并携带 `extData`。
- `rejected` 返回的是被驳回的提交信息，主键同样更接近 `commitId`，并附带驳回原因或导师评语。
- `feedback` 返回的是反馈记录，单条同时包含 `commitId`、`versionId`、`auditStatus` 和 `auditReason`。
- `drafts` 返回的是草稿箱记录，主键为 `draftId`。
- 已有词条草稿的「继续编辑」链接使用 `/wikisubmit/draftload?entry=us_draft&type=draft&id=<DRAFT_ID>`，打开后由草稿编辑页以 `draftId` 接收同一个值。见[草稿重开实测](../../workflows/editor-draft-roundtrip.md#页面入口)。
- `rejected` 中 `reasons` 与 `mentorComment` 都可能为空或缺省；当前实测首屏样例中两者表现为互斥出现。
- `rejected` 中新建失败的词条可能出现 `lemmaId=0`、`url=null`。
- `isComplex` 已确认不是布尔值：常规取值 `0` 表示普通版本，`1` 表示复杂版本；在 `feedback` 响应中该字段与 `type` 相同。
- `isCreated` 已确认是枚举值，不是布尔值：`0` 表示编辑已有词条，`1` 表示新建词条，`2` 表示在已有同名词条情况下新建义项。
- `auditing.extData` 与 `feedback.extData` 结构基本一致，当前实测差异是 `feedback.extData` 额外出现 `isPartial`。
- `extData` 表示任务上下文信息；其中的 `lemmaId`、`subLemmaId` 属于任务侧标识，不应与外层百科字段直接混用。

## 已知限制

- 当前已确认 `passed`、`auditing`、`rejected`、`feedback`、`drafts` 五个 `type` 值，且五者条目结构不完全一致。
- `count` 的上限当前是基于实测得到的 `10`，尚未确认是否所有账号、所有 `type` 都完全一致。
- 请求头中的 `Referer`、`X-Requested-With` 是否强制必需，还需要最小化测试。
- 该接口依赖登录态，不适合匿名直接调用。
- `extData` 已确认属于任务上下文，但其中多数状态字段的精确业务定义仍需继续验证。
- `reasons[].desc` 可能包含 HTML 片段，调用方如果直接展示，需要做转义或安全过滤。
- `feedback` 的 `auditStatus`、`auditArea`、`preAuditArea` 目前只有单一样例，枚举或业务含义仍需继续验证。
- `filter=good` 与 `filter=featured` 是独立筛选条件，但当前仓库里还缺少“只满足其中一个标记”的响应样例。
