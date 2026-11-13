---
title: CSS 显示类型与普通文档流
icon: code
---

# CSS 显示类型与普通文档流

上一章解决了“一个盒子有多大”。这一章接着问：**盒子算好尺寸以后，浏览器把它放在哪里？**

先从三个没有坐标的盒子开始。等看懂它们为什么上下排，再看文字为什么可以同行，最后给这些规则加上 BFC、IFC 的名字。

本章的例子都采用常见的横向书写方式：文字从左到右，行从上到下。没有特别说明时，父元素使用普通块布局，没有浮动、绝对定位、Flex 或 Grid。

## 1. 没写 top、left，浏览器怎么知道放在哪里？

```html
<div>第一块</div>
<div>第二块</div>
<div>第三块</div>
```

即使不写 CSS，这三块也会依次显示在不同的行上。给第一块增加几行文字，第二块和第三块会自动向下移动，不需要重新计算它们的坐标。

这就是普通文档流（Normal Flow，也叫正常流）首先帮我们做的事：**根据文档顺序、盒子类型和可用空间，自动安排内容。** 前面的内容占多少空间，会影响后面的内容从哪里开始。

但它不等于“所有内容都从上往下排”。把同样的文字放进默认的 `span`，它们就可以排在一行：

```html
<span>第一段</span>
<span>第二段</span>
<span>第三段</span>
```

为什么都是 HTML 元素，排列方式却不同？接下来要看它们生成什么类型的盒子。

## 2. display 改变的是什么？

浏览器不是直接拿 HTML 标签排队，而是根据元素和样式生成 CSS 盒子，再安排盒子。`display` 是决定盒子如何生成和参与布局的重要属性。

默认样式通常让 `div` 表现为 `block`，让 `span` 表现为 `inline`。我们可以改变它：

```css
span { display: block; }
```

同样的三个 `span` 现在上下排列。标签没有变，文字没有变，变的是它们生成的盒子参与布局的方式。

`display: none` 则不生成该元素及其后代的布局盒，因此不保留原来的布局空间。这里也能看出，不能把“一个 HTML 元素”与“一个始终存在的矩形盒子”完全等同起来。

### 实验一：保持 HTML 不变，只切换 display

先选 `block`，再选 `inline`、`inline-block`。每个标签都写了 `width: 120px`，同时观察排列方向和这个宽度是否起作用。


::: sandpack#static 同样三个标签，怎样排列？

@file /index.html [active]

```html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>同样三个标签，怎样排列？</title>
<link rel="stylesheet" href="/style.css">
<label>display <select id="mode"><option>block</option><option>inline</option><option>inline-block</option></select></label>
<div class="stage"><span>第一块</span> <span>第二块</span> <span>第三块</span></div>
<script src="/script.js"></script>
</html>
```

@file /style.css

```css
body { padding: 20px; font: 16px/1.7 system-ui, sans-serif; color: #26332f; }
.stage { margin-top: 16px; padding: 12px; border: 1px dashed #819b90; }
.stage span { display: block; box-sizing: border-box; width: 120px; padding: 8px; border: 1px solid #287653; background: #dcefe5; }
```

@file /script.js

```js
const mode = document.querySelector('#mode');
mode.addEventListener('change', () => {
  document.querySelectorAll('.stage span').forEach(el => el.style.display = mode.value);
});
```

:::

选 `block` 时，三个盒子上下排，即使每个只有 120px 宽，也不会自动并成一行。选 `inline` 时，它们跟文字一起同行，120px 宽度不适用。选 `inline-block` 时，它们以完整的 120px 盒子同行，放不下就把整个盒子移到下一行。

## 3. 块级与行内级：先看它怎样与邻居相处

**块级**和**行内级**描述的是盒子对外怎样参与布局，不是内容是否重要，也不是 HTML 标签能否被 CSS 改名。

| 类型 | 在本章普通流例子中的表现 | 例子 |
| --- | --- | --- |
| 块级盒子 | 沿块方向依次排列；横向书写时通常上下排 | 默认 `div`、`p` |
| 普通非替换行内盒 | 像文字片段一样同行，可分散到多行 | 默认 `span`、文本链接 |
| 行内级的整体盒子 | 整个盒子参与一行，盒子本身不拆成两行 | `inline-block`、默认行内图片 |

