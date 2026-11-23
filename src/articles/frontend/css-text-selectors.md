---
title: CSS文字、字体与选择器
icon: code
---

# CSS文字、字体与选择器

文字排版决定内容是否容易阅读，选择器决定规则作用于谁。先把字号、行高和对齐的职责分清，再用选择器精确表达元素之间的关系。

## 文本属性：从内容到行内呈现

```html
<article class="note">
  <h1>CSS Study Notes</h1>
  <p>今天学习文字装饰、缩进和对齐。</p>
  <a href="/notes">全部笔记</a>
</article>
```

```css
.note h1 { text-transform: uppercase; }
.note p { text-indent: 2em; }
.note a { text-decoration: underline; }
```

| 属性 | 作用 | 常见值 |
| --- | --- | --- |
| `text-decoration` | 文字装饰线 | `underline`、`line-through`、`none` |
| `text-transform` | 按语言规则转换大小写 | `uppercase`、`lowercase`、`capitalize` |
| `text-indent` | 首行缩进 | `2em`、长度、百分比 |
| `letter-spacing` | 字符间距 | `normal`、长度 |
| `word-spacing` | 单词间距 | `normal`、长度 |

大小写转换是显示处理，不意味着源文本被修改。`2em` 缩进随当前元素字号变化，不能把它理解成固定两个空格。中文全文通常不需要通过增大字符间距来制造缩进。

## text-align 对齐的对象是什么

```html
<div class="container">
  <span>这段文字会居中。</span>
  <div class="block">这个块并不会因此在父容器中居中。</div>
</div>
```

```css
.container { text-align: center; }
.block { width: 220px; background-color: #e8f4ef; }
```

text-align: center 不是让子元素的盒子居中，而是让容器里面的文字、图片等行内级内容水平居中。

`justify` 尝试两端对齐，最后一行通常不会按同样方式拉伸。不要为了对齐机械填充空格。

### 实验：对齐文字与对齐盒子

::: sandpack#static 观察 text-align 的作用范围

@file /index.html [active]

```html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>文本对齐实验</title>
<link rel="stylesheet" href="/style.css">
<div class="controls">父级对齐：<select id="align">
<option>center</option>
<option>left</option>
<option>right</option>
<option>justify</option>
</select>　块元素宽度：<input id="width" type="range" min="120" max="360" value="220">
<output id="value">220px</output>
</div>
<div class="panel">
<span class="inline">行内文字与行内内容</span>
<div class="block">我是一个固定宽度的块元素。父级的 text-align 可以对齐我的文字，但不会移动我的盒子。</div>
</div>
<script src="/script.js">
</script>
</html>
```

@file /style.css

```css
body {
  font:16px/1.6 system-ui,sans-serif;
  padding:20px;
  color:#26332f
}
.panel {
  width:100%;
  max-width:520px;
  border:1px solid #9bb8aa;
  padding:16px;
  text-align:center;
  background:#f2f7f4
}
.inline {
  padding:4px;
  background:#d8eee3
}
.block {
  width:220px;
  margin-top:12px;
  padding:8px;
  background:#f6e9c9;
  text-align:left
}
.controls {
  margin-bottom:12px
}
```

@file /script.js

```js
const panel=document.querySelector('.panel'),
  block=document.querySelector('.block'),
  select=document.querySelector('#align'),
  range=document.querySelector('#width'),
  value=document.querySelector('#value');
select.onchange=()=>panel.style.textAlign=select.value;
range.oninput=()=>{block.style.width=range.value+'px';
value.value=range.value+'px'}
```

:::

::: info
可以看到，在调整 text-align 属性值是，块级元素是不会收到 text-align 元素影响的。
:::
## 字体属性和字体回退

```css
.note {
  font-family: "PingFang SC", "Microsoft YaHei", sans-serif;
  font-size: 18px;
  font-weight: 400;
  font-style: normal;
  line-height: 1.6;
}
.note h1 { font-weight: 700; }
```

`font-family` 是候选列表，不保证第一种字体在每台设备上存在。名称包含空格时使用引号，最后提供通用字体族。

`font-weight` 表示字重，`font-style` 表示正体、斜体等。实际效果还取决于字体是否有相应字形；不要把数值加大误当作必定有无限多档字重。

