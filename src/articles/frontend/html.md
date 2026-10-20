---
title: 前端-HTML基础
icon: code
---

# 前端-HTML基础


本文先掌握语法和常用元素。浏览器解析、DOM 状态、脚本加载和安全策略放在 [HTML 进阶](./html-advanced.md) 中讨论。

## HTML 是什么

**HTML（HyperText Markup Language，超文本标记语言）**是一种描述网页内容和结构的标记语言。

“超文本”表示内容可以通过超链接连接到其他页面或资源；“标记语言”表示用标签表达内容的含义和结构。



::: sandpack#static example
@file /index.html

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>example</title>
</head>
<body>
    <h1>我的学习笔记</h1>
    <p>这一页记录我学习 HTML 的过程。</p>
    <a href="https://html.spec.whatwg.org/">阅读 HTML 标准</a>
</body>
</html>
```



:::

这里的 `h1` 表示一级标题，`p` 表示段落，`a` 表示链接。标签不是任意起的名字，而是浏览器能够理解的元素声明。

## 基础语法：标签、元素与内容

### 一个元素由什么组成

```html
<p>你好，HTML。</p>
```

| 部分 | 示例 | 含义 |
| --- | --- | --- |
| 开始标签 | `<p>` | 元素从这里开始 |
| 内容 | `你好，HTML。` | 元素内部的文本，也可以是允许的其他元素 |
| 结束标签 | `</p>` | 元素到这里结束 |
| 整个元素 | `<p>你好，HTML。</p>` | 开始标签、内容和结束标签组成的整体 |

“标签”和“元素”有关，但不是同一个概念。标签是标记的写法；元素是它表达的内容单位。

### 空元素没有结束标签

`img`、`input`、`meta`、`br` 等是空元素，不包含子内容，也不写结束标签：

```html
<img src="./photo.png" alt="学习笔记封面">
<input type="text" name="nickname">
<br>
```

不要写 `</img>` 或 `</input>`。普通元素仍要正确闭合，例如 `<div></div>`，不能用 `<div />` 代替。

### 元素可以有嵌套关系

```html
<article>
  <h2>今天的学习内容</h2>
  <p>我认识了<strong>标签与元素</strong>的区别。</p>
</article>
```

`article` 包含标题和段落，`p` 内又包含 `strong`。嵌套应当由内向外结束，不能交叉闭合。

```html
<!-- 正确 -->
<p><strong>重要内容</strong></p>

<!-- 错误：结束顺序交叉 -->
<strong>重要内容</strong>
```

缩进帮助开发这阅读，但不会改变元素之间的父子关系。不同元素允许包含的内容也不同，例如段落中不能随意嵌套 `div`。

参考：[HTML 标签与元素语法](https://html.spec.whatwg.org/dev/syntax.html#elements-2)。

## 属性：给元素补充信息

属性写在开始标签中，常用形式是 `属性名="属性值"`，多个属性用空格分隔：

```html
<a href="/notes" title="查看全部学习笔记">学习笔记</a>
```

`href` 表示链接目标；`title` 表示补充信息。属性不是写在内容区，也不是写在结束标签中。

单引号和双引号都可以包围属性值，但要成对出现。项目中建议统一用双引号。

```html
<img src="./photo.png" alt="学习笔记封面">
```

你之前遇到的 `<img src="./img.png />` 就是属性引号没有结束，正确写法为 `<img src="./img.png">`。

### 常见的全局属性

| 属性 | 含义 | 示例 |
| --- | --- | --- |
| `id` | 元素在文档中的唯一标识 | `id="introduction"` |
| `class` | 为元素分组，可包含多个名称 | `class="note featured"` |
| `lang` | 内容使用的语言 | `lang="zh-CN"` |
| `title` | 补充说明 | `title="完整说明"` |
| `data-*` | 存放自定义数据 | `data-order-id="1001"` |

同一文档中不要重复使用同一个 `id`。`class` 可以重复，用于表达多个元素属于同一组。`title` 不能代替正文或表单标签。

### 布尔属性不需要写 true

```html
<input type="text" name="nickname" required>
<button type="button" disabled>暂不可用</button>
```

`required` 表示必填，`disabled` 表示禁用。这类布尔属性只要出现就代表开启；要关闭，应移除属性。`disabled="false"` 仍然会禁用按钮。

