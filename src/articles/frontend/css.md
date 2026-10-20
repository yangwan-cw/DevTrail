---
title: 前端-CSS基础
icon: code
---

# 前端-CSS基础


## CSS 是什么

**CSS（Cascading Style Sheets，层叠样式表）**是一门样式表语言，用来描述页面内容怎样呈现，例如文字颜色、字号、背景、尺寸和布局。

HTML 描述内容与结构，CSS 描述表现。即使没有编写 CSS，浏览器也会提供默认样式，所以标题、段落和链接仍然具有基本的显示效果。

```html
<h1>我的学习笔记</h1>
<p>今天开始学习 CSS。</p>
```

```text
h1 {
  color: #176b5b;
  font-size: 32px;
}

p {
  color: #333333;
  font-size: 18px;
}
```
这里的 HTML 负责提供标题和段落，CSS 分别选中它们并声明样式。


### CSS 出现前： HTML 的辛酸
在 CSS 未诞生前，HTML 需要承担样式与结构的工作。伴随着网站越来越重视视觉效果，开发者开始需要控制字体、颜色和排版。HTML 中也出现了 `<font>` 等表现性元素，把外观直接写进内容中。例如：
```text
  <!-- 早期的表现性写法，仅用于理解历史 -->
<p>
  <font color="red" size="4">这是一条提示信息</font>
</p>
```
这样的写法存在明显的维护问题：如果一百个页面都要使用相同的字体和颜色，就可能需要在许多地方重复设置。调整网站风格时，又要逐一修改。这非常折磨开发者。 当时也不只有 CSS 一种解决思路，Web 社区提出过多种样式表方案。CSS 是这些探索中逐渐形成标准的一种。


### 1994 年，提出 CSS，让样式成为独立的规则
1994 年，正在 CERN 工作的 Håkon Wium Lie 提出了 CSS，后来 Bert Bos 参与共同设计。其核心方向是：把样式从文档内容中分离出来，通过规则描述网页应该如何显示。
例如，同样的提示信息可以写成：
```text
<p class="notice">这是一条提示信息</p>

.notice {
color: red;
font-size: 18px;
}

```
HTML 表达“这是什么内容”，CSS 表达“这类内容如何显示”。多个页面还可以共用一个样式文件，统一修改外观。

CSS 的全称是 Cascading Style Sheets，层叠样式表。“层叠”也是它早期设计的重要特点：浏览器默认样式、网页作者样式和用户样式可以共同参与，系统通过规则决定最终采用的样式。它从一开始就需要协调多个来源的样式。

### 1996 年：CSS1 成为正式标准

1996 年 12 月 17 日，W3C 发布 CSS Level 1 推荐标准，通常简称 CSS1。它确立了字体、颜色、背景、间距、边框等基础样式能力，让开发者能够通过样式表统一管理网页外观。W3C

你现在入门时接触的这些属性，就属于这一时期建立的基础方向：
```text
.note {
    color: #333333;
    background-color: #f5f5f5;
    font-size: 18px;
    margin: 16px;
    padding: 12px;
    border: 1px solid #dddddd;
}
```

不过，标准发布和浏览器完整支持，是两件不同的事。早期浏览器对 CSS 的实现不完整，也存在行为差异，开发者经常需要针对浏览器调整页面。

### 1998 年：CSS2 扩展到更复杂的排版

1998 年 5 月 12 日，CSS2 成为 W3C 推荐标准。它在 CSS1 基础上扩展了定位、层叠顺序、媒体类型以及表格等方面的能力，让 CSS 能处理更复杂的页面呈现。 这一阶段，网页布局开始更多地依靠 CSS。后来常见的浮动布局、定位布局，都与这一时期的能力体系有关。 但它们各有用途。例如，float 很适合让文字环绕图片；开发者也曾大量用它拼接多列页面，因此需要额外处理清除浮动等问题。理解这段背景，就能理解旧教程为什么经常出现 float 和 clearfix。

### CSS2.1：修正规范，让浏览器行为更一致

CSS2 发布之后，规范与实际实现之间仍有差异。CSS2.1 对 CSS2 进行了修订，澄清规则，并调整一些缺少实现支持的内容。 2011 年 6 月 7 日，CSS2.1 正式成为 W3C 推荐标准。它的重要价值，是为浏览器提供更明确、更容易一致实现的基础。 这里容易产生一个误解：CSS2.1 到 2011 年才正式成为推荐标准，并不意味着开发者此前不能使用这些能力，也不意味着其他 CSS 功能必须等它完成才开始发展。

### CSS3 阶段：从一整份规范，转向多个模块

CSS 的范围不断扩大，选择器、字体、颜色、布局、动画等能力的复杂程度和成熟速度也各不相同。 因此，CSS 后续采用模块化方式演进：每个模块可以独立制定、测试和更新，不必等待所有能力一起完成。人们常说的“CSS3”，主要对应这种模块化发展阶段。 模块的 Level 是各自的级别。例如，Selectors Level 4 可以先于另一个模块的 Level 3 完成；全新模块也可能从 Level 1 开始。因此，不能仅凭数字大小判断某项能力的新旧。