`font-variant: small-caps` 可以呈现小型大写字母效果，实际显示还取决于字体与文字内容。

### 实验：字体候选列表与字重

::: sandpack#static 调整字体声明并观察回退

@file /index.html [active]

```html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>字体回退实验</title>
<link rel="stylesheet" href="/style.css">
<div class="controls">
<label>字体栈 <select id="family">
<option value='system-ui, sans-serif'>system-ui, sans-serif</option>
<option value='"PingFang SC", "Microsoft YaHei", sans-serif'>PingFang SC, Microsoft YaHei, sans-serif</option>
<option value='serif'>serif</option>
<option value='monospace'>monospace</option>
</select>
</label>
<label>字重 <input id="weight" type="range" min="100" max="900" step="100" value="400">
<output id="weightOut">400</output>
</label>
<label>
<input id="italic" type="checkbox">斜体</label>
</div>
<div class="sample" id="sample">文字排版 Typography 123<br>同一字体栈也可能为中英文选择不同字体。</div>
<p class="hint" id="result">
</p>
<script src="/script.js">
</script>
</html>
```

@file /style.css

```css
body {
  font:16px/1.6 system-ui,sans-serif;
  padding:20px;
  color:#26332f
}
.sample {
  max-width:560px;
  margin-top:14px;
  padding:20px;
  border:1px solid #b7c8bf;
  background:#f5f8f6;
  font-size:28px
}
.controls {
  display:grid;
  gap:10px;
  max-width:560px
}
.hint {
  font-size:14px;
  color:#52635b
}
```

@file /script.js

```js
const family=document.querySelector('#family'),
  weight=document.querySelector('#weight'),
  weightOut=document.querySelector('#weightOut'),
  italic=document.querySelector('#italic'),
  sample=document.querySelector('#sample'),
  result=document.querySelector('#result');
function update() {
sample.style.fontFamily=family.value;
sample.style.fontWeight=weight.value;
sample.style.fontStyle=italic.checked?'italic':'normal';
weightOut.value=weight.value;
result.textContent='浏览器报告的计算字体栈：'+getComputedStyle(sample).fontFamily+'。实际采用的字形还取决于设备上安装的字体。'}family.onchange=update;
weight.oninput=update;
italic.onchange=update;
update();
```

:::

## line-height：先看文字怎么变，再理解行高

先看同样的两行字。字号都是 `20px`，只把 `line-height` 从 `24px` 改成 `40px`：

![同样大小的两行文字，行高从24px变成40px后，两行之间变得更疏](/images/frontend/css-line-height-spacing.svg)

**字没有变大，两行之间变疏了。** `font-size` 控制字号；`line-height` 控制一行排版占用的高度。图中的浅蓝色条表示每一行占用的空间，浏览器把这些空间一行接一行地排下去。

### 现象一：行高变大，为什么字没有变大？

```css
p {
  font-size: 20px;
  line-height: 40px;
}
```

可以先把它想成：**每行分到 40px 高的空间，在里面放 20px 字号的文字。** 增加行高，相当于多给这一行一些上下空间，不会把字拉长。

这里的“20px 字号”不代表每个字画出来都恰好高 20px。例如，`x` 看起来比 `A` 矮，`g` 还会向下伸出一截，但它们可以用同一个字号。

如果这一段只有两行普通文字，字体、字号和行高一致，也没有图片或大字撑高，那么 `40px` 行高的两行通常占 `80px`。这个例子不包含段落的内边距、边框和外边距。

`line-height` 也可以写成倍数：

```css
p {
  font-size: 20px;
  line-height: 1.5; /* 当前字号的 1.5 倍：20 × 1.5 = 30px */
}
```

### 现象二：同一行有大字、小字，它们靠哪里对齐？

观察英文 `Agpx`：`A` 和 `x` 看起来站在同一条线上，而 `g` 和 `p` 的尾巴伸到线的下面。**这条用来对齐文字的参考线，就叫 baseline（基线）。**

![大小文字沿同一条基线对齐，g和p的尾巴伸到基线下方](/images/frontend/css-baseline-simple.svg)

所以，基线不是文字最下面的边，也不是这一行空间的底边。默认情况下，同一行的普通大小文字会沿基线对齐，看起来像“站在同一条线上”，而不是顶部对齐。