参考：[全局属性](https://html.spec.whatwg.org/dev/dom.html#global-attributes)、[布尔属性](https://html.spec.whatwg.org/dev/common-microsyntaxes.html#boolean-attributes)。

## 一份完整 HTML 的基本结构

```html
<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>我的学习笔记</title>
  </head>
  <body>
    <h1>我的学习笔记</h1>
    <p>从基础语法开始学习 HTML。</p>
  </body>
</html>
```

| 部分 | 作用 |
| --- | --- |
| `<!DOCTYPE html>` | 文档类型声明，让新文档使用标准模式 |
| `html` | 文档的根元素 |
| `head` | 文档标题、编码等元信息 |
| `title` | 文档标题，通常显示在浏览器标签页上 |
| `body` | 文档主体内容 |

`title` 与 `h1` 不同：前者是文档元信息，后者是正文中的一级标题。DOCTYPE 不是普通标签，也不是 HTML 版本开关。

HTML 文件通常以 `.html` 为后缀。编写一个本地文件后可以通过浏览器打开，观察标题、段落和链接；后续工程中的资源加载则还需要结合服务地址理解。

## meta：先认识三个常用声明

### charset：字符编码

```html
<meta charset="utf-8">
```
它的作用是：告诉浏览器，应该用 UTF-8 编码把 HTML 文件中的字节转换成文字。 但是那就有疑问了，为什么我看到的是正常的文字呢，转化这个操作发生在什么时候呢。
虽然看起来是文字，但保存和传输时实际都是字节数据。浏览器需要按照某种编码规则，才能把这些数据还原成“你好”“标题”等文字。‘
那么这一块可能出现的问题就是，如果代码保存的编码和浏览器转换的编码不一致时，则会产生乱码情况。

### viewport：视口设置

```html
<meta name="viewport" content="width=device-width, initial-scale=1">
```

没有设置 viewport 时：
浏览器可能认为：“这个网页是给电脑看的，我先按 980px 宽排版，再整体缩小，塞进手机屏幕。”
所以你看到的文字、按钮都会很小，像一张缩小的电脑网页截图。
设置以后：
```html
<meta name="viewport" content="width=device-width, initial-scale=1.0">
```
相当于告诉浏览器： 就按手机的 390px 宽度排版，初始缩放比例为 1。 它决定的是：浏览器用“多宽的画布”来排版页面。
### description：文档摘要

```html
<meta name="description" content="记录 HTML 基础语法与常用元素的学习笔记。">
```

它提供页面摘要，不会直接作为正文显示，也不保证搜索引擎一定采用。其他策略类 `meta` 放到进阶文章再讲。

参考：[meta 元素](https://html.spec.whatwg.org/dev/semantics.html#the-meta-element)。

## 文本：标题、段落与强调

```html
<h1>HTML 学习笔记</h1>
<h2>基础语法</h2>
<h3>标签的组成</h3>
<p>一个普通元素通常包含开始标签、内容和结束标签。</p>
<p><strong>注意：</strong>标签应正确嵌套。</p>
<p>学习时要理解含义，<em>不要只记标签名称</em>。</p>
```

`h1` 到 `h6` 表示六级标题；按内容层次使用，不要只因为某种显示效果而跳级。`p` 表示段落，`strong` 表示重要性，`em` 表示语气强调。

需要表达内容里的换行，例如地址或诗句，可以用 `br`；独立段落应使用 `p`。

```html
<p>收件人：张三<br>地址：北京市某街道</p>
```

普通正文中的多个空格和换行通常不会逐个显示。需要保留代码文本的空白时，可以使用 `pre` 与 `code`：

```html
<pre><code>第一行
  第二行保留缩进</code></pre>
```

参考：[标题元素](https://html.spec.whatwg.org/dev/sections.html#the-h1,-h2,-h3,-h4,-h5,-and-h6-elements)、[段落与预格式化文本](https://html.spec.whatwg.org/dev/grouping-content.html)。

## 链接与资源路径

### a：链接到页面或当前位置

```html
<a href="https://html.spec.whatwg.org/">访问 HTML 标准</a>
<a href="./about.html">打开同目录的介绍页面</a>
<a href="#contact">跳转到联系信息</a>

<h2 id="contact">联系信息</h2>
```

`href` 提供目标地址；`#contact` 引用文档中对应的 `id`。需要新标签页打开时，明确添加 `target`：

```html
<a href="https://html.spec.whatwg.org/"
   target="_blank" rel="noopener">新标签页阅读标准</a>
```

### 相对路径与绝对地址

假设页面位于 `https://example.com/notes/index.html`，且没有额外的基准地址声明：

| 写法 | 含义 | 解析后的地址 |
| --- | --- | --- |
| `./photo.png` | 当前目录中的资源 | `https://example.com/notes/photo.png` |
| `../photo.png` | 上一级目录中的资源 | `https://example.com/photo.png` |
| `/photo.png` | 当前站点根目录中的资源 | `https://example.com/photo.png` |
| `https://cdn.example.com/photo.png` | 完整绝对地址 | 使用给定地址 |

本地文件路径、项目源码目录和浏览器访问地址不是同一个概念。先确认浏览器实际访问的页面地址，再判断相对路径。

参考：[链接元素](https://html.spec.whatwg.org/dev/text-level-semantics.html#the-a-element)、[URL 解析](https://url.spec.whatwg.org/#url-parsing)。

## 图片：src 指定资源，alt 表达含义

```html
<img src="./photo.png" alt="记录 HTML 学习过程的笔记封面">
```

`src` 是图片地址，`alt` 是替代文本。`alt` 应表达图片在当前内容中的含义，不要仅写文件名；纯装饰图片可以使用 `alt=""`。

图片无法显示时，检查文件是否存在、名称大小写是否一致、地址是否正确以及属性引号是否闭合。

参考：[img 元素](https://html.spec.whatwg.org/dev/embedded-content.html#the-img-element)。

## 列表：无序、有序与名称说明

```html
<!-- 没有先后顺序的内容 -->
<ul>
  <li>标题</li>
  <li>段落</li>
  <li>链接</li>
</ul>

<!-- 有顺序的步骤 -->
<ol>
  <li>创建 HTML 文件</li>
  <li>编写文档结构</li>
  <li>在浏览器中打开</li>
</ol>

<!-- 名称与对应说明 -->
<dl>
  <dt>HTML</dt>
  <dd>描述网页内容和结构的标记语言。</dd>
</dl>
```

`ul` 与 `ol` 的列表项使用 `li`；`dl` 用 `dt` 表达名称，`dd` 表达对应说明。选择是否有序，取决于内容是否具有先后关系。

## 表格：表达行列数据

```html
<table>
  <caption>本周学习计划</caption>
  <thead>
    <tr>
      <th scope="col">日期</th>
      <th scope="col">内容</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">周一</th>
      <td>标签与属性</td>
    </tr>
    <tr>
      <th scope="row">周二</th>
      <td>链接与图片</td>
    </tr>
  </tbody>
</table>
```

`tr` 是行，`th` 是表头单元格，`td` 是普通数据单元格，`caption` 是表格主题。`thead` 和 `tbody` 分别组织表头与主体，`scope` 说明表头对应行还是列。

参考：[列表元素](https://html.spec.whatwg.org/dev/grouping-content.html)、[表格元素](https://html.spec.whatwg.org/dev/tables.html)。

## 表单：标签、控件和提交

### 一个基本表单

```html
<form action="/feedback" method="post">
  <p>
    <label for="nickname">昵称</label>
    <input id="nickname" name="nickname" type="text" required>
  </p>
  <p>
    <label for="email">邮箱</label>
    <input id="email" name="email" type="email">
  </p>
  <p>
    <label for="message">留言</label>
    <textarea id="message" name="message" rows="4"></textarea>
  </p>
  <button type="submit">提交留言</button>
  <button type="reset">重置</button>
</form>
```

| 写法 | 含义 |
| --- | --- |
| `action` | 处理表单的服务地址 |
| `method` | 提交方式，常见为 GET 或 POST |
| `label for` | 与控件的 `id` 关联，说明控件用途 |
| `name` | 提交数据时的字段名 |
| `required` | 声明必填 |
| `type="submit"` | 提交表单 |
| `type="reset"` | 将控件重置为默认状态 |
| `type="button"` | 普通按钮，不主动提交表单 |

`id` 不等于 `name`：前者标识元素，后者命名提交字段。`textarea` 的初始文本写在开始和结束标签之间，而不是用 `value` 属性。

示例中的 `/feedback` 需要后端实现。只有 HTML 文件时，能观察控件与校验行为，但提交到不存在的接口会报错。

### 常见输入类型

```html
<input type="text" name="nickname">
<input type="email" name="email">
<input type="password" name="password">
<input type="number" name="quantity" min="1" max="10">
<input type="date" name="birthday">
<input type="file" name="attachment">
```

`password` 只是隐藏显示字符，不表示传输已经加密。`number` 适合数值，不适合手机号、订单编号等标识符。上传文件的表单通常还需要 `method="post"` 与 `enctype="multipart/form-data"`。

### 单选、复选与下拉选择

```html
<fieldset>
  <legend>学习阶段</legend>
  <label><input type="radio" name="level" value="beginner" checked>入门</label>
  <label><input type="radio" name="level" value="advanced">进阶</label>
</fieldset>

<label><input type="checkbox" name="topics" value="form">表单</label>
<label><input type="checkbox" name="topics" value="table">表格</label>

<label for="frequency">学习频率</label>
<select id="frequency" name="frequency">
  <option value="daily">每天</option>
  <option value="weekly">每周</option>
</select>
```

同一表单中，相同 `name` 的单选按钮组成一组；`value` 是选中后提交的值。复选框可以选择多项，下拉框使用 `option` 定义选项。

参考：[表单入门](https://html.spec.whatwg.org/dev/forms.html)、[input 类型](https://html.spec.whatwg.org/dev/input.html)。

## 元素语义化：让标签表达内容的角色

语义化就是根据内容的含义选择元素。例如，文章标题使用标题元素，导航使用链接和 `nav`，执行操作使用按钮。它关注“这是什么”，而不是“它显示在哪里”。

### 为什么不能所有内容都用 div

下面的代码只有通用容器，没有准确声明标题和导航角色：

```html
<div>学习笔记</div>
<div>首页</div>
<div>全部笔记</div>
```

按照内容含义选择元素之后：

```html
<h1>学习笔记</h1>
<nav aria-label="主导航">
  <a href="/">首页</a>
  <a href="/notes">全部笔记</a>
</nav>
```

标题层级与导航区域现在可以被浏览器和辅助技术识别；链接也具备原生导航行为。语义化帮助人和工具理解文档，不只是换几个标签名称。

### 常见语义元素怎样选

| 元素 | 表达的含义 | 常见用途 |
| --- | --- | --- |
| `header` | 介绍性内容 | 页面或文章的标题与介绍 |
| `nav` | 主要导航区域 | 站点导航、章节导航 |
| `main` | 文档主要内容 | 当前页面的核心内容 |
| `article` | 可独立理解的内容 | 文章、独立的学习记录 |
| `section` | 按主题组织的分组 | 一篇文章里的主题章节 |
| `aside` | 与周围内容间接相关的内容 | 补充说明、相关资料 |
| `footer` | 所属页面或章节的页脚信息 | 作者、版权、相关说明 |

`article` 强调内容的独立性，`section` 强调主题分组，通常应有标题。不是每个内容分组都要写成 `section`，没有合适语义时仍然使用通用容器。

### 通用容器仍然有用

`div` 是通用容器，`span` 是文本中的通用容器；没有更合适的语义元素时才使用它们。

```html
<div>
  <p>订单编号：<span>OD-1001</span></p>
</div>
```

### 用语义元素组织一份页面

组织一份页面时，可以优先表达内容的职责：

```html
<header>
  <h1>学习笔记</h1>
  <nav aria-label="主导航">
    <a href="/">首页</a>
    <a href="/notes">全部笔记</a>
  </nav>
</header>
<main>
  <article>
    <h2>今天的学习记录</h2>
    <p>今天认识了 HTML 的基础结构。</p>
  </article>
</main>
<footer>
  <p>作者：张三</p>
</footer>
```

`header` 表达介绍内容，`nav` 表达主要导航，`main` 表达主要内容，`article` 表达可独立理解的内容，`footer` 表达页脚信息。它们表达的是内容角色，并不是固定的屏幕位置。

### 交互元素与文字也有语义

```html
<!-- 导航使用链接，执行操作使用按钮 -->
<a href="/notes">查看全部笔记</a>
<button type="button">刷新笔记</button>

<!-- 重要性与语气强调是不同的含义 -->
<p><strong>重要：</strong>提交前检查信息。</p>
<p>请填写<em>本人</em>的邮箱。</p>
```

使用原生元素时，浏览器能提供相应的键盘操作与角色信息。仅给 `div` 添加 `role="button"` 不会自动获得原生按钮行为。

写完之后可以检查：标题是否反映内容层级、导航是否真的提供导航、普通操作是否使用按钮、通用容器是否有更准确的替代元素。

参考：[文档结构元素](https://html.spec.whatwg.org/dev/sections.html)、[通用容器](https://html.spec.whatwg.org/dev/grouping-content.html#the-div-element)。

参考：[优先使用原生 HTML 语义](https://www.w3.org/TR/using-aria/#rule1)。

## 现代项目中常用的其他元素

除了标题、链接、图片和表单，还应认识下面这些元素。选择它们看的是内容和需求，不是标签是否“流行”。示例中的图片、音视频路径需要替换成真实资源。

### figure / figcaption：内容与说明成组

```html
<figure>
  <img src="./learning-plan.png" alt="从基础语法到表单练习的学习路线">
  <figcaption>图一：HTML 学习计划。</figcaption>
</figure>
```

`figure` 将图片、图表、代码片段等独立内容组成一组，`figcaption` 为这一组内容提供说明。它不只用于图片；图片的 `alt` 和整组内容的说明也不是同一个用途。

参考：[figure 元素](https://html.spec.whatwg.org/dev/grouping-content.html#the-figure-element)。

### time / mark：时间与相关内容

```html
<p>发布时间：<time datetime="2026-10-14">2026 年 10 月 14 日</time></p>
<p>搜索结果：今天学习了 <mark>HTML 表单</mark> 的基本写法。</p>
```

`time` 表达时间信息，`datetime` 提供机器可读的值，正文提供给人阅读。`mark` 表示在当前语境中特别相关的内容，例如搜索结果的匹配词，不等于 `strong` 表达的重要性。

参考：[time](https://html.spec.whatwg.org/dev/text-level-semantics.html#the-time-element)、[mark](https://html.spec.whatwg.org/dev/text-level-semantics.html#the-mark-element)。

### details / summary：原生展开与收起

```html
<details>
  <summary>查看报名要求</summary>
  <p>需要先完成基础语法与表单练习。</p>
</details>
```

`summary` 是展开入口，应作为 `details` 的第一个子元素。浏览器提供展开和收起行为，不需要先编写脚本。需要默认展开时，在 `details` 上添加 `open`。

### dialog：表达对话框

```html
<dialog open aria-labelledby="notice-title">
  <h2 id="notice-title">学习提醒</h2>
  <p>今天还有一项表单练习未完成。</p>
  <form method="dialog">
    <button type="submit">知道了</button>
  </form>
</dialog>
```

这里的 `open` 让对话框直接显示，`method="dialog"` 让表单提交用于关闭它，不会向网络发送表单。这个例子是非模态对话框；通过按钮打开模态对话框需要调用 JavaScript API，完整代码见 [HTML 进阶](./html-advanced.md)。

参考：[原生交互元素](https://html.spec.whatwg.org/dev/interactive-elements.html)。

### progress / meter：进度与数值状态

```html
<label for="upload-progress">上传进度</label>
<progress id="upload-progress" value="40" max="100">40%</progress>

<label for="disk-usage">存储使用量</label>
<meter id="disk-usage" min="0" max="100" value="75">75%</meter>
```

`progress` 表达任务完成进度，`meter` 表达已知范围内的数值。上传进行到多少使用前者，磁盘已使用多少使用后者。省略 `progress` 的 `value` 可以表达尚不能确定比例的进度。

这些元素不会自动上传文件或查询磁盘；数值要由应用提供和更新。

### datalist：输入建议，不是强制选项

```html
<label for="learning-topic">学习主题</label>
<input id="learning-topic" name="topic" list="topic-options">
<datalist id="topic-options">
  <option value="HTML 基础"></option>
  <option value="HTML 表单"></option>
  <option value="元素语义化"></option>
</datalist>
```

输入框的 `list` 引用 `datalist` 的 `id`，浏览器可提供候选值，用户仍能输入其他内容。需要限制在明确选项中时，使用 `select` 等符合需求的控件。候选列表的交互体验会因浏览器而异。

参考：[progress、meter 与 datalist](https://html.spec.whatwg.org/dev/form-elements.html)。

### audio / video：原生媒体播放

```html
<audio controls preload="metadata">
  <source src="./lesson.mp3" type="audio/mpeg">
  你的浏览器不支持音频元素，可下载课程音频。
</audio>

<video controls preload="metadata" poster="./lesson-cover.png">
  <source src="./lesson.mp4" type="video/mp4">
  <track kind="captions" src="./lesson-zh.vtt"
         srclang="zh" label="中文字幕" default>
  你的浏览器不支持视频元素。
</video>
```

`controls` 提供播放控件，`source` 声明媒体地址与类型，`poster` 提供视频封面，`track` 提供字幕等定时文本。`preload="metadata"` 是预加载提示，不是强制下载规则。

不要把 `autoplay` 理解为必定播放；浏览器可能因声音、用户操作等条件阻止自动播放。媒体文件、编码以及字幕文件也需要实际可用。

参考：[媒体元素](https://html.spec.whatwg.org/dev/media.html)。

## HTML5 包含什么，今天应该怎样理解

### HTML5 是历史阶段，现代 HTML 持续演进

HTML5 是 HTML 标准演进中的一个重要阶段。今天开发通常依据持续更新的 **HTML Living Standard**，不需要为每项新能力寻找“HTML5.1 / HTML6”版本声明。

`<!DOCTYPE html>` 不会决定浏览器支持哪些新功能，也不保证某个 WebView 已实现某项 API。使用较新的能力时，应结合目标浏览器验证。

前面介绍的是现代 HTML 常用元素；并非每个元素都在最早的 HTML5 阶段出现，也不是所有常用元素都是 HTML5 新增的。

参考：[HTML5 与现行标准](https://html.spec.whatwg.org/dev/introduction.html#is-this-html5?)。

### 与 HTML5 相关的主要能力

| 类别 | 常见内容 | 基础阶段需要掌握什么 |
| --- | --- | --- |
| 内容语义 | `article`、`section`、`nav`、`header`、`footer` 等 | 根据内容含义选标签 |
| 原生媒体 | `audio`、`video`、`source`、`track` | 声明资源、控件与字幕 |
| 表单增强 | `email`、`date` 等类型与 `required`、`pattern` 等属性 | 使用输入类型和原生校验 |
| 图形绘制 | `canvas` 及其绘图 API | 区分画布元素与绘制代码 |
| 数据与文档属性 | `data-*` 等 | 认识自定义数据的写法 |
| 浏览器编程能力 | Web Storage、Web Workers、History API 等 | 知道它们需要 JavaScript，不是标签 |

“HTML5”也常被用于泛指同一时期发展的 Web 平台能力。上表是学习路线，不意味着这些能力全部属于同一份规范，或仅写 HTML 就能完成。

### 表单增强：可以先使用浏览器的校验

```html
<form action="/register" method="post">
  <p>
    <label for="registration-email">邮箱</label>
    <input id="registration-email" name="email" type="email" required>
  </p>
  <p>
    <label for="registration-code">六位数字验证码</label>
    <input id="registration-code" name="code" type="text"
           inputmode="numeric" pattern="[0-9]{6}" required>
  </p>
  <button type="submit">提交</button>
</form>
```

`type="email"` 检查基本的邮箱格式，`pattern` 声明输入格式约束。`inputmode="numeric"` 只是输入方式提示，不会阻止用户输入其他字符；这里由 `pattern` 检查六位数字。

原生校验帮助反馈输入问题，不会确认邮箱是否属于本人，也不会确认验证码是否正确。`/register` 必须由后端实现并独立校验。

参考：[输入类型与约束](https://html.spec.whatwg.org/dev/input.html)。

### canvas 是元素，绘制是 API

```html
<canvas id="learning-chart" width="400" height="200">
  学习记录：已完成三项练习。
</canvas>
```

这段声明创建了画布，但没有绘制任何图形。支持画布的浏览器不会把回退文本作为绘图内容。真正的绘制需要 JavaScript 调用相应的绘图 API，放到后续专题练习。

同样，Web Storage 用于脚本读写本地数据，Web Workers 用于运行工作线程脚本，History API 用于脚本操作历史记录。它们没有对应的“写一个标签就自动开启”用法。

参考：[canvas](https://html.spec.whatwg.org/dev/canvas.html)、[Web Storage](https://html.spec.whatwg.org/dev/webstorage.html)、[Web Workers](https://html.spec.whatwg.org/dev/workers.html)、[History API](https://html.spec.whatwg.org/dev/nav-history-apis.html)。

基础阶段先练习语义结构、媒体声明和表单写法，再把需要编程配合的能力拆成独立专题。

## 注释与特殊字符

### HTML 注释

```html
<!-- 这是一条注释，不会作为正文显示 -->
<p>浏览器会显示这段正文。</p>
```

注释仍会发送到浏览器，可以在源码或开发者工具中看到。不要把密码、内部凭据或其他敏感信息放在注释里。

### 显示标签本身需要字符引用

```html
<p>段落标签写作：&lt;p&gt;</p>
<p>HTML &amp; Web</p>
<p>属性中的引号：&quot;示例&quot;</p>
```

| 写法 | 表示的字符 |
| --- | --- |
| `&lt;` | 小于号 `<` |
| `&gt;` | 大于号 `>` |
| `&amp;` | 与号 `&` |
| `&quot;` | 双引号 `"` |

字符引用以 `&` 开始，通常用分号结束。这里解决的是 HTML 中的字符表达，不是对任意动态内容都有效的安全处理方法。

参考：[字符引用与注释](https://html.spec.whatwg.org/dev/syntax.html)。

## 综合示例：一份可直接打开的学习页面

下面将前面的基础元素组合起来，不依赖外部脚本和后端接口：

```html
<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="我的 HTML 基础学习记录">
    <title>我的 HTML 学习笔记</title>
  </head>
  <body>
    <header>
      <h1>我的 HTML 学习笔记</h1>
      <nav aria-label="页面导航">
        <a href="#plan">学习计划</a>
        <a href="#record">学习记录</a>
      </nav>
    </header>
    <main>
      <section id="plan">
        <h2>学习计划</h2>
        <ol>
          <li>认识标签与属性。</li>
          <li>编写一份完整文档。</li>
          <li>练习链接、列表、表格和表单。</li>
        </ol>
      </section>
      <section id="record">
        <h2>学习记录</h2>
        <article>
          <h3>第一天：标签与元素</h3>
          <p>今天理解了<strong>标签与元素的区别</strong>。</p>
          <p>写出来的标签示例是：&lt;p&gt;内容&lt;/p&gt;。</p>
          <details>
            <summary>查看复习要点</summary>
            <ul>
              <li>属性写在开始标签中。</li>
              <li>元素嵌套由内向外结束。</li>
              <li>空元素不写结束标签。</li>
            </ul>
          </details>
        </article>
      </section>
    </main>
    <footer>
      <p>继续阅读：<a href="https://html.spec.whatwg.org/">HTML 标准</a></p>
    </footer>
  </body>
</html>
```

打开后可以观察浏览器标签页的文档标题，点击导航跳转到对应章节，展开复习要点。修改正文和属性后刷新页面，对照源码与浏览器中的内容。

掌握这些基础写法后，再阅读 [HTML 进阶](./html-advanced.md)，理解解析、状态和原生交互背后的机制。



::: sandpack#static 清除浮动实验

@file /index.html

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>清除浮动实验</title>
  <link rel="stylesheet" href="./style.css">
</head>
<body>
  <h2>观察蓝色边框是否包住浮动元素</h2>

  <div class="container">
    <div class="item">浮动元素</div>
  </div>

  <p class="footer">我是后面的内容。</p>
</body>
</html>
```

@file /style.css [active]

```css
body {
  padding: 20px;
  font-family: sans-serif;
}

.container {
  border: 3px solid #2563eb;

  /* 取消下面这一行的注释，观察变化 */
  /* display: flow-root; */
}

.item {
  float: left;
  width: 120px;
  height: 100px;
  background: #dbeafe;
}

.footer {
  background: #fef3c7;

  /* 也可以单独尝试这一行 */
  /* clear: both; */
}
```

:::