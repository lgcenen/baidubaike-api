# 编辑页 data 数据模型

## 适用范围

- 页面：`https://baike.baidu.com/editor/load/editload`
- 目标：研究编辑界面各个区域与提交参数 `data=` 的对应关系
- 用途：帮助制作第三方编辑器、自动化填充器或离线构造器
- 说明：本文档基于浏览器页面实测、运行时代码检视和序列化前后对比整理；示例均已脱敏，不保留真实词条名、真实 ID、真实时间

## 核心结论

- `data` 不是片段参数，而是整页编辑状态的 JSON 字符串
- `预览`、`存草稿`、`提交` 共用同一套主序列化结构
- 正文主体采用“双轨存储”：
  - 富文本块直接写入 `lemmaContent.html`
  - 图片、表格、图册等模块单独写入 `lemmaContent.module`
- 正文表格本质上也是块模块 `type_table`，`lemmaContent.html` 只保留块占位符
- 词条模块 `TYPE_CARD_*` 同样采用“HTML 占位符 + module 详情”模式
- 基础信息不是纯平面 KV，而是模板字段、自定义字段混合结构
- 参考资料详情不直接内嵌在正文里，而是单独放在 `lemmaReference`

## 传输形态

`data` 在请求里当前表现为表单字段，而不是 Base64、二进制或分块上传。

常见形式：

```text
data=<JSON_STRING>
```

提交链路中，`data` 通常与其他顶层参数一起进行表单编码，例如：

```text
commitFrom=<VALUE>&commitEntry=<VALUE>&createFrom=<VALUE>&data=<JSON_STRING>&draftId=<VALUE>&modifyReason=<VALUE>&nowNotifyState=<VALUE>&tk=<TK>
```

## 序列化入口

当前运行时代码中，已直接确认的两个主序列化函数都位于同一前端模块内：

- `W8()`：整页序列化，供预览、草稿、提交使用
- `Sv()`：检测链路序列化，供 `AI智能检测` 使用

`W8()` 的关键逻辑可概括为：

```js
const data = collectPageState();
return JSON.stringify(data).replace(/\u200b/gi, "");
```

当前实测中，`W8()` 与 `Sv()` 的顶层结构一致，但仍有少量差异，已观测到的差异路径仅有：

- `lemmaBasicInfo.customContent.<INDEX>.data.aigc`
- `lemmaBasicInfo.splitIndex`
- `lemmaBasicInfo.tplContent.<INDEX>.data.<INDEX>.aigc`
- `lemmaBasicInfo.tplContent.<INDEX>`

这意味着：

- 如果目标是提交/存草稿/预览，应以 `W8()` 对应的数据结构为准
- 如果目标是复刻检测请求，需注意 `lemmaBasicInfo` 中少量字段会被重新整理

## data 顶层结构

当前已直接确认的顶层键：

```json
{
  "lemmaInfo": {},
  "lemmaAbstract": {},
  "lemmaBasicInfo": {},
  "lemmaContent": {},
  "lemmaReference": {},
  "extendModules": {},
  "isBaikeV6": 1
}
```