这也解释了一个现象：**一行里放入行高更大的文字，这一行可能会被撑高。**

```html
<p>普通文字 <span>大字</span> 普通文字</p>
```

```css
p { font-size: 20px; line-height: 30px; }
span { font-size: 40px; line-height: 1.5; } /* 大字需要 60px 的行高 */
```

父元素写的 `30px` 不是一条“禁止超过”的限制。浏览器还要看这一行里的其他内容需要多少空间。这一整行最后占用的矩形区域，叫作**行盒（line box）**。

### 现象三：为什么标题字号变大后，两行挤到一起了？

假设正文是 `20px`，标题是 `30px`，标题没有单独设置行高：

```html
<article>
  <p>这是一段正文。</p>
  <h2>这是一个会换行的标题<br>这是标题的第二行</h2>
</article>
```

先给父元素设置固定行高：

```css
article { font-size: 20px; line-height: 30px; }
h2 { font-size: 30px; }
```

正文用 `20px` 字号配 `30px` 行高，看起来比较舒展。但标题继承到的也是 **30px 行高**，字号却变成了 `30px`，两行标题就显得更挤。继续增大标题字号，还可能出现文字重叠。

把父元素改成无单位的 `1.5`：

```css
article { font-size: 20px; line-height: 1.5; }
h2 { font-size: 30px; }
```

这时，正文按 `20 × 1.5 = 30px` 排版，标题按 `30 × 1.5 = 45px` 排版。

**无单位行高传给子元素的是“倍数”。每个元素再拿自己的字号乘这个倍数，所以字号变大，行高也会跟着变大。**

![父级设置1.5时，子级继承倍数；设置150%时，子级继承父级已经算好的长度](/images/frontend/css-line-height-inheritance.svg)

容易混淆的是 `150%`：它虽然在父元素上也得到 `30px`，但子元素继承的是父元素已经算好的 `30px`，而不是重新算一次 `150%`。

| 父元素字号为 20px，子元素字号为 30px | 正文行高 | 子元素继承后得到的行高 |
| --- | --- | --- |
| 父级写 `1.5` | 30px | **45px**，按自己的字号乘 1.5 |
| 父级写 `30px` | 30px | **30px**，沿用这个长度 |
| 父级写 `150%` 或 `1.5em` | 30px | **30px**，沿用父级算出的长度 |

上表的前提是子元素没有重新设置行高。如果直接在子元素上写 `line-height: 150%`，它会按自己的字号计算，得到 `45px`。

### 动手看：只改行高，文字会发生什么？

拖动下面的滑块。先看字有没有变大，再看两行之间的距离，以及蓝色背景的总高度。

::: sandpack#static 字号不变，只调整行高

@file /index.html [active]

```html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>只改变行高</title>
<link rel="stylesheet" href="/style.css">
<label>行高 <input id="height" type="range" min="16" max="56" value="30"> <output id="value">30px</output></label>
<p class="sample" id="sample">字号一直是 20px：Agpx<br>观察两行之间的距离：Agpx</p>
<p id="result"></p>
<script src="/script.js"></script>
</html>
```

@file /style.css

```css
body { padding: 20px; font: 16px/1.5 system-ui, sans-serif; color: #26332f; }
.sample {
  margin: 20px 0;
  padding: 0;
  border: 0;
  font-size: 20px;
  line-height: 30px;
  background: #dcecfb;
}
```

@file /script.js

```js
const slider = document.querySelector('#height');
const sample = document.querySelector('#sample');
const value = document.querySelector('#value');
const result = document.querySelector('#result');
function update() {
  sample.style.lineHeight = slider.value + 'px';
  value.textContent = slider.value + 'px';
  result.textContent = '字号：20px；每行行高：' + slider.value
    + 'px；两行蓝色区域总高：' + sample.getBoundingClientRect().height + 'px。';
}
slider.addEventListener('input', update);
update();
```

:::

把滑块调到 `16px`，还能看到：**行高小了，字也不会跟着缩小。** 字可能伸出每行分到的空间，和相邻行挤在一起。

### 现象四：图片底下为什么多了一条空隙？

