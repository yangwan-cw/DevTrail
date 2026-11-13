---
title: CSS盒模型与尺寸计算
icon: code
---

# CSS盒模型与尺寸计算

写了 `width: 240px`，为什么量出来却是 `276px`？先看这张卡片：

```css
.card {
  width: 240px;
  padding: 16px;
  border: 2px solid;
}
```

在默认的 `content-box` 下，`240px` 只给内容使用，左右留白和边框还要另外加：**240 + 16 × 2 + 2 × 2 = 276px**。读完本章，你不仅能算出这个数，还能判断宽度该相对于谁算，以及什么时候不该直接套这个公式。

本章先讨论横向排版、普通文档流中的普通块盒，例如没有浮动或定位的 `div`。图片、行内元素、Flex 和 Grid 的具体规则会在后续章节展开。

## 为什么浏览器需要盒模型？

文字有多宽？边框画在哪里？两张卡片之间留多少空白？浏览器需要一些明确的边界，才能安排内容的位置和尺寸。

HTML 提供元素和内容，CSS 决定它们如何生成盒子。可以先把一张卡片看成四层：文字放在中间，文字周围留白，外面画边框，边框外再留出与邻居的距离。

这是一种入门模型，并非每个 HTML 元素都恰好生成一个矩形：`display: none` 不生成相应布局盒，跨行文字也可能分成多个片段。下一章再讨论这些差别。

## 盒模型的四层：改变它们分别会发生什么？

![盒子的四层结构及背景覆盖范围](./assets/css-layout/box-model-layers.svg)

```css
.box {
  width: 200px;
  padding: 20px;
  border: 2px solid #287653;
  margin: 30px;
  background: #dcefe5;
}
```

| 层 | 在哪里 | 改大之后会看到什么？ |
| --- | --- | --- |
| content 内容区 | 最里面 | 可放文字的区域变大，可能减少换行 |
| padding 内边距 | 内容与边框之间 | 文字离边框更远；默认盒模型下边框盒也变大 |
| border 边框 | 包住内容和 padding | 边线变厚；默认盒模型下边框盒也变大 |
| margin 外边距 | 边框外面 | 改变与周围盒子的间隔，不扩大背景区域 |

上例的边框盒宽度是 `200 + 20 × 2 + 2 × 2 = 244px`，不含 margin。默认 `background-clip: border-box` 下，背景画到边框区域的下方，但不会画到 margin；不透明边框会遮住其下面的背景。

### Padding：给内容留空间

`padding: 20px` 表示四边各留 `20px`，不是把 20px 平均分到四边。因为内容宽度仍是 `200px`，左右留白必须额外占空间，所以默认情况下盒子会变宽。

`padding` 不能为负数。`padding: -10px` 是无效声明，不会把文字“往外拉”。百分比 padding 的参照也很特别：本章稍后会用 `400px × 10%` 说明。

### Border：只有宽度，为什么看不到线？

```css
.box {
  border-width: 2px;
  border-color: red;
}
```

如果没有其他规则设置边框样式，默认的 `border-style: none` 会让边框不显示，边框宽度的计算值也会变成 0。加上 `border-style: solid` 才会画出实线。

```css
.box { border: 2px solid red; }
```

这个缩写同时设置宽度、样式和颜色。`border-radius: 12px` 则把角变圆，**不会从尺寸公式中扣掉四个角，也不会改变边框盒的宽高**。

### Margin：盒子外面的间隔

把 `margin: 30px` 改成 `50px`，背景不会随之外扩。margin 可以影响布局位置和可用空间，但不属于边框盒。

它还有三种特别的行为：可以是负数、可以用 `auto` 分配剩余空间、上下外边距有时会折叠。后面分别看实际例子。

## width 和 height 究竟控制什么？

默认 `box-sizing: content-box` 时，`width` 控制内容区宽度，`height` 控制内容区高度。加上 padding、border 后，才得到边框盒尺寸。

```css
.box {
  width: 200px;
  height: 100px;
  padding: 20px;
  border: 2px solid;
}
```

边框盒宽度为 `244px`，高度为 `144px`。这里没有滚动条，也没有其他尺寸约束。

普通块盒的 `height: auto` 通常随普通流中的内容增高。写死 `height: 100px` 后，文字变多不会保证盒子自动长高，内容可能溢出。