“行内级”是较大的类别：普通行内盒、图片、inline-block 都可以参与行内排布，但尺寸规则不完全一样。因此，不能把它们都简化成“不能设置宽高”。

上一章已经解释过 [非替换行内盒](./css-box-sizing.md#为什么给-span-写宽高-看起来没变化)：普通 `span` 里的文字由浏览器直接排版；`img` 呈现图像整体。给 `span` 设置 inline-block，会改变盒子类型，但不会把它变成图片那样的替换元素。

### 块级盒子为什么变窄了，也不会自动并排？

```css
.card { width: 120px; }
```

在普通块布局里，`width` 只改变宽度，不把块级参与方式改成行内级。下一块仍沿块方向接着排列。想并排，需要选择合适的布局方式，例如 inline-block，或后面会学到的 Flex。

普通块盒的 `width: auto` 通常会利用可用宽度；这不等于所有块级盒子永远占满父元素。可以回看上一章的 [auto 与 100%](./css-box-sizing.md#width-auto-与-width-100-看起来一样-算法不同)。

## 4. 一个盒子有两个方向要考虑：外面和里面

现在看一个盒子里还有两个盒子的例子：

```html
<div class="panel">
  <div>选项 A</div>
  <div>选项 B</div>
</div>
<div>下面的内容</div>
```

```css
.panel { display: flex; }
```

`.panel` 的两个选项默认会横向排，但“下面的内容”仍在 `.panel` 后面按普通块规则排列。因为这里有两个不同的问题：

- **外部显示类型**：`.panel` 自己如何参与父级布局？这里仍是块级。
- **内部显示类型**：`.panel` 怎样安排自己的直接子项？这里改为 Flex。

这就是 display 的两个观察方向。先用这张表定位，再逐步理解内部规则：

| 常用写法 | 外部参与方式 | 内部布局模式 | 两个值的表达 |
| --- | --- | --- | --- |
| `block` | 块级 | 普通流 `flow` | `block flow` |
| `inline` | 行内级 | 普通流 `flow` | `inline flow` |
| `inline-block` | 行内级整体 | `flow-root` | `inline flow-root` |
| `flow-root` | 块级 | `flow-root` | `block flow-root` |
| `flex` | 块级 | Flex | `block flex` |
| `inline-flex` | 行内级整体 | Flex | `inline flex` |
| `grid` | 块级 | Grid | `block grid` |

`flow` 表示采用普通块与行内排版规则。`flow-root` 仍使用这些规则，但会为内部建立独立的块格式化上下文；第 8 节用 margin 实验解释这个“独立”会改变什么。

表中描述普通流环境下的典型参与方式。成为 Flex/Grid 子项等情况时，外部参与还由父级布局规则决定。不要看到子项写着 `display: block`，就断定它在任何父布局中都必须另起一行。

## 5. 普通块布局：前一块结束，下一块接着排

```html
<div class="card">第一块<br>这里多一行内容</div>
<div class="card">第二块</div>
```

```css
.card { padding: 12px; border: 1px solid; }
```

第一块先根据内容和盒模型求出高度，第二块再接在它后面。增加第一块的 padding 或内容，第二块就向下移动。这是布局占位变化产生的结果，不需要给第二块设置 top。

块与块之间还要处理 margin。上一章的 `margin-bottom: 20px` 与下一块的 `margin-top: 30px`，在满足折叠条件时产生 30px 间隔，而不是 50px。**块布局不仅规定“往哪排”，也规定尺寸和间隔如何相互影响。**

这里引入第一个名字：**BFC（Block Formatting Context，块格式化上下文）**。可以先理解为块布局规则发生作用的一块区域。普通块盒参与这种布局环境，并不意味着每个 `display: block` 都为内部另建一个独立区域。

## 6. 行内布局：浏览器为什么需要“行盒”？

一个段落里可以同时有普通文字、链接、强调文字和图片：

```html
<p>学习 <strong>CSS 布局</strong>，再阅读 <a href="#">示例</a>。</p>
```

浏览器不能把每个元素简单往下排。它需要先决定这一行放哪些内容、哪里换行，再把这一行的内容对齐。这个排版环境叫 **IFC（Inline Formatting Context，行内格式化上下文）**。

在这里，浏览器大致做三件事：

1. 根据当前行的可用宽度，沿行方向放入文字片段和行内级盒子。
2. 放不下时，在允许的位置换行；普通文字可拆分，inline-block 这样的整体盒子通常整盒换行。不可断开的长内容也可能溢出。
3. 对齐本行内容，确定本行需要的高度，再继续下一行。

**行盒（line box）就是浏览器为“一整行”安排的布局区域。** 它不是 HTML 元素，不需要写一个 `<div>` 才能出现。

而**行内盒（inline box）**来自 `span` 等普通行内元素。一个长 span 可以跨三行，分成三个片段，分别进入三个行盒。反过来，一个行盒也可以同时容纳好几个元素的片段。

```text
一个段落
├─ 行盒 1：普通文字 + strong 的一部分
├─ 行盒 2：strong 的剩余文字 + 普通文字 + 链接
└─ 行盒 3：后续文字
```

这解释了为什么不能拿“一个元素的高度”来代替“一行的高度”：元素边界和换行边界是两回事。

### 实验二：缩窄段落，看一个 span 怎样分到多行

拖动宽度，观察绿色文字的背景怎样跨行。再增大字号或行高，分别观察字形和行距。虚线框是段落的边界，绿色是 span 的背景，二者都不等于每个行盒的边界。


::: sandpack#static 段落变窄，文字如何换行？

@file /index.html [active]

```html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>段落变窄，文字如何换行？</title>
<link rel="stylesheet" href="/style.css">
<label>段落宽度 <input id="width" type="range" min="180" max="500" value="320"></label><br>
<label>字号 <input id="size" type="range" min="16" max="28" value="20"></label><br>
<label>行高倍数 <input id="leading" type="range" min="1" max="2.2" step="0.1" value="1.6"></label>
<div class="scroll"><p id="paragraph">开头的文字。<span>这是一整个 span 元素，它里面的文字可以因为容器宽度变化而分到不同的行里。</span>结尾还有普通文字。</p></div>
<output id="result"></output>
<script src="/script.js"></script>
</html>
```

@file /style.css

```css
body { padding: 20px; font: 16px/1.7 system-ui, sans-serif; color: #26332f; }
.scroll { overflow: auto; }
#paragraph { width: 320px; font-size: 20px; line-height: 1.6; border: 1px dashed #789285; }
span { background: #dcefe5; }
```

@file /script.js

```js
const paragraph = document.querySelector('#paragraph');
const width = document.querySelector('#width');
const size = document.querySelector('#size');
const leading = document.querySelector('#leading');
function update() {
  paragraph.style.width = width.value + 'px';
  paragraph.style.fontSize = size.value + 'px';
  paragraph.style.lineHeight = leading.value;
  document.querySelector('#result').textContent = `宽度 ${width.value}px；字号 ${size.value}px；行高 ${Number(size.value) * Number(leading.value)}px。`;
}
[width, size, leading].forEach(input => input.addEventListener('input', update));
update();
```

:::

## 7. 一行里的内容，怎样在竖直方向对齐？

先前我们讨论的是一行能放多宽，现在看这一行需要多高。

普通文字默认按 **baseline（基线）** 对齐：`A`、`x` 的主体看起来站在线上，`g`、`p` 的尾巴伸到线下面。因此基线不是行盒的底边。

![大小文字共用基线，g 和 p 伸到基线下面](/images/frontend/css-baseline-simple.svg)

`line-height` 参与决定文字为这一行提供多少上下空间。同行中若有行高更大的文字或较高的图片，整行可能被撑高。浏览器会结合本行内容和对齐方式确定行盒高度，而不是始终照抄父元素的 line-height。

此前的 [行高章节](./css-text-selectors.md) 已经给出调节实验。此处把它放回布局过程：**先把内容安排进一行，再处理基线与上下空间，才能知道下一行从哪里开始。**

### 综合现象：图片下面为什么有一道空隙？

默认的行内图片通常把底部外边缘对齐到文字基线；父级提供的行高仍在基线下方留有空间。所以图片底下可能看见父元素的背景，即使这一行没有实际写出 `g`、`p`。

把图片改成 `display: block`，它就不再作为行内图片参与这行的基线对齐；如果容器只有这张图片，也没有其他留白，相应的底部空隙就消失了。

如果图片需要与文字同行，则可以按需要调整 `vertical-align`。例如 `bottom` 对齐本行底部，改变的是行内对齐方式，不是把图片改成块盒。


::: sandpack#static 图片底部的空隙来自哪里？

@file /index.html [active]

```html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>图片底部的空隙来自哪里？</title>
<link rel="stylesheet" href="/style.css">
<label>图片排版 <select id="mode"><option value="baseline">inline + baseline</option><option value="bottom">inline + bottom</option><option value="block">block</option></select></label>
<div class="frame"><img id="photo" alt="用于观察基线的绿色矩形" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='100'%3E%3Crect width='200' height='100' fill='%23287653'/%3E%3C/svg%3E"></div>
<script src="/script.js"></script>
</html>
```

@file /style.css

```css
body { padding: 20px; font: 16px/1.7 system-ui, sans-serif; color: #26332f; }
.frame { width: 200px; margin-top: 20px; background: #f5bd65; font-size: 20px; line-height: 1.5; }
img { width: 200px; height: 100px; }
```

@file /script.js

```js
const mode = document.querySelector('#mode');
const photo = document.querySelector('#photo');
mode.addEventListener('change', () => {
  photo.style.display = mode.value === 'block' ? 'block' : 'inline';
  photo.style.verticalAlign = mode.value === 'bottom' ? 'bottom' : 'baseline';
});
```

:::

橙色是父元素背景。初始状态下图片底部能看到一条橙色区域；切换后观察它是否消失。这个实验没有给父元素设置 padding 或 border，避免把其他留白误认为基线空隙。

## 8. BFC 与 IFC 怎样放在同一个页面里理解？

到这里，“格式化上下文”就可以用具体工作来理解了：**浏览器在某个区域内，按一套规则安排参与其中的盒子。** “格式化”在这里指排版，不是格式化代码。

| 名称 | 主要处理的问题 | 刚才看到的现象 |
| --- | --- | --- |
| BFC，块格式化上下文 | 块盒的排列、相关外边距与浮动的布局关系 | 两个段落上下排，前一个增高后推开后一个 |
| IFC，行内格式化上下文 | 行内内容分行、对齐和行盒高度 | 一个段落里的文字同行、换行、按基线对齐 |

例如，一篇文章中的两个段落在外部按块布局上下排列；每个段落内部的文字又按行内布局形成一行行内容。**同一个段落可以对外参与块布局，对内组织行内布局。** 所以不要问“这个页面究竟只能是 BFC 还是 IFC”。

```mermaid
flowchart TD
    A["HTML 元素与 CSS 样式"] --> B["生成 CSS 盒子"]
    B --> C["display：外部怎样参与，内部怎样排布"]
    C --> D["观察普通块布局"]
    C --> E["观察普通行内布局"]
    D --> F["块盒在 BFC 中按块布局规则排列"]
    E --> G["行内内容在 IFC 中分行与对齐"]
    F --> H["例如：段落一在上，段落二在下"]
    G --> I["例如：一个段落内部形成多个行盒"]
```

图中的两条路径是观察同一页面的两个角度，可以嵌套出现。Flex 和 Grid 具有各自的内部布局规则；一个 Flex 容器本身仍可在外部普通块布局中占位。

### 参与 BFC，和建立新的 BFC，有什么区别？

一个普通 `div` 可以与其他块盒一起参与已有的 BFC。仅写 `display: block`，并不保证它把内部和外部的布局关系隔开。

`display: flow-root` 则明确让它为内容建立新的 BFC。它对外仍按块级方式参与排布；对内多了一条独立的布局边界。

不要只记“独立”这个词。先看它会怎样影响上一章的父子 margin：

```css
.parent { background: #dcefe5; }
.child { margin: 30px 0 0; }
```

在满足折叠条件时，子元素的上 margin 可能与父元素上 margin 折叠，30px 空白出现在父背景外面。给父元素改成 `display: flow-root` 后，这种父子 margin 折叠被阻断，空白留在父背景里面。

### 实验三：flow-root 改变了哪一段空白？


::: sandpack#static 父子 margin：外面还是里面？

@file /index.html [active]

```html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>父子 margin：外面还是里面？</title>
<link rel="stylesheet" href="/style.css">
<label><input id="isolate" type="checkbox">父容器使用 flow-root</label>
<div class="stage"><div id="parent"><div class="child">子元素有 30px 上外边距</div></div></div>
<p>虚线框固定作参照；绿色是父背景；黄色是子背景。</p>
<script src="/script.js"></script>
</html>
```

@file /style.css

```css
body { padding: 20px; font: 16px/1.7 system-ui, sans-serif; color: #26332f; }
.stage { margin-top: 16px; border: 1px dashed #819b90; }
#parent { background: #dcefe5; }
.child { margin: 30px 0 0; background: #fae1ac; min-height: 50px; }
```

@file /script.js

```js
document.querySelector('#isolate').addEventListener('change', event => {
  document.querySelector('#parent').style.display = event.target.checked ? 'flow-root' : 'block';
});
```

:::

勾选后，子元素上方的空白从白色变成父背景的绿色。子元素仍是 30px margin，改变的是它能否与父元素发生折叠。

独立 BFC 还会影响浮动：例如，其自动高度会考虑参与其中的相关浮动后代，内部排版也不会被外部浮动以同样方式侵入。这些行为与上下文边界有关，具体计算留到 [BFC 与布局边界](./css-bfc.md)，等理解浮动后再验证。

这里先明确三个限制：建立 BFC 不会消除内部所有兄弟块的 margin 折叠，不会阻止颜色继承，也不会隔绝 CSS 选择器。它处理的是布局关系。

### 回头看 inline-block，就容易理解了

`inline-block` 可以理解为 `inline flow-root`：对外作为行内级整体，与文字同行；对内建立新的 BFC，按普通块和行内规则排列内容。

因此它既能设置整体宽高，内部又可以包含多个上下排列的块。它不是“半个 inline 加半个 block”，而是在分别指定外部与内部的工作方式。

## 9. 用一段 HTML 串起整章

```html
<article>
  <p>第一段：学习 <span>CSS 布局</span>。</p>
  <p>第二段：继续观察排版。</p>
</article>
```

按照现在学到的关系逐层看：

1. `article` 和 `p` 在默认样式下生成块级盒子，两段按文档顺序上下排。
2. 每个段落内部的文字与 span 参与行内布局；宽度不足时形成多个行盒。
3. span 是元素产生的行内盒，一个 span 可以跨多个行盒；行盒是浏览器排一整行内容时形成的区域。
4. baseline 和 line-height 帮助确定一行如何对齐、占多高，段落再由这些行的排版撑开。
5. 第一段变高，第二段的位置随之下移；不需要手工重算坐标。

后续会学到相对定位如何在保留占位的同时改变显示位置，以及绝对定位如何脱离普通流。对应实验已放到 [定位与浮动](./css-position-float.md#relative-为什么不会把后面的元素推开)。先把普通排布理解清楚，再学习这些变化。

下一章 [外边距折叠](./css-margin-collapse.md) 将继续解释：哪些上下 margin 会合并，哪些不会，以及应该如何处理。

参考：[W3C CSS Display](https://www.w3.org/TR/css-display-3/)、[MDN：普通流中的块与行内布局](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Display/Block_and_inline_layout)、[行内格式化上下文](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Inline_layout/Inline_formatting_context)、[块格式化上下文](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Display/Block_formatting_context)。