图片默认也可以像文字一样放在一行中。它的底部通常对齐文字基线，而基线下面还要留出放 `g`、`p` 尾巴等内容的空间，因此图片下方可能留下一条空隙。

如果图片本来就应该独占一块区域，可以这样写：

```css
.photo { display: block; }
```

图片不再作为这一行文字的一部分排版，原来的基线空隙也就消失了。如果还要让图片与文字同行，可以按需要调整 `vertical-align`，例如 `vertical-align: bottom`。

### 现象五：为什么 height 和 line-height 都写 48px，单行字就居中了？

```css
.button {
  height: 48px;
  line-height: 48px;
}
```

`height` 给盒子 48px 高度，`line-height` 让这一行也占 48px。普通单行文字上下获得一些空白，所以看起来接近垂直居中。但换一款字体，视觉上仍可能偏上或偏下。

**只写 `height: 48px` 不会自动让文字居中。** 而如果文字换成两行，每行还是占 48px，就可能超出这个盒子。

对于可能换行的按钮、提示框，可以让 Flex 布局负责居中，让行高负责文字内部的疏密：

```css
.message {
  min-height: 48px;
  display: flex;
  align-items: center;
  padding: 8px 12px;
  box-sizing: border-box;
  line-height: 1.5;
}
```

日常写正文，可以先用 `line-height: 1.5` 或 `1.6`，再根据实际字体和阅读效果调整。默认的 `normal` 由浏览器结合字体决定，不是一个固定的倍数。

<details>
<summary>进阶：浏览器怎样分配基线上下的空间？</summary>

读懂上面的现象之后，再看这里的计算。下面讨论普通横向文字排版。

### 从声明到布局：浏览器分几步计算

```css
.article-text {
  font-size: 20px;
  line-height: 1.6;
}
```

1. **求出行高的使用值。** 此处为 `20px × 1.6 = 32px`。`32px` 是参与排版的行高，不表示文字本身被拉高到 32px。
2. **读取字体度量并分配行距。** 假设字体在当前字号下，上升度量 `A = 14px`，下降度量 `D = 6px`，则度量总高为 `20px`。剩余的 `32 − 20 = 12px` 分成上下两份，每份 `6px`，称为半行距（half-leading）。
3. **把同行内容按基线等规则对齐。** 默认 `vertical-align: baseline` 会让普通行内文字的基线对齐。不同字号文字可以共用基线，但顶部和底部通常不齐。
4. **取对齐后所需的上下边界，组成行盒。** 一行还带有来自父块字体和行高的零宽“支撑”（strut），用来提供该行的基础上下范围。然后浏览器把这一行所有参与排版的行内盒纳入计算。

对于第 2 步中的普通文字模型，可以写成：

- H = line-height 的使用值
- L = H − (A + D)
- 基线上方占用 = A + L / 2
- 基线下方占用 = D + L / 2
- 示例：H = 32，A = 14，D = 6
- L = 12；基线上方 = 20；基线下方 = 12；总和 = 32

**不要把 `L = line-height − font-size` 当成所有字体通用的精确公式。** 上例只是恰好假设 `A + D = font-size`；真实字体的度量总高不一定等于字号。半行距上下相等，也不保证肉眼看到的字形上下留白相等。

如果 `H` 比字体度量总高还小，`L` 可以为负数。字形仍按原来的字号绘制，可能超出排版范围，甚至与前后行的文字重叠；`line-height` 不负责裁切字形。

### 为什么父元素写了 32px，一行仍可能超过 32px？

```html
<p class="mixed">普通文字 <span>更大的字</span> 继续正文</p>
```

```css
.mixed { font-size: 20px; line-height: 32px; }
.mixed span { font-size: 40px; line-height: 1.5; } /* 自身行高 60px */
```

父级 `32px` 为行盒提供基础尺寸，但同行的 `<span>` 需要容纳更大的上下范围，整行会随之增高。行内图片、`inline-block`、上标和下标也可能改变行盒高度。

在**所有内容都按同一基线对齐**的简化模型中，可以把行盒高度理解为：

<figure class="devtrail-structure-diagram" aria-label="结构示意"><pre v-pre>行盒高度 = 同行内容在基线上方所需范围的最大值&#10;         + 同行内容在基线下方所需范围的最大值</pre></figure>