### 为什么给 span 写宽高，看起来没变化？

先看现象：我们希望把“优惠”做成一个 `200px × 100px` 的标签。

```html
<p>今天有 <span class="label">优惠</span>，欢迎选购。</p>
```

```css
.label {
  width: 200px;
  height: 100px;
  background: #dcefe5;
}
```

结果，绿色背景仍只跟着“优惠”两个字，后面的逗号也没有被推到 200px 之外。不是 CSS 没加载，而是默认的 `span` 按一段文字参与排版，`width`、`height` 不适用于这种**非替换行内盒**。

先把这个名字拆开理解。

### “行内”是什么意思？

`span` 默认和前后的文字排在同一行，空间不够时可以跟着文字换行。它本身不会像普通 `div` 那样让后面的内容另起一行。

例如，给一段很长的文字套上 `span`，它可能分布在两三行上，而不是始终占据一个固定宽高的矩形。因此，普通文字行内盒的尺寸由文字排版决定，不能拿 `width: 200px` 把整段文字变成固定宽度的卡片。

“行内”描述它怎样参与周围的排版；“非替换”则描述内容怎样呈现。这是两个不同的判断。

### “替换”和“非替换”，究竟替换了什么？

对照两段 HTML：

```html
<span>一张猫的照片</span>
<img src="cat.jpg" alt="一张猫的照片">
```

第一行显示的是标签里面的文字，浏览器按字体、字号、换行规则来排这些字。这样的 `span` 是**非替换元素**。

第二行在图片成功加载时，显示的是 `cat.jpg` 提供的图像。浏览器把图像作为一个整体放入元素的盒子，而不是把图像内部的内容当成 HTML 文字逐字排版。这样的 `img` 是典型的**替换元素**。

“替换”不表示开发者把一个标签换成另一个标签，也不表示 DOM 被删除了。可以先把它理解成：**元素所在的位置，由图像等独立内容来呈现。** 图像通常还有自己的自然宽度、高度和宽高比。

### 为什么 img 也能同行，却可以设置宽高？

```css
img {
  width: 200px;
  height: 100px;
  object-fit: contain;
}
```

图片默认也能和文字同行，但它是替换元素，`width`、`height` 可以控制它的内容盒。上例用 `object-fit: contain` 让图像保持比例放在这个区域里。

所以，“行内元素都不能设置宽高”说得不准确。这里真正受限制的是 **span、普通文本链接等默认生成的非替换行内盒**，不能把这条限制套到图片上。

### 把 span 改成 inline-block，发生了什么？

```css
.label {
  display: inline-block;
  width: 200px;
  height: 100px;
  background: #dcefe5;
}
```

现在绿色区域会变成 `200px × 100px`。它仍然可以和文字同行，但周围文字会把它当作一个整体盒子来安排位置，不再把这个盒子拆散到不同的行里。盒子内部的文字仍然可以换行。

**span 依然是非替换元素。** `inline-block` 改变的是它生成的盒子类型，没有把里面的文字变成图片，也没有把它变成替换元素。

| 情况 | 如何与周围内容排布 | width、height 是否适用？ |
| --- | --- | --- |
| 默认 `span` | 作为文字的一部分，可跨行分段 | 不适用 |
| 默认 `img`，图像成功加载 | 作为完整图像盒子同行 | 适用 |
| `span { display: inline-block }` | 作为完整盒子同行 | 适用 |
| `span { display: block }` | 按普通块盒排布 | 适用 |

### 动手看：切换同一个 span 的显示类型

下面一直设置 `width: 200px; height: 100px`，只改变 `display`。依次观察绿色区域大小，以及“后面的文字”从哪里开始。

::: sandpack#static 同一个 span，为什么宽高有时生效？

@file /index.html [active]

```html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>行内盒与宽高</title>
<link rel="stylesheet" href="/style.css">
<label>span 的 display：<select id="mode">
<option value="inline">inline（默认）</option>
<option value="inline-block">inline-block</option>
<option value="block">block</option>
</select></label>
<div class="stage">前面的文字 <span id="label">优惠标签</span> 后面的文字</div>
<p id="result" aria-live="polite"></p>
<script src="/script.js"></script>
</html>
```

@file /style.css