## 一条 CSS 规则由什么组成

```css
.note {
  color: #333333;
  font-size: 18px;
}
```

| 部分 | 示例 | 含义 |
| --- | --- | --- |
| 选择器 | `.note` | 哪些元素应用这条规则 |
| 声明块 | `{ ... }` | 包含一个或多个声明 |
| 属性 | `color` | 要设置的样式项目 |
| 值 | `#333333` | 属性采用的具体值 |
| 一条声明 | `color: #333333;` | 属性和值用冒号分隔，以分号结束 |

CSS 使用英文冒号、分号和大括号。不要把属性写成 `color = red`，也不要在 `.css` 文件中再套一层 `<style>` 标签。

### 先认识三种常见选择器

```html
<h1 id="page-title">学习笔记</h1>
<p class="note">第一条笔记</p>
<p class="note">第二条笔记</p>
```

```css
/* 元素选择器：所有p元素 */
p {
  color: #333333;
}

/* 类选择器：class包含note的元素 */
.note {
  font-size: 18px;
}

/* ID选择器：id为page-title的元素 */
#page-title {
  color: #176b5b;
}
```

`.` 用于类选择器，`#` 用于 ID 选择器。HTML 中 `class="note"` 不写点，CSS 中 `.note` 则要写点。同一文档中的 ID 不应重复。

选择器是后续专题，这里先能读懂基础案例。

## 三种 CSS 编写方式

### 内联样式：写在元素的 style 属性中

```html
<p style="color: #176b5b; font-size: 20px;">今天开始学习 CSS。</p>
```

这里直接写声明，不写选择器，也不写大括号。它作用于当前元素，但不适合在大量页面里重复维护。

### 内部样式：写在 head 的 style 元素中

```html
<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8">
    <title>内部样式示例</title>
    <style>
      .note {
        color: #176b5b;
        font-size: 20px;
      }
    </style>
  </head>
  <body>
    <p class="note">第一条笔记</p>
    <p class="note">第二条笔记</p>
  </body>
</html>
```

内部样式适合单页练习。同一规则可以作用于当前页面的多个匹配元素。

### 外部样式：通过 link 引入 css 文件

目录结构：

```text
demo/
├── index.html
└── css/
    └── style.css
```

`index.html` 中：

```html
<head>
  <meta charset="utf-8">
  <title>外部样式示例</title>
  <link rel="stylesheet" href="./css/style.css">
</head>
```

`css/style.css` 中只写 CSS：

```css
.note {
  color: #176b5b;
  font-size: 20px;
}
```

页面正文仍需有匹配元素，例如 `<p class="note">学习 CSS</p>`。外部样式便于多页复用与独立维护。

### link 的属性怎样理解

`href` 指定资源地址，`rel="stylesheet"` 声明资源与当前文档的关系。`link` 还可以声明站点图标：

```html
<link rel="stylesheet" href="./css/style.css">
<link rel="icon" href="./favicon.ico">
```

两条声明承担不同用途。现代 HTML 中引入普通 CSS 不需要额外写 `type="text/css"`。

外部 CSS 中的相对资源地址通常以该样式表的地址为基准，而不是以 HTML 文件目录为基准。例如样式表位于 `/css/style.css` 时，`url("../images/photo.png")` 指向 `/images/photo.png`。

## CSS 注释与书写建议

```css
/* 笔记正文 */
.note {
  color: #333333;
  font-size: 18px;
}
```

CSS 注释使用 `/* ... */`，不是 HTML 的 `<!-- ... -->`，也不是 JavaScript 的 `//`。注释不能直接嵌套。

建议每条声明单独占一行，最后一条也保留分号。注释解释用途或原因，不必重复属性名称本身。


## 五个常见属性

这一块先掌握五个常见属性：`font-size`、`color`、`background-color`、`width`、`height`。它们分别处理字号、前景色、背景色和区域尺寸。

### font-size：字体大小

```css
.title {
  font-size: 24px;
}
```

`px` 是 CSS 像素单位。它不等于所有设备上固定的一颗物理屏幕像素。非零长度通常需要单位，`font-size: 24` 不是这里的有效写法。

这里先使用 `px` 练习。`rem`、`em`、百分比等单位在后续学习中继续展开。

### color：前景色

```css
.title {
  color: #176b5b;
}
```

日常写文字时，它主要控制文字颜色，不会因此修改背景颜色。颜色值可以是关键字、十六进制或颜色函数。

### background-color：背景颜色

```css
.note {
  color: #1f2937;
  background-color: #e8f4ef;
}
```

这两条分别声明文字和背景，选择颜色时还要保证内容容易阅读。背景默认透明，并不等于每个元素都默认有白色背景。

### width / height：宽度与高度

```html
<div class="box">观察这个区域的大小。</div>
```

```css
.box {
  width: 300px;
  height: 120px;
  background-color: #e8f4ef;
}
```

默认盒模型下，这里的宽高通常描述内容区域，不必然等于元素最终占据的全部空间；内边距和边框也可能增加尺寸。普通非替换行内元素，例如默认状态的 `span`，不能直接按这种方式设置宽高。