所以它甚至不一定等于同行最大的那个 `line-height`：最高的上边界和最低的下边界可能来自两个不同的盒子。使用 `vertical-align: top`、`bottom` 等对齐方式时，还要结合相应的对齐约束计算。

只有在字体、字号、行高一致，且没有额外内容撑高等简单条件下，多行正文才通常表现为“相邻基线间距等于设置的行高”。段落总高度还可能受内边距、边框等影响，不能对任意元素直接套用“行数 × 行高”。


</details>

### 实验：字号变化时行高如何跟随

先把字号调大，比较绿色和黄色两块里的文字：绿色区域的行高跟着字号变，黄色区域的行高固定为 `30px`，会越来越挤。再勾选“父级使用 150% 行高”，看看绿色区域是否也变挤了。

下方数字显示 CSS 算出的行高，方便核对 `字号 × 倍数`，不是测量文字轮廓的高度。

::: sandpack#static 比较字体设置与继承行高

@file /index.html [active]

```html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>字体与行高实验</title>
<link rel="stylesheet" href="/style.css">
<label>子级字号 <input id="size" type="range" min="18" max="40" value="30">
<output id="sizeOut">30px</output>
</label>　<label>
<input id="percent" type="checkbox">父级使用 150% 行高</label>
<div class="card parent" id="parent">父元素 20px / 1.5<div class="child" id="child">子元素通过父级继承行高<br>第二行文字展示行盒间距</div>
<div class="child fixed" id="fixed">这里把行高固定为 30px<br>字号变化时观察行距</div>
</div>
<p id="result">
</p>
<script src="/script.js">
</script>
</html>
```

@file /style.css

```css
body {
  font:16px/1.6 system-ui,sans-serif;
  padding:20px;
  color:#26332f
}
.card {
  max-width:520px;
  padding:16px;
  border:1px solid #b7c8bf;
  background:#f5f8f6
}
.parent {
  font-size:20px;
  line-height:1.5
}
.child {
  font-size:30px;
  margin:8px 0;
  padding:8px;
  background:#e1f0e8
}
.fixed {
  line-height:30px;
  background:#f8edcf
}
```

@file /script.js

```js
const size=document.querySelector('#size'),
  parent=document.querySelector('#parent'),
  child=document.querySelector('#child'),
  fixed=document.querySelector('#fixed'),
  out=document.querySelector('#sizeOut'),
  percent=document.querySelector('#percent'),
  result=document.querySelector('#result');
function update() {
child.style.fontSize=size.value+'px';
fixed.style.fontSize=size.value+'px';
parent.style.lineHeight=percent.checked?'150%':'1.5';
parent.firstChild.textContent='父元素 20px / '+(percent.checked?'150%':'1.5');
out.value=size.value+'px';
result.textContent='子级计算行高：'+getComputedStyle(child).lineHeight+'；固定行高：'+getComputedStyle(fixed).lineHeight}size.oninput=update;
percent.onchange=update;
update();
```

:::

### 本节参考资料