```css
body { padding: 20px; font: 16px/1.8 system-ui, sans-serif; color: #26332f; }
.stage { max-width: 560px; margin-top: 20px; padding: 12px; border: 1px dashed #9aa9a1; }
#label {
  display: inline;
  width: 200px;
  height: 100px;
  background: #dcefe5;
  outline: 1px solid #287653;
}
```

@file /script.js

```js
const mode = document.querySelector('#mode');
const label = document.querySelector('#label');
const result = document.querySelector('#result');
const explanations = {
  inline: '宽高不适用于这个普通文字行内盒，绿色区域跟着文字。',
  'inline-block': '宽高生效，绿色盒子仍可与文字同行；空间不足时整盒换行。',
  block: '宽高生效，绿色盒子按块排列，前后文字分别位于它的前后行。'
};
function update() {
  label.style.display = mode.value;
  result.textContent = explanations[mode.value];
}
mode.addEventListener('change', update);
update();
```

:::

### 不能设置宽高，就没有 padding 和 border 吗？

有，但它们影响排版的方式也不同。对横向排版中的普通非替换行内盒：

- 左右 padding、border、margin 会占据水平方向的空间，影响后面文字的位置。
- 上下 padding 和 border 会画出来，但不会仅因为它们变厚就增大行盒高度，可能覆盖到相邻行。
- 上下 margin 不产生普通块盒那样的上下间距。
- `line-height` 参与计算这一行需要的高度；它与 `height` 不是同一件事。

因此，做一个需要明确宽高、完整留白的标签时，`inline-block` 往往比保持默认 `inline` 更符合预期。