固定高度不会保证文字始终装得下。正文区域通常先让内容决定高度，再按需求考虑限制。

## 颜色与进制：从关键字到十六进制

### 颜色关键字

```css
.title {
  color: darkgreen;
}
```

关键字方便练习，实际项目也可以使用明确的颜色数值。

### RGB 与透明度

```css
.box {
  color: rgb(100, 100, 100);
  background-color: rgba(0, 0, 0, 0.1);
}
```

RGB 表示红、绿、蓝三个通道。这里使用的整数写法中，每个通道范围为 0～255；alpha 为 0 表示完全透明，为 1 表示不透明。

透明颜色控制当前颜色的透明度，不等于把整个元素及其子内容统一变透明。

### 十六进制颜色

十六进制使用 `0～9` 和 `A～F`，每两位可以表达 0～255。常见六位颜色格式为 `#RRGGBB`：

```css
.box {
  color: #646464;            /* 等价于rgb(100, 100, 100) */
  background-color: #ffffff; /* 白色 */
}
```

因为十六进制 `64` 等于十进制的 `6 × 16 + 4 = 100`，所以三个通道都是 100 时得到 `#646464`。

三位简写是逐位重复，不是任意删掉三位：

```css
.example {
  color: #123; /* 等价于#112233 */
}
```

`#000` 等价于 `#000000`，`#fff` 等价于 `#ffffff`，但 `#123456` 不能简写成 `#123`。

先掌握关键字、RGB 和十六进制，重点是能解释每个数值怎样影响颜色，而不是只记住一串颜色代码。

## 综合练习：星球介绍

用标题、图片、段落和突出显示的词语组织星球介绍，再用宽度、字号、前景色和背景色调整呈现。先完成下面的例子，再逐项修改属性，观察结构不变时页面怎样变化：

```html
<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>星球介绍练习</title>
    <style>
      .planet {
        width: 500px;
        max-width: 100%;
        background-color: #e8f4ef;
      }
      .planet-image {
        width: 100%;
        height: auto;
      }
      .planet-title {
        color: #176b5b;
        font-size: 24px;
      }
      .planet-text {
        color: #333333;
        font-size: 18px;
      }
      .planet-name {
        color: #b42318;
      }
    </style>
  </head>
  <body>
    <h1>星球介绍</h1>
    <article class="planet">
      <h2 class="planet-title">木星</h2>
      <img class="planet-image" src="./images/jupiter.jpg" alt="木星的外观">
      <p class="planet-text">
        <span class="planet-name">木星</span>的介绍内容写在这里。
        修改字号、颜色和区域宽度，观察页面变化。
      </p>
    </article>
    <article class="planet">
      <h2 class="planet-title">地球</h2>
      <img class="planet-image" src="./images/earth.jpg" alt="地球的外观">
      <p class="planet-text">
        <span class="planet-name">地球</span>的介绍内容写在这里。
        两段内容使用同一组类名，因此可以复用样式。
      </p>
    </article>
  </body>
</html>
```

图片文件需要自己放在对应目录。这里额外加了 `max-width: 100%`，避免固定宽度在窄屏超出可用区域；图片使用自动高度保留比例。

先完成纵向内容，再将重复规则提取到外部样式表，体会同一份样式怎样服务多个内容区域。

## Chrome 开发者工具：知道样式为什么生效

右键页面元素并选择“检查”，在 Elements 面板查看实际 DOM；选择元素后，用 Styles 查看匹配规则，用 Computed 查看最终计算结果。

建议用前面的 `.box` 练习：

1. 选中元素，确认它是否真的有 `class="box"`。
2. 在 Styles 中找到规则，临时改变颜色或宽度。
3. 取消一条声明前的勾选，观察浏览器如何重新计算结果。
4. 检查被划掉的声明，找到覆盖来源。
5. 在 Computed 中确认最终值，而不是只看某一份源码。

在工具里修改通常是当前页面的临时变化，刷新后不等于源文件被永久修改。调试完成后将确认的结果写回项目。

外部样式没有加载时，再到 Network 检查 `.css` 请求状态、资源路径和响应内容。不能仅凭页面“没变化”就认定选择器写错。

## 浏览器怎样把 HTML 和 CSS 变成画面

浏览器需要把 HTML 转成 DOM，再把 CSS 规则匹配到相应节点，才能确定内容怎样呈现。

工程上可以按下面的主线理解：

1. 读取 HTML 并建立 DOM，发现相关资源。
2. 加载和解析 CSS，计算匹配规则与元素样式。
3. 计算需要呈现的元素的位置与尺寸。
4. 生成绘制信息，经过光栅化、合成等步骤呈现画面。

这是简化的学习模型，资源加载与处理会交错进行，不是严格等待上一项全部完成才做下一项。复杂线程和进程分工见 [浏览器知识](./browser.md)。

改变文字颜色与改变宽度，可能影响不同的呈现阶段。初学阶段先能用工具观察变化，不要把所有变化都称为“重新加载页面”。