`isBaikeV6` 在同一次草稿往返中观测到布尔值 `true` 和数字 `1`。详见[草稿重开实测](../workflows/editor-draft-roundtrip.md#重开后的序列化差异)。

### lemmaInfo

```json
{
  "lemmaId": "<LEMMA_ID>",
  "lemmaTitle": "<LEMMA_TITLE>",
  "lemmaDesc": "<LEMMA_DESC>",
  "lemmaType": ["<TYPE_ID>"],
  "versionId": "<VERSION_ID>"
}
```

说明：

- `lemmaTitle` 是词条标题
- `lemmaDesc` 对应编辑页中的“义项名”输入框
- `lemmaType` 为分类数组
- `versionId` 为当前编辑基线版本
- 已有词条与重开的草稿样例中，`lemmaId` 和 `versionId` 均为数字，且重开前后保持一致。

### lemmaAbstract

```json
{
  "content": "<ABSTRACT_HTML>",
  "absImg": {
    "imgs": [],
    "desc": "<ABSTRACT_IMAGE_DESC>",
    "wapImg": {},
    "shareImg": {}
  }
}
```

说明：

- `content` 对应概述富文本
- `absImg` 是概述图整体结构，不只是单张图片 URL

### lemmaBasicInfo

```json
{
  "tplContent": [],
  "customContent": []
}
```

模板字段和自定义字段都不是简单字符串，而是字段对象数组。

模板字段示例：

```json
{
  "data": {
    "dataType": "text",
    "hasNote": false,
    "note": "",
    "reference": [],
    "value": "<VALUE>",
    "id": "<FIELD_DATA_ID>"
  },
  "key": "<FIELD_KEY>",
  "title": "<FIELD_TITLE>",
  "id": "<FIELD_ID>"
}
```

多值模板字段示例：

```json
{
  "data": [
    {
      "id": "<FIELD_DATA_ID>",
      "dataType": "text",
      "hasNote": false,
      "note": "",
      "reference": [],
      "value": "<VALUE>"
    }
  ],
  "key": "<FIELD_KEY>",
  "title": "<FIELD_TITLE>",
  "id": "<FIELD_ID>"
}
```

自定义字段示例：

```json
{
  "data": {
    "reference": ["<REF_UUID>"],
    "hasNote": true,
    "note": "<NOTE>",
    "value": "<VALUE>",
    "dataType": "",
    "id": "<FIELD_DATA_ID>"
  },
  "key": "customDefault",
  "title": "<FIELD_TITLE>",
  "custom": true,
  "id": "<FIELD_ID>"
}
```

### lemmaContent

```json
{
  "html": "<BODY_HTML>",
  "module": {
    "<MODULE_ID>": {}
  }
}
```

说明：

- `html` 保存正文的块结构、段落、列表、内链、引用占位等
- `module` 保存图片、表格、图册等模块详情
- `html` 中通过 `data-module-key` 关联到 `module` 对象中的对应项

### lemmaReference

```json
{
  "0": {
    "type": "1",
    "uuid": "<REF_UUID>",
    "publishDate": "",
    "refDate": "<REF_DATE>",
    "site": "<SITE>",
    "title": "<TITLE>",
    "url": "<REF_URL>",
    "orderNumber": "<REF_ORDER>"
  }
}
```

说明：

- `lemmaReference` 是对象，不是数组
- 键通常是序号字符串
- 当前已直接实测的“网络资料”参考项至少包含：
  - `type`
  - `uuid`
  - `publishDate`
  - `refDate`
  - `site`
  - `title`
  - `url`
  - `orderNumber`
- 既有词条的整页预览中，`type="1"` 参考项可包含 `encodeUrl` 而省略 `url`，该样例中的 `orderNumber` 为数字。草稿往返可能改变 `encodeUrl`，正文引用仍通过 `uuid` 关联。
- 同一词条还观测到 `type="2"` 的出版物参考项，字段包括 `author`、`name`、`place`、`publisher`、`publishYear`、`refPage`、`imgs`、`isPublic`、`encodeUrl`、`title`、`type`、`uuid`、`orderNumber`。
- 正文里的引用标记不会直接展开为完整参考资料，而是通过独立结构保存

### extendModules

当前实测结构：

```json
{
  "extendAlbum": [],
  "extendLoft": {}
}
```

## 已实测的界面映射

下表只列已做过前后对比的控件。

| 编辑界面动作 | `data` 变化路径 | 当前结论 |
| --- | --- | --- |
| 修改“义项名”输入框 | `lemmaInfo.lemmaDesc` | 对应义项描述，不是 `lemmaTitle` |
| 修改概述富文本 | `lemmaAbstract.content` | 概述正文直接写入 HTML 字符串 |
| 修改模板信息项单值字段 | `lemmaBasicInfo.tplContent.<INDEX>.data.value` | 单值模板字段使用对象结构 |
| 修改模板信息项多值字段 | `lemmaBasicInfo.tplContent.<INDEX>.data.<INDEX>.value` | 多值模板字段使用数组结构 |
| 修改自定义信息项 | `lemmaBasicInfo.customContent.<INDEX>.data.value` | 自定义字段单独位于 `customContent` |
| 修改正文一级目录标题 | `lemmaContent.html` | 标题文本直接体现在正文 HTML |
| 修改正文二级目录标题 | `lemmaContent.html` | 当前表现与一级目录一致 |
| 修改正文普通段落文本 | `lemmaContent.html` | 段落文本直接体现在正文 HTML |
| 修改正文表格单元格 | `lemmaContent.module.<MODULE_ID>.data.html` | 当前已确认正文表格主体保存在 `type_table` 模块内，`lemmaContent.html` 仅保留块占位符 |
| 添加“网络资料”参考资料 | `lemmaReference.<INDEX>` + `lemmaContent.html` | 当前已确认会新增一个参考对象，并在当前光标位置插入新的引用标记 |
| 修改图片说明输入框 | 普通 DOM 输入事件未能直接写回 | 当前仅确认目标应属于图片模块数据 |
| 修改表格标题输入框 | 普通 DOM 输入事件未能直接写回 | 当前仅确认不是普通纯文本 DOM 同步 |

## 正文 HTML 形式

正文主结构当前已直接确认写在 `lemmaContent.html` 中，常见形式如下。

### 一级标题

```html
<h2 data-id="<BLOCK_ID>">一级标题</h2>
```

### 二级标题

```html
<h3 data-id="<BLOCK_ID>">二级标题</h3>
```

### 普通段落

```html
<p data-id="<BLOCK_ID>">段落文本</p>
```

### 带引用标记的段落

```html
<p data-id="<BLOCK_ID>">
  段落文本
  <img
    data-id="<REF_UUID>"
    data-ctrid=""
    class="scapegoat-ref"
    src="https://baikebcs.bdimg.com/cms/wiki-react-editor/ref/<REF_ORDER>.svg"
  >
</p>
```

说明：

- 正文中的参考标记当前表现为 `<img class="scapegoat-ref">`
- 参考资料详情仍保存在 `lemmaReference`
- 当前已直接确认：
  - `img.scapegoat-ref[data-id]` 对应 `lemmaReference.<INDEX>.uuid`
  - `ref/<REF_ORDER>.svg` 对应参考资料的显示序号
  - 添加参考资料时，正文会在当前光标位置新增一个引用标记
- 其他参考资料类型是否完全复用同一绑定规则，仍需继续验证

### 列表

```html
<ul data-id="<BLOCK_ID>">
  <li data-id="<BLOCK_ID>">列表项</li>
</ul>
```

### 粗体

```html
<b>粗体文本</b>
```

### 内链

```html
<a data-lemmaid="<LEMMA_ID>" href="#">词条链接</a>
```

说明：

- 正文内链直接序列化在 `lemmaContent.html` 中
- 当前样例里，内链可与 `<b>`、列表项等结构嵌套

## 正文模块形式

模块不是孤立存在，而是：

1. 在 `lemmaContent.html` 中插入占位符
2. 在 `lemmaContent.module` 中保存模块详情

### HTML 中的行内模块占位符

```html
<span
  data-module-type="inline"
  data-module-key="<MODULE_ID>"
  data-id="<MODULE_ID>"
  class="editor-module"
  data-module-style="type_image_largecenter"
></span>
```

当前结论：

- `data-module-key` 就是 `lemmaContent.module` 中的键
- 对经典行内模块，当前样例里 `data-id` 与 `data-module-key` 相同
- 第三方编辑器如果要正确插入模块，不能只改 HTML，必须同步生成 `module` 项

### HTML 中的块模块占位符

```html
<section
  data-module-style="type_table"
  data-module-type="block"
  data-module-key="<MODULE_KEY>"
  class="editor-module"
  data-id="<MODULE_INSTANCE_ID>"
></section>
```

当前结论：

- 块模块用于正文表格和 `TYPE_CARD_*` 词条模块
- `data-module-key` 对应 `lemmaContent.module` 的对象键
- `data-id` 对应模块对象内部的 `id`
- 对经典模块如 `type_table`，当前样例里两者可相同
- 对 `TYPE_CARD_*` 模块，当前实测里两者可以不同，构造时应同时保留

### 图片模块 `type_image`

```json
{
  "id": "<MODULE_ID>",
  "type": "type_image",
  "data": {
    "owner": "<OWNER>",
    "type": "largecenter",
    "height": 0,
    "width": 0,
    "picId": "<PIC_ID>",
    "url": "<PIC_URL>",
    "desc": "<PIC_DESC>",
    "reference": ["<REF_UUID>"],
    "picStatus": 0
  }
}
```

当前结论：

- 图片说明最终目标字段应为 `module.<MODULE_ID>.data.desc`
- 图片引用最终目标字段应为 `module.<MODULE_ID>.data.reference`
- `picStatus` 可在草稿重开后的预览数据中省略，模块仍使用原 ID。
- 但当前页面上的图片说明输入框，普通 `input/change/blur` 事件不足以直接写回序列化结果，说明它依赖更深一层的组件提交逻辑

### 表格模块 `type_table`

```json
{
  "id": "<MODULE_INSTANCE_ID>",
  "type": "type_table",
  "data": {
    "html": "<TABLE_HTML>",
    "noborder": 1
  }
}
```

当前结论：

- 正文中的表格不直接写入 `lemmaContent.html`
- `lemmaContent.html` 只保存 `<section data-module-style="type_table">` 块占位符
- 表格主体 HTML 保存在 `lemmaContent.module.<MODULE_KEY>.data.html`
- 当前样例中的表格模块 `noborder` 均为 `1`
- 表格模块内部仍可再嵌入行内模块，例如单元格中的图片会以 `<span data-module-style="type_image_largecenter">` 形式继续引用 `lemmaContent.module` 中的图片模块

### 图册模块 `type_album`

```json
{
  "id": "<MODULE_ID>",
  "type": "type_album",
  "data": {
    "desc": "<ALBUM_DESC>",
    "type": "gallery",
    "pics": [
      {
        "owner": "<OWNER>",
        "desc": "<PIC_DESC>",
        "width": 0,
        "height": 0,
        "url": "<PIC_URL>",
        "id": "<PIC_ITEM_ID>",
        "picId": "<PIC_ID>",
        "picStatus": 0,
        "isCover": true
      }
    ]
  }
}
```

## 词条模块 `TYPE_CARD_*`

当前已确认：

- 右侧“词条模块 / 还可以创建新模块”的清单来自前端 bundle 内置配置
- 配置中已直接确认 21 个模块名与 `TYPE_CARD_*` 键的对应关系
- 打开模块弹窗时，编辑器会按模块键动态加载 schema：

```text
https://baikebcs.bdimg.com/cms/wiki-react-editor/tplschema/online/<TYPE_CARD_KEY>.json
```

- 已直接实测插入过 `TYPE_CARD_MOVIE`
- 当前实测中，插入 `TYPE_CARD_*` 后新增的核心变化只有两处：
  - `lemmaContent.html` 中新增块模块占位符
  - `lemmaContent.module.<MODULE_KEY>` 中新增模块对象

### `TYPE_CARD_*` 的外层结构

当前已直接确认的外层形态如下：

```json
{
  "type": "<TYPE_CARD_KEY>",
  "data": {
    "catalog": {
      "level": 1,
      "text": "<CATALOG_TEXT>"
    },
    "key": "<TYPE_CARD_KEY>",
    "data": []
  },
  "id": "<MODULE_INSTANCE_ID>"
}
```

对应的 `lemmaContent.html` 占位符形态：

```html
<section
  data-module-type="block"
  data-module-key="<MODULE_KEY>"
  data-id="<MODULE_INSTANCE_ID>"
  class="editor-module"
  data-module-style="<TYPE_CARD_KEY>"
></section>
```

说明：

- `catalog.text` 与右侧模块名通常一致，但并非总是相同
- 当前已确认 `TYPE_CARD_POEM` 的模块名是“古诗文”，但 `catalog.text` 为“作品原文”
- 多数 `TYPE_CARD_*` 模块把 `data.data` 组织为“行数组 + 字段元组”
- 少数模块为“平铺字段数组”，不使用行元组

### 词条模块清单

| 模块名 | 键名 | `catalog.text` | `catalog.level` | schema 形态 |
| --- | --- | --- | --- | --- |
| 参演电影 | `TYPE_CARD_MOVIE` | `参演电影` | `1` | 行元组，6 列 |
| 参演电视剧 | `TYPE_CARD_TELEPLAY` | `参演电视剧` | `1` | 行元组，6 列 |
| 音乐专辑 | `TYPE_CARD_MUSICALBUM` | `音乐专辑` | `1` | 行元组，8 列 |
| 音乐单曲 | `TYPE_CARD_MUSICSINGLE` | `音乐单曲` | `2` | 行元组，6 列 |
| 为他人创作 | `TYPE_CARD_MUSICFOROTHERS` | `为他人创作` | `2` | 行元组，9 列 |
| 演唱会记录 | `TYPE_CARD_CONCERT` | `演唱会记录` | `1` | 行元组，2 列 |
| 综艺节目 | `TYPE_CARD_VARIETYSHOW` | `综艺节目` | `1` | 行元组，3 列 |
| 杂志写真 | `TYPE_CARD_MAGAZINE` | `杂志写真` | `1` | 行元组，5 列 |
| 获奖记录 | `TYPE_CARD_AWARD` | `获奖记录` | `1` | 行元组，6 列 |
| 演员表 | `TYPE_CARD_ACTOR` | `演员表` | `1` | 行元组，5 列 |
| 职员表 | `TYPE_CARD_STAFF` | `职员表` | `1` | 平铺字段，25 项 |
| 时间轴 | `TYPE_CARD_TIMEAXIS` | `时间轴` | `1` | 平铺字段，2 项 |
| 球员列表（足球） | `TYPE_CARD_FOOTBALLPLAYER` | `球员列表（足球）` | `1` | 行元组，5 列 |
| 球员列表（篮球） | `TYPE_CARD_BASKETBALLPLAYER` | `球员列表（篮球）` | `1` | 行元组，5 列 |
| 球员列表（排球） | `TYPE_CARD_VOLLEYBALLPLAYER` | `球员列表（排球）` | `1` | 行元组，5 列 |
| 角色介绍 | `TYPE_CARD_ROLE` | `角色介绍` | `1` | 行元组，5 列 |
| 分集剧情 | `TYPE_CARD_PLOT` | `分集剧情` | `1` | 行元组，3 列 |
| 星座主要星体 | `TYPE_CARD_MAJORSTARS` | `星座主要星体` | `2` | 行元组，6 列 |
| 食物营养成分 | `TYPE_CARD_NUTRIENTS` | `食物营养成分` | `1` | 平铺字段，49 项 |
| 出版图书 | `TYPE_CARD_PUBLICATION` | `出版图书` | `1` | 行元组，6 列 |
| 古诗文 | `TYPE_CARD_POEM` | `作品原文` | `1` | 行元组，3 列 |

### 代表模块的 schema 字段

#### `TYPE_CARD_MOVIE`

当前已确认字段顺序：

1. `movie`：作品名称
2. `moviePoster`：封面
3. `movieDateOfRelease`：上映时间
4. `movieRole`：饰演
5. `movieDirector`：导演
6. `movieStarring`：主演

当前已确认的编辑器类型：

- `movie`：`lemmaSelectorEditor`
- `moviePoster`：`imgUploadEditor`
- `movieDateOfRelease`：`dateTimeEditor`
- `movieRole`、`movieDirector`、`movieStarring`：基于数组模板的 `lemmaSelectorEditor`

说明：

- 作品名称字段内层 `data.value` 带 `title`、`id`
- 作品名称当前已确认带必填校验

#### `TYPE_CARD_STAFF`

当前已确认：

- 不是“行元组”模块，而是平铺字段数组
- 当前 schema 中直接枚举了 25 个职员角色字段
- 每个字段内部的 `data` 都是“可多值”的数组结构，适合录入多个同职能人员

当前已确认的字段示例：

- `staffPublisher`：出品人
- `staffProducer`：制作人
- `staffSupervisor`：监制
- `staffOriginalAuthor`：原著
- `staffDirector`：导演
- `staffScreenwriter`：编剧

#### `TYPE_CARD_TIMEAXIS`

当前已确认：

- 也是平铺字段数组
- 仅包含两项顶层字段：
  - `timeAxisInfo`：事件基础信息
  - `timeAxisEvents`：事件列表

#### `TYPE_CARD_NUTRIENTS`

当前已确认：

- 也是平铺字段数组
- 当前 schema 中直接枚举了 49 个营养字段
- 已明确出现的专用编辑器：
  - `inlineRichEditor`
  - `selectEditor`
  - `numberInputEditor`

当前已确认的字段示例：

- `nutrientsFoodName`：食物名称
- `nutrientsMeasure`：含量参考
- `nutrientsEnergy`：能量
- `nutrientsProtein`：蛋白质
- `nutrientsFat`：脂肪
- `nutrientsDietaryFiber`：膳食纤维

#### `TYPE_CARD_POEM`

当前已确认字段顺序：

1. `originalWorks`：作品原文
2. `notes`：词句注释
3. `vernacularTranslation`：白话译文

说明：

- 模块名是“古诗文”
- 目录文案使用“作品原文”

## 概述图形式

概述图不在 `lemmaContent.module`，而在 `lemmaAbstract.absImg`。

当前实测结构：

```json
{
  "imgs": [
    {
      "id": "<IMG_ID>",
      "url": "<IMG_URL>",
      "desc": "",
      "width": 0,
      "height": 0,
      "picId": "<PIC_ID>",
      "isCover": true,
      "refs": [],
      "picStatus": 0
    }
  ],
  "desc": "<ABSTRACT_IMAGE_DESC>",
  "wapImg": {
    "id": "<WAP_IMG_ID>",
    "url": "<IMG_URL>",
    "width": 0,
    "height": 0,
    "picId": "<PIC_ID>",
    "coverCrop": null,
    "ratio": "16:9",
    "picStatus": 0
  },
  "shareImg": {
    "id": "<SHARE_IMG_ID>",
    "url": "<IMG_URL>",
    "width": 0,
    "height": 0,
    "picId": "<PIC_ID>",
    "coverCrop": null,
    "picStatus": 0
  }
}
```

## 第三方编辑器实现建议

如果目标是自己构造 `data`，当前最稳的实现方式是：

1. 先构造顶层固定结构：
   - `lemmaInfo`
   - `lemmaAbstract`
   - `lemmaBasicInfo`
   - `lemmaContent`
   - `lemmaReference`
   - `extendModules`
   - `isBaikeV6`
2. 把正文块级结构写入 `lemmaContent.html`
3. 把图片、表格、图册等模块写入 `lemmaContent.module`
4. 在正文 HTML 中插入与 `module` 键一致的模块占位符
5. 把参考资料详情单独写入 `lemmaReference`
6. 如果要插入正文引用标记：
   - 在 `lemmaContent.html` 中插入 `<img class="scapegoat-ref">`
   - `data-id` 使用对应参考项的 `uuid`
   - `src` 使用 `https://baikebcs.bdimg.com/cms/wiki-react-editor/ref/<REF_ORDER>.svg`
7. 如果要构造 `TYPE_CARD_*`：
   - 同步生成块占位符 `<section data-module-style="<TYPE_CARD_KEY>">`
   - `lemmaContent.module.<MODULE_KEY>.type` 使用同名 `TYPE_CARD_*`
   - `lemmaContent.module.<MODULE_KEY>.data.catalog` 需与模块配置一致
   - `lemmaContent.module.<MODULE_KEY>.data.key` 需等于模块键名
   - `lemmaContent.module.<MODULE_KEY>.data.data` 的内层结构需遵循对应 schema
8. 基础信息区分：
   - 单值模板字段：`tplContent.<INDEX>.data.value`
   - 多值模板字段：`tplContent.<INDEX>.data[]`
   - 自定义字段：`customContent.<INDEX>.data`

## 当前仍未完全还原的点

- 图片说明输入框的完整前端提交逻辑
- 表格标题输入框的完整前端提交逻辑
- `lemmaReference.type` 在不同参考资料类型下的完整枚举
- `TYPE_CARD_STAFF`、`TYPE_CARD_TIMEAXIS`、`TYPE_CARD_NUTRIENTS` 的真实插入后 `data.data` 实例值，还缺一次完整序列化样例
- `Sv()` 检测序列化中 `lemmaBasicInfo` 差异字段的完整业务意义

## 本文档的边界

- 只描述浏览器已可见的序列化结果和前端行为
- 不包含登录绕过、权限绕过、风控规避或签名伪造内容
- 不保证百度百科前端模块名、键名和 HTML 细节长期稳定