- [W3C CSS 2：行高计算、半行距与基线对齐](https://www.w3.org/TR/CSS2/visudet.html#line-height)
- [W3C CSS Inline Layout：行内布局与字体度量](https://www.w3.org/TR/css-inline-3/)
- [MDN：line-height 的取值与继承示例](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/line-height)

## font 缩写的顺序

```css
.note {
  font: italic 600 18px/1.6 "PingFang SC", sans-serif;
}
```

字号与字体族是常见缩写中的必要部分，`/1.6` 指定行高。缩写会重置所包含但未写出的子属性，不能把它理解成只改变自己写出的那几个字段。

## CSS 选择器速查表

选择器用来指定哪些 HTML 元素需要应用样式。下表按类别汇总常用选择器，便于查找语法、示例和匹配规则。

| 类别 | 选择器 | 示例 | 描述 |
| --- | --- | --- | --- |
| 基础选择器 | 通配选择器 `*` | `* { margin: 0; }` | 选中所有元素 |
| 基础选择器 | 元素选择器 | `p { color: red; }` | 选中所有 `<p>` 元素 |
| 基础选择器 | 类选择器 `.类名` | `.title { font-size: 24px; }` | 选中 `class` 的空格分隔列表中包含 `title` 的元素 |
| 基础选择器 | ID 选择器 `#id` | `#header { height: 60px; }` | 选中 `id="header"` 的元素 |
| 组合方式 | 分组选择器 `,` | `h1, h2, p { color: blue; }` | 同时选中多组元素，应用相同样式 |
| 组合方式 | 交集选择器 | `p.note { color: gray; }` | 选中同时满足条件的元素，例如类名包含 `note` 的 `<p>` |
| 关系选择器 | 后代选择器（空格） | `.box p` | 选中 `.box` 内所有层级的 `<p>` 后代元素 |
| 关系选择器 | 子元素选择器 `>` | `.box > p` | 只选中 `.box` 的直接子元素 `<p>` |
| 关系选择器 | 相邻兄弟选择器 `+` | `h2 + p` | 选中紧跟在 `<h2>` 后面的同级 `<p>` |
| 关系选择器 | 后续兄弟选择器 `~` | `h2 ~ p` | 选中 `<h2>` 后面所有同级 `<p>` |
| 属性选择器 | `[属性]` | `[disabled]` | 选中具有指定属性的元素 |
| 属性选择器 | `[属性="值"]` | `[type="text"]` | 选中属性值完全匹配的元素 |
| 属性选择器 | `[属性~="值"]` | `[class~="active"]` | 选中属性值的空格分隔词列表中包含指定词的元素 |
| 属性选择器 | `[属性\|="值"]` | `[lang\|="zh"]` | 选中属性值等于 `zh` 或以 `zh-` 开头的元素 |
| 属性选择器 | `[属性^="值"]` | `[href^="https"]` | 选中属性值以指定内容开头的元素 |
| 属性选择器 | `[属性$="值"]` | `[href$=".pdf"]` | 选中属性值以指定内容结尾的元素 |
| 属性选择器 | `[属性*="值"]` | `[href*="example"]` | 选中属性值包含指定字符串的元素 |
| 交互伪类 | `:hover` | `button:hover` | 选中鼠标悬停时的元素 |
| 交互伪类 | `:active` | `button:active` | 选中正在被激活的元素，例如鼠标按下按钮时 |
| 焦点伪类 | `:focus` | `input:focus` | 选中获得焦点的元素 |
| 焦点伪类 | `:focus-visible` | `button:focus-visible` | 在浏览器判断应显示焦点提示时匹配，常用于键盘操作 |
| 焦点伪类 | `:focus-within` | `form:focus-within` | 元素自身或其后代获得焦点时匹配 |
| 链接伪类 | `:link` | `a:link` | 选中尚未访问过的链接 |
| 链接伪类 | `:visited` | `a:visited` | 选中已访问过的链接，可设置的样式受隐私限制 |
| 目标伪类 | `:target` | `section:target` | 选中 URL 片段标识符指向的元素，例如 `#intro` |
| 结构伪类 | `:root` | `:root` | 选中文档根元素，在 HTML 中通常是 `<html>` |
| 结构伪类 | `:empty` | `div:empty` | 选中没有子元素和文本内容的元素（空白文本也会影响匹配） |
| 结构伪类 | `:first-child` | `li:first-child` | 选中在兄弟元素中排第一的 `<li>` |
| 结构伪类 | `:last-child` | `li:last-child` | 选中在兄弟元素中排最后的 `<li>` |
| 结构伪类 | `:only-child` | `p:only-child` | 选中父元素中唯一的子元素，且该元素为 `<p>` |
| 结构伪类 | `:nth-child(n)` | `li:nth-child(2)` | 按所有兄弟元素的顺序，选中排第 2 的 `<li>` |
| 结构伪类 | `:nth-last-child(n)` | `li:nth-last-child(2)` | 按所有兄弟元素的顺序，选中倒数第 2 的 `<li>` |
| 结构伪类 | `:first-of-type` | `p:first-of-type` | 选中同一父元素下的第一个 `<p>` |
| 结构伪类 | `:last-of-type` | `p:last-of-type` | 选中同一父元素下的最后一个 `<p>` |
| 结构伪类 | `:only-of-type` | `p:only-of-type` | 选中同一父元素下唯一的 `<p>`，允许存在其他类型的兄弟元素 |
| 结构伪类 | `:nth-of-type(n)` | `p:nth-of-type(2)` | 选中同一父元素下的第 2 个 `<p>` |
| 结构伪类 | `:nth-last-of-type(n)` | `p:nth-last-of-type(2)` | 选中同一父元素下倒数第 2 个 `<p>` |
| 表单伪类 | `:enabled` | `input:enabled` | 选中可用的表单控件 |
| 表单伪类 | `:disabled` | `input:disabled` | 选中禁用的表单控件 |
| 表单伪类 | `:checked` | `input:checked` | 选中已勾选的单选框、复选框等 |
| 表单伪类 | `:required` | `input:required` | 选中必填的表单控件 |
| 表单伪类 | `:optional` | `input:optional` | 选中非必填的表单控件 |
| 表单伪类 | `:valid` | `input:valid` | 选中通过 HTML 约束验证的控件 |
| 表单伪类 | `:invalid` | `input:invalid` | 选中未通过 HTML 约束验证的控件 |
| 表单伪类 | `:placeholder-shown` | `input:placeholder-shown` | 选中正在显示占位提示文字的输入框 |
| 逻辑伪类 | `:not()` | `p:not(.note)` | 选中不符合括号内条件的元素 |
| 逻辑伪类 | `:is()` | `:is(h1, h2, h3)` | 选中符合括号内任意选择器的元素 |
| 逻辑伪类 | `:where()` | `:where(h1, h2, h3)` | 匹配方式类似 `:is()`，但自身及参数不增加优先级 |
| 关系伪类 | `:has()` | `.card:has(img)` | 选中包含 `<img>` 后代的 `.card` 元素 |
| 伪元素 | `::before` | `.title::before` | 在元素内容前生成伪元素，通常配合 `content` 使用 |
| 伪元素 | `::after` | `.title::after` | 在元素内容后生成伪元素，通常配合 `content` 使用 |
| 伪元素 | `::first-letter` | `p::first-letter` | 设置首字母或首字符的样式 |
| 伪元素 | `::first-line` | `p::first-line` | 设置第一行文字的样式，范围随排版变化 |
| 伪元素 | `::selection` | `p::selection` | 设置用户选中文字时的样式 |
| 伪元素 | `::placeholder` | `input::placeholder` | 设置输入框占位提示文字的样式 |
| 伪元素 | `::marker` | `li::marker` | 设置列表项目符号或编号的样式 |

这张表覆盖日常开发中常用的选择器，并非 CSS 规范中所有专用选择器的完整清单。

`:nth-child()` 等选择器的参数还可以使用 `odd`（奇数）、`even`（偶数）或 `2n + 1` 等表达式。例如，`li:nth-child(even)` 可以选中偶数位置的列表项。

注意区分 `:first-child` 与 `:first-of-type`：前者要求元素在所有兄弟元素中排第一，后者只要求它在同类型兄弟元素中排第一。伪类通常用于匹配元素的状态或结构条件，伪元素则用于设置元素特定部分或生成内容的样式。

## 选择器怎样匹配元素

```css
* { box-sizing: border-box; }
p { color: #333333; }
.note { font-size: 18px; }
#page-title { color: #176b5b; }
input[type="email"] { border-color: #176b5b; }
```

通配、元素、类、ID、属性选择器分别按不同条件匹配。属性选择器还有 `^=`、`$=`、`*=` 等前缀、后缀和包含匹配，不能把它们混同为完全相等。

## 后代、子代与兄弟

```css
.note p { color: #333333; }      /* 任意层级的后代p */
.note > p { font-size: 18px; }   /* 直接子代p */
h2 + p { text-indent: 0; }      /* 紧随h2的相邻兄弟p */
h2 ~ p { line-height: 1.6; }    /* 后面所有匹配的兄弟p */
```

关系由 DOM 决定，不由源码是否换行决定。`+` 与 `~` 都要求同一个父节点，而且只匹配目标元素之后的兄弟。

### 实验：选择器关系由 DOM 决定

::: sandpack#static 切换选择器观察命中元素

@file /index.html [active]

```html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>关系选择器实验</title>
<link rel="stylesheet" href="/style.css">
<label>选择器 <select id="selector">
<option value=".list p">.list p（所有后代）</option>
<option value=".list > p">.list &gt; p（直接子代）</option>
<option value="h2 + p">h2 + p（紧邻兄弟）</option>
<option value="h2 ~ p">h2 ~ p（后续兄弟）</option>
</select>
</label>　<label>
<input id="nest" type="checkbox">把一段移入 section</label>
<div class="list">
<h2>今日笔记</h2>
<p>标题后面的第一段</p>
<div id="wrap">
<p>普通段落</p>
<section class="nested">
<p>嵌套在 section 里的段落</p>
</section>
</div>
<p>列表末尾</p>
</div>
<p id="explain">
</p>
<script src="/script.js">
</script>
</html>
```

@file /style.css

```css
body {
  font:16px/1.6 system-ui,sans-serif;
  padding:20px;
  color:#26332f
}
.list {
  max-width:520px;
  padding:16px;
  border:1px solid #b7c8bf
}
.list p {
  padding:8px;
  margin:8px 0;
  background:#f1f4f2
}
.hit {
  background:#d7efe3!important;
  color:#145b42;
  font-weight:700;
  outline:2px solid #51a77e
}
.nested {
  margin:8px;
  padding:8px;
  border-left:3px solid #9ab7a8
}
```

@file /script.js

```js
const root=document.querySelector('.list'),
  select=document.querySelector('#selector'),
  wrap=document.querySelector('#wrap'),
  nest=document.querySelector('#nest'),
  explain=document.querySelector('#explain');
function update() {
root.querySelectorAll('.hit').forEach(el=>el.classList.remove('hit'));
root.querySelectorAll(select.value).forEach(el=>el.classList.add('hit'));
explain.textContent='当前命中 '+root.querySelectorAll(select.value).length+' 个元素。'}select.onchange=update;
nest.onchange=()=>{const p=wrap.querySelector('p');
if(nest.checked){const section=document.createElement('section');
section.className='nested';
wrap.insertBefore(section,p);
section.append(p)}else{const section=wrap.querySelector('section');
if(section){wrap.insertBefore(p,section);
section.remove()}}update()}
update();
```

:::

## 交集、列表与动态伪类

```css
.note.featured { background-color: #e8f4ef; }
h1, h2 { color: #176b5b; }
a:hover { color: #b42318; }
```

`.note.featured` 要求同时具有两个类；逗号表示分别匹配。`.note .featured` 中的空格则意味着后代关系，是另一个条件。

链接的访问、悬停和按下状态各有用途。练习时逐个触发状态，观察规则的书写顺序怎样影响最终颜色。

### 实验：属性选择器与动态伪类

::: sandpack#static 组合表单选择器与交互状态

@file /index.html [active]

```html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>属性与伪类实验</title>
<link rel="stylesheet" href="/style.css">
<form class="form">
<label>姓名（必填）<input name="name" placeholder="输入姓名" required>
</label>
<label>邮箱<input type="email" placeholder="name@example.com">
</label>
<label>个人主页<input type="url" placeholder="https://example.com">
</label>
<button>提交示例</button>
<p id="message">点击输入框，再用 Tab 切换焦点。</p>
</form>
<script src="/script.js">
</script>
</html>
```

@file /style.css

```css
body {
  font:16px/1.6 system-ui,sans-serif;
  padding:20px;
  color:#26332f
}
.form {
  max-width:500px;
  padding:18px;
  border:1px solid #b7c8bf;
  border-radius:10px
}
.form input {
  display:block;
  width:100%;
  box-sizing:border-box;
  margin:6px 0 14px;
  padding:10px;
  border:1px solid #9aa9a1;
  border-radius:6px
}
.form input[type="email"] {
  background:#f0f7f3
}
.form input[required] {
  border-left:4px solid #287653
}
.form input:focus {
  outline:3px solid #b7dfc9;
  border-color:#287653
}
.form button {
  padding:9px 14px;
  border:0;
  border-radius:6px;
  background:#287653;
  color:white;
  cursor:pointer
}
.form button:hover {
  background:#174d37
}
.form button:active {
  transform:translateY(1px)
}
```

@file /script.js

```js
document.querySelector('form').onsubmit=e=>{e.preventDefault();
document.querySelector('#message').textContent='表单已拦截提交；观察必填与邮箱格式校验。'}
```

:::