这里先理解宽高为什么表现不同。行盒和行内排版的细节，在下一章 [CSS 显示类型与普通文档流](./css-normal-flow.md) 继续展开。术语参考：[MDN：替换元素](https://developer.mozilla.org/en-US/docs/Glossary/Replaced_elements)和 [width 的适用范围](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/width)。

## `box-sizing` 决定 `width` 的计量边界

### `content-box`：width 只量内容区

这是 `box-sizing` 的默认值。padding 和 border 加在内容区外面。

```css
.card {
  box-sizing: content-box;
  width: 240px;
  padding: 16px;
  border: 2px solid;
}
```

左右各有 `16px` padding 和 `2px` border，所以边框盒宽度是：

```text
内容区 240 + 左右 padding 16 × 2 + 左右 border 2 × 2 = 276px
```

**为什么没有加上下 padding？因为这里算的是横向的宽度。** `padding: 16px` 确实给四边都设置了 16px，但左右留白让盒子变宽，上下留白让盒子变高，两个方向要分别计算。

```text
横向：左边框 + 左 padding + 内容宽度 + 右 padding + 右边框
纵向：上边框 + 上 padding + 内容高度 + 下 padding + 下边框
```

如果再给这张卡片设置 `height: 100px`，在当前 `content-box` 下：

| 计算方向 | 内容尺寸 | 对应的 padding | 对应的 border | 边框盒尺寸 |
| --- | --- | --- | --- | --- |
| 宽度 | 240px | 左右各 16px | 左右各 2px | **276px** |
| 高度 | 100px | 上下各 16px | 上下各 2px | **136px** |

所以，上下 padding 并没有被忽略，而是计入了高度。如果没有设置固定高度，普通块盒的内容高度通常由文字等内容撑开，再加上上下 padding 和 border。左右 padding 改变可用文字宽度时，也可能通过换行间接影响高度，但上下 padding 不会直接加进宽度公式。

因此，CSS 声明的 `width` 是 `240px`，开发者工具量到的边框盒却是 `276px`，两者量的区域不同。若左右 margin 各为 `24px`，它们再为周围布局占用 `48px`；**margin 不计入边框盒，也不计入 `width`。**

### `border-box`：width 量到边框外沿

```css
.card {
  box-sizing: border-box;
  width: 240px;
  padding: 16px;
  border: 2px solid;
}
```

现在 `240px` 包含内容、padding 和 border。边框盒宽度保持 `240px`，留给内容的宽度是：

```text
内容区 240 - 左右 padding 16 × 2 - 左右 border 2 × 2 = 204px
```

在 padding 与 border 总和没有超过指定宽度时，改变它们，边框盒仍按 `240px` 计算，变化由内容区吸收。**border-box 不把 margin 算进 width**，它只把 padding 和 border 纳入 `width`。


![content-box 与 border-box 的 width 计量边界对比](./assets/css-layout/box-sizing-comparison.png)

还有一个边界：内容区不能被减成负数。例如 `border-box; width: 20px; padding: 16px; border: 2px solid`，仅左右 padding 和 border 就需要 `36px`，实际边框盒至少为 `36px`，不会硬挤进 `20px`。

## 项目里常用的全局设置

项目经常将所有元素切换为 `border-box`，这样设定的宽度更接近设计稿里看到的边框盒宽度：

```css
*,
*::before,
*::after {
  box-sizing: border-box;
}
```

这是一种常见的布局约定，不代表 `content-box` 错误。读别人代码或调试旧页面时，仍要确认当前元素实际采用的 `box-sizing`，不能只凭默认值猜。

## 包含块与百分比：50% 到底相对于谁？

先看一个最简单的嵌套：

```html
<div class="parent"><div class="child">内容</div></div>
```

```css
.parent { width: 400px; }
.child { width: 50%; }
```

子元素的内容宽度是 **400 × 50% = 200px**。

这里，父元素的内容区给子元素提供了宽度参照。CSS 把这样的参照区域叫作**包含块（containing block）**。在这个普通块嵌套例子里，它就是父元素的内容区。

不必现在背完整定义，但不要把包含块永远理解成直接父元素：定位等布局会使用不同的规则，后面 [定位与包含块](./css-containing-block.md) 再展开。

### 父元素有 padding，百分比跟着变吗？

```css
.parent { width: 400px; padding: 20px; }
.child { width: 50%; }
```

两者都使用默认 `content-box` 时，父元素内容区仍为 `400px`，所以子元素内容宽度仍为 `200px`，不是拿父元素的 `440px` 边框盒来乘 50%。

如果父元素改成 `box-sizing: border-box; width: 400px`，没有边框时，其内容区变成 `360px`，子元素的 50% 才变成 `180px`。

### padding: 10% 为什么上下也是 40px？

```css
.parent { width: 400px; }
.child { padding: 10%; }
```

在这里的横向普通块布局中，四个方向的 padding 都参照包含块的**宽度**，所以每侧都是 `40px`，上下也一样，不是按父元素高度计算。百分比 margin 在这个场景下同样参照包含块宽度。

### height: 100% 能照搬宽度的算法吗？

不能。普通流中，百分比高度通常需要包含块有明确、可确定的高度。父元素只有 `height: auto`、靠内容撑高时，子元素的 `height: 100%` 通常按 `auto` 处理，不能理解成“先等父元素长高，再复制它的高度”。本章先不展开 Flex、Grid 等场景的高度解析规则。

## width: auto 与 width: 100%：看起来一样，算法不同

先固定条件：父元素内容区 `300px`，子元素是普通流中的非替换块盒，`content-box`，没有最小或最大宽度约束。

```css
.parent { width: 300px; }
.child {
  padding: 20px;
  border: 2px solid;
  margin: 0;
}
```

### 写 100%：先给内容区 300px，再加留白和边框

```css
.child { width: 100%; }
```

```text
内容区：300px
边框盒：300 + 20 × 2 + 2 × 2 = 344px
结果：比父元素内容区多出 44px
```

![content-box 下子元素 width 100% 如何超出父容器](./assets/css-layout/width-100-overflow.svg)

### 写 auto：先扣掉两侧的成本，剩下的给内容

```css
.child { width: auto; }
```

```text
可用宽度：300px
内容区：300 − 20 × 2 − 2 × 2 = 256px
边框盒：256 + 40 + 4 = 300px
```

如果再加左右各 `10px` margin，内容区会变为 `236px`，边框盒为 `280px`，加上外边距后仍是 `300px`。

**100% 是先按百分比确定宽度；auto 是让浏览器按当前布局规则分配可用空间。** 在这个普通块场景里，auto 的结果会为 padding、border、margin 留位置。不要把这句话直接套到行内块、浮动、Flex 或 Grid 上。

![普通块元素的 width auto 与 width 100% 对比](./assets/css-layout/width-auto-vs-100.svg)

`border-box; width: 100%` 可以把 padding 和 border 包在 100% 里，但仍然没有包住 margin。左右再加 margin，依然可能超出。

### 独立实验：切换 auto、100% 和 border-box

先保持父容器 `300px`，依次切换选项；再增加 margin，看哪一种宽度会随之缩小。

::: sandpack#static auto 与百分比宽度的对照

@file /index.html [active]

```html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>auto 与 100% 对比</title>
<link rel="stylesheet" href="/style.css">
<label>子盒子宽度 <select id="mode">
<option value="auto">content-box + auto</option>
<option value="percent">content-box + 100%</option>
<option value="border-auto">border-box + auto</option>
<option value="border">border-box + 100%</option>
</select></label>
<label>父内容区宽度 <input id="parentWidth" type="range" min="240" max="440" value="300"></label>
<label>左右 margin 各 <input id="margin" type="range" min="0" max="30" value="0"></label>
<div class="viewport"><div class="parent" id="parent"><div class="child" id="child">内容区：padding 每侧 20px，border 每侧 2px</div></div></div>
<output id="result" aria-live="polite"></output>
<script src="/script.js"></script>
</html>
```

@file /style.css

```css
body { margin: 0; padding: 20px; font: 16px/1.6 system-ui, sans-serif; color: #26332f; }
label { display: block; margin-bottom: 12px; }
.viewport { overflow: auto; padding: 12px 0; }
.parent { width: 300px; outline: 2px dashed #9b6f2c; background: #fff0d7; }
.child { padding: 20px; border: 2px solid #287653; background: #dcefe5; }
output { display: block; margin-top: 16px; }
```

@file /script.js

```js
const mode = document.querySelector('#mode');
const parentWidth = document.querySelector('#parentWidth');
const margin = document.querySelector('#margin');
const parent = document.querySelector('#parent');
const child = document.querySelector('#child');
const result = document.querySelector('#result');
function update() {
  parent.style.width = parentWidth.value + 'px';
  child.style.boxSizing = mode.value.startsWith('border') ? 'border-box' : 'content-box';
  child.style.width = mode.value === 'auto' || mode.value === 'border-auto' ? 'auto' : '100%';
  child.style.marginInline = margin.value + 'px';
  const borderBox = child.getBoundingClientRect().width;
  const content = borderBox - 44;
  const total = borderBox + 2 * Number(margin.value);
  result.textContent = `父内容区 ${parentWidth.value}px；子内容区 ${content}px；`
    + `子边框盒 ${borderBox}px；加左右 margin 后 ${total}px。`;
}
[mode, parentWidth, margin].forEach(control => control.addEventListener('input', update));
update();
```

:::

父容器内容区保持 `300px`，四种组合的结果如下：

| 组合 | margin 为 0 时的边框盒宽度 | 左右 margin 各为 10px 时的边框盒宽度 |
| --- | --- | --- |
| `content-box + auto` | 300px | 280px |
| `content-box + 100%` | 344px | 344px |
| `border-box + auto` | 300px | 280px |
| `border-box + 100%` | 300px | 300px |

**为什么两种盒模型配合 auto，结果一样？** 在这个普通块布局中，`auto` 根据剩余空间确定宽度；`box-sizing` 不会改变这里自动宽度的分配方式。左右 margin 各占 10px 后，两者都给边框盒留下 `280px`，再扣掉 padding 和 border，内容区都是 `236px`。

而写 `100%` 时，浏览器要先明确这个百分比量到哪一层：`content-box` 量内容区，`border-box` 量边框盒，所以结果不同。两者都不会因为增加 margin 而自动缩小。

这些数字由实验代码读出，暂时不用掌握 JavaScript 测量接口。

## Margin 的三个特殊行为

### auto 为什么能让盒子水平居中？

```css
.parent { width: 400px; }
.child {
  box-sizing: border-box;
  width: 240px;
  margin-inline: auto;
}
```

父内容区有 `400px`，子边框盒用去 `240px`，剩下 `160px`。在这个普通块布局里，左右外边距都是 auto，浏览器把剩余空间平分，每侧 `80px`，盒子就居中了。

若只让左侧为 auto、右侧为 0，剩余空间会留在左边，盒子就靠右。如果宽度也是 auto，普通块盒通常已经占满可用空间，左右 auto margin 会按 0 处理，看不出居中效果。

这不是通用的垂直居中办法：普通块布局中，上下 auto margin 不会像左右这样平分竖直空间。Flex 和 Grid 的 auto margin 规则另讲。

### 负 margin：为什么允许？会把盒子变小吗？

```css
.child {
  width: 200px;
  margin-left: -20px;
}
```

如果没有其他水平留白，在这个普通块场景里，盒子的左边会比原来向左移 `20px`，但内容宽度仍是 `200px`。margin 调整的是边框外的布局关系，不是把内容剪掉，所以它可以为负数；padding 是内部留白，不能为负。

负 margin 也会影响其他盒子的排布。例如，上一个普通块的 `margin-bottom: -10px` 可能让后面的块更靠近它。具体结果还要结合方向、宽度是否为 auto，以及外边距折叠判断，不能把所有负 margin 都当成单纯平移。

### 相邻上下 margin：20px + 30px 为什么只有 30px？

```html
<div class="first">第一块</div>
<div class="second">第二块</div>
```

```css
.first { margin-bottom: 20px; }
.second { margin-top: 30px; }
```

在允许外边距折叠的普通块布局中，这两段相接的垂直 margin 会合并，两个正值取较大的一个，所以间隔是 `30px`，而不是 `50px`。这叫**外边距折叠（margin collapse）**。

正负混合时取最大正值加最小负值，例如 `30px` 和 `-10px` 得 `20px`；全是负值时取最小值。左右 margin 不这样折叠，Flex/Grid 项之间的 margin 也不这样折叠。

还有一个更容易困惑的例子：

```html
<div class="parent"><div class="child">内容</div></div>
```

```css
.parent { background: #eee; }
.child { margin-top: 30px; }
```

如果父元素顶部没有 border、padding、行内内容等隔开，并且满足折叠条件，子元素的上 margin 可能与父元素的上 margin 折叠，表现为整块父元素也向下移，灰色背景里却没有预想的 30px 留白。

先记住现象：**子元素的 margin 不一定留在父背景里面。** 如果本意就是给父容器内部留白，通常应该用父级 padding。为什么会折叠、BFC 怎样影响它，留给下一章和 [外边距折叠](./css-margin-collapse.md) 专章。

## 尺寸约束与内容溢出

### width 写 600px，为什么最后只有 400px？

```css
.parent { width: 400px; }
.child { width: 600px; max-width: 100%; }
```

默认 content-box 下，`max-width: 100%` 给内容宽度设了 `400px` 的上限，所以最终内容宽度是 `400px`。如果子元素还有 padding、border，它们仍要额外计入边框盒；需要把整个边框盒限制住时，可配合 border-box。

`min-width` 则设下限：`width: 100px; min-width: 200px` 最终至少是 `200px`。在这里的普通块尺寸计算中，如果同时写 `min-width: 200px; max-width: 150px`，下限会胜出，结果为 `200px`，不是取中间值。

### 内容本身也能提供宽度线索

```css
.label { width: min-content; }
.title { width: max-content; }
```

以 `Learn CSS today` 为例，假设空格处都能换行：`min-content` 会考虑尽量换行后的最小固有宽度，通常由最宽的单词决定；`max-content` 会考虑不做软换行时整串文字需要的宽度。

这类来自内容本身的尺寸叫作**固有尺寸（intrinsic size）**。它不是统一的“字数乘字号”：字体、可换行的位置、图片的自然尺寸等都会影响结果。`max-content` 也不保证适应小屏幕，长内容仍可能超出容器。

### 内容超出边框，盒子就一定会变宽吗？

```css
.box { width: 200px; }
```

放入一个很长、无法断开的字符串，内容可能画到边框外，但这个固定内容宽度仍可以是 `200px`。**盒子的尺寸和内容的绘制范围是两回事。**

| 写法 | 超出时会怎样？ |
| --- | --- |
| `overflow: visible` | 通常继续显示到盒子外面，不自动扩大指定的宽度 |
| `overflow: hidden` | 裁切超出内容，不显示滚动条，同时可能改变布局上下文 |
| `overflow: auto` | 需要时提供滚动机制，滚动条可能占用内部空间 |
| `overflow-wrap: anywhere` | 对文字提供额外断行机会，常用于处理长链接等内容 |

别在看到溢出时立即写 hidden：先检查是不是 `width: 100%` 加 padding 算错了，还是内容本身不能换行。两类问题需要不同处理。

## 浏览器如何从声明算出实际尺寸？

用一个完整例子把前面连起来：

```css
.parent { width: 400px; }
.child {
  box-sizing: border-box;
  width: 50%;
  max-width: 180px;
  padding: 20px;
  border: 2px solid;
  margin-inline: auto;
}
```

| 步骤 | 在本例中发生什么？ |
| --- | --- |
| 先由层叠确定声明 | 子元素采用 `width: 50%`、`max-width: 180px` 等 |
| 找到尺寸参照 | 普通嵌套块盒的包含块内容宽度为 `400px` |
| 解析百分比 | 宽度候选为 `400 × 50% = 200px` |
| 应用上下限 | 最大宽度限制为 `180px` |
| 按 box-sizing 分配内部空间 | 180px 是边框盒，内容区为 `180 − 40 − 4 = 136px` |
| 分配 auto margin | 剩下 `400 − 180 = 220px`，左右各 `110px` |

在 CSS 值的术语里：写在规则里的 `50%` 是声明的值；层叠和默认处理后得到指定值；计算值会解析继承、相对单位等，但百分比宽度在这个例子里仍可保留为百分比；到了布局阶段，才结合包含块确定使用值。最后绘制还可能涉及像素舍入。

这个过程是解释本例的顺序，不是所有布局算法都只执行一遍的通用流程。日常先抓住四件事：**参照谁、量到哪层、有什么约束、剩余空间怎么分。**

## 综合实验：观察并计算盒模型

先不要看输出，自己算默认卡片的内容宽度与边框盒宽度，再运行下面的实验核对。

### 综合实验：拖动数值，再用 DevTools 验证

::: sandpack#static 改变 width、padding 与 box-sizing

@file /index.html [active]

```html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>盒模型尺寸计算</title>
<link rel="stylesheet" href="/style.css">
<main class="demo">
  <h2>width 到底量到哪里？</h2>
  <label>box-sizing
    <select id="mode">
      <option value="content-box">content-box</option>
      <option value="border-box">border-box</option>
    </select>
  </label>
  <label>width：<output id="width-value">240px</output>
    <input id="width" type="range" min="160" max="320" value="240">
  </label>
  <label>每侧 padding：<output id="padding-value">16px</output>
    <input id="padding" type="range" min="0" max="40" value="16">
  </label>
  <label>每侧 border：<output id="border-value">2px</output>
    <input id="border" type="range" min="0" max="12" value="2">
  </label>
  <label>每侧 margin：<output id="margin-value">0px</output>
    <input id="margin" type="range" min="0" max="40" value="0">
  </label>
  <div class="stage">
    <div class="box" id="box">内容区<br>背景画在内容和 padding 后面</div>
  </div>
  <output class="result" id="result" aria-live="polite"></output>
</main>
<script src="/script.js"></script>
</html>
```

@file /style.css

```css
body {
  margin: 0;
  padding: 24px;
  color: #26332f;
  font: 16px/1.6 system-ui, sans-serif;
}

.demo {
  max-width: 620px;
  margin: 0 auto;
}

.demo label {
  display: grid;
  gap: 4px;
  margin: 12px 0;
}

.stage {
  overflow: auto;
  margin: 20px 0;
  padding: 16px;
  border: 1px dashed #9aa9a1;
  background: #f5f8f6;
}

.box {
  box-sizing: content-box;
  width: 240px;
  padding: 16px;
  border: 2px solid #287653;
  background: #dcefe5;
  text-align: center;
}

.result {
  display: block;
  padding: 12px;
  border-radius: 6px;
  background: #eef3f0;
}
```

@file /script.js

```js
const box = document.querySelector('#box');
const mode = document.querySelector('#mode');
const width = document.querySelector('#width');
const padding = document.querySelector('#padding');
const border = document.querySelector('#border');
const result = document.querySelector('#result');
const margin = document.querySelector('#margin');

function update() {
  box.style.margin = `${margin.value}px`;
  document.querySelector('#margin-value').value = `${margin.value}px`;
  box.style.boxSizing = mode.value;
  box.style.width = `${width.value}px`;
  box.style.padding = `${padding.value}px`;
  box.style.borderWidth = `${border.value}px`;

  document.querySelector('#width-value').value = `${width.value}px`;
  document.querySelector('#padding-value').value = `${padding.value}px`;
  document.querySelector('#border-value').value = `${border.value}px`;

  const style = getComputedStyle(box);
  const contentWidth = box.clientWidth - 2 * Number(padding.value);
  const borderBoxWidth = box.getBoundingClientRect().width;
  result.textContent =
    `内容区 ${contentWidth}px；边框盒 ${borderBoxWidth}px；` +
    `左右 margin 各 ${margin.value}px；当前解析的 width ${style.width}（${style.boxSizing}）`;
}

[mode, width, padding, border, margin].forEach((control) => {
  control.addEventListener('input', update);
  control.addEventListener('change', update);
});

update();
```

:::

先保持默认数值：`content-box` 的边框盒是 `276px`；切到 `border-box` 后是 `240px`，内容区是 `204px`。再调整 margin：边框盒不变，盒子与周围的间隔变了。

### 用浏览器开发者工具验证

1. 右键卡片，选择“检查”，在 Styles 中找到 width、padding、border 和 margin，确认有没有声明被覆盖。
2. 查看盒模型图，分别记录 content、padding、border、margin，不要把背景宽度当成外边距范围。
3. 从 content-box 切到 border-box，观察哪层变窄、哪条外边界保持不变。
4. 回到前面的 auto 实验，调整父宽度和 margin，先计算，再对照结果。

## 进阶扩展：JavaScript 量到的是哪一层？

这部分可以等学到 DOM 再看。实验中用 JavaScript 输出数字，只是帮助验证，不需要先学会这些接口才能理解盒模型。

| 接口 | 主要测量什么？ | 需要留意 |
| --- | --- | --- |
| `clientWidth` | 内容区和 padding | 不含 border、margin，排除竖直滚动条占用，返回整数 |
| `offsetWidth` | 包含 padding、border 和竖直滚动条的布局宽度 | 不含 margin，返回整数，不随 transform 缩放 |
| `getBoundingClientRect().width` | 经过变换后，各边框盒矩形的轴对齐包围矩形宽度 | 可为小数，包含变换影响，不含 margin |

例如，一个布局边框盒宽 `200px` 的盒子设置 `transform: scale(1.2)` 后，`offsetWidth` 仍为 `200`，`getBoundingClientRect().width` 通常为 `240`；它在普通文档流中的布局占位不会因此变为 `240px`。

后者也不是“所有可见像素”的包围框：阴影、轮廓、溢出的子内容不一定算在里面；旋转后的矩形还可能包住没有绘制内容的角落。因此测量前先决定要量布局尺寸、变换后的边框范围，还是实际绘制范围。

`getComputedStyle()` 返回的是解析值，一些尺寸会呈现为布局后的像素值，不能把它当成原始 CSS 文本，也不能只凭名字认定它永远返回规范定义的计算值。

## 遇到尺寸不对，按这五个问题检查

1. **是什么盒子？** 普通块盒，还是行内盒、图片、Flex/Grid 项？当前属性是否适用？
2. **宽度相对于谁？** 百分比参照哪个包含块？auto 在当前布局里怎样分配空间？
3. **width 量到哪里？** content-box 量内容；border-box 包含 padding 和 border，都不含 margin。
4. **还有什么条件？** min/max 约束、外边距折叠、不可断行内容和滚动条都会影响结果。
5. **我量的是什么？** 区分布局宽度、边框范围与内容溢出，先用 DevTools 查看每一层。

下一章从“块为什么上下排、文字为什么能同行”开始，学习 [CSS 显示类型与普通文档流](./css-normal-flow.md)，再把行盒、BFC 和 IFC 与这些尺寸联系起来。

参考：[W3C：普通块盒的宽度计算](https://www.w3.org/TR/CSS2/visudet.html#blockwidth)、[W3C：盒模型与百分比内外边距](https://www.w3.org/TR/CSS2/box.html)、[MDN：DOM 尺寸测量的区别](https://developer.mozilla.org/en-US/docs/Web/API/CSS_Object_Model/Determining_the_dimensions_of_elements)。
