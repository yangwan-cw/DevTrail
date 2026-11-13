---
title: CSS定位与浮动：从布局需求理解规则
icon: code
---

# CSS定位与浮动：从布局需求理解规则

同样是“把元素放到左边”，浮动、定位和 Flex 解决的并不是同一个问题。选择布局方式前，先问：内容要环绕它、与它排成一行，还是覆盖在另一个区域上？

本章用图文环绕、商品角标和容器高度三个场景，解释规则为什么存在，再用实验检验。

## 为什么需要浮动：让文字围绕图片

假设文章开头有张配图，要求图片在左侧，前几行文字在右侧，文字超过图片高度后恢复整行宽度。这种效果与报纸中的图文排版类似。

普通块布局里，图片独占一行会让文字从下一行开始；把图片放在行内，通常只会让它作为一个较大的行内内容参与当前行。两者都不是“多行文字沿图片边缘环绕”。

**浮动的核心用途，就是让一个盒子移到一侧，并让附近的行内内容避开它。** `float: left` 不只是改横坐标，它会改变后续行盒可用的空间。

![普通布局与浮动对比：浮动图片旁的文字行变窄，图片下方恢复完整行宽](./assets/css-layout/float-wrap.png)

图中绿色区域是图片盒子，浅色区域是段落。右图图片旁边的文字行变短，超过图片底部又占满整行。**发生避让的是行盒，不是把整个段落永久压成一个窄列。**

```html
<article class="story">
  <img class="photo" src="./images/photo.jpg" alt="文章配图">
  <p>这里放足够长的正文，观察文字在图片右侧排布，并在图片下方恢复完整行宽。</p>
</article>
```

```css
.photo {
  float: left;
  width: 120px;
  height: 100px;
  margin: 0 16px 8px 0;
}
```

右外边距负责图文留白，下外边距影响文字何时恢复行宽。不必再给段落写固定的 `margin-left`，否则图片下方的文字也会持续缩进。

### 为什么旧页面用浮动排多列

多个浮动盒子可以在同一行向一侧排列，空间不足时向下寻找位置。因此在 Flex 普及之前，导航、商品列表和左右栏常用浮动实现。

但这种做法利用的是浮动排列规则，不是专门的空间分配机制。列宽、换行和父容器高度都要额外管理。图文环绕仍适合浮动；常规导航或工具栏排列，通常用 Flex 更直接。

### 脱离正常流，不等于没有任何影响

浮动元素不按普通块盒的方式占据正常流位置，但仍会影响附近文字的行盒。绝对定位也脱离正常流，却不会像浮动那样让文字绕开。

**“脱离正常流”描述的是如何参与布局，不是说元素从页面和所有计算中消失了。**

## 为什么出现父容器高度塌陷

“高度塌陷”是现象的俗称，不是浏览器把高度算错。

```html
<div class="gallery">
  <div class="tile">浮动内容</div>
</div>
<p class="next">下一段内容</p>
```

```css
.gallery { border: 2px solid #176b5b; }
.tile { float: left; width: 120px; height: 100px; }
```

`.gallery` 没写高度，依赖自动高度计算，也没有建立独立 BFC。浮动子元素没有作为普通流内块盒撑开它，容器内容高度可能为 0。上下边框还有 4px，不代表它包住了 100px 高的内容。

若里面还有普通正文，父容器不一定为 0，但仍可能只按正文高度结束，让浮动图片从底部露出去。背景、边框和后续模块于是出现错位。

把父容器高度写死为 100px，只是掩盖当前现象。内容变化后就可能不够。真正需要的是让布局规则知道容器应该延伸到哪里。

## 清浮动到底清除什么

“清浮动”不是把前面的 `float` 改回 `none`。`clear` 控制的是**当前盒子是否允许紧挨此前的相关浮动**。

```css
.next { clear: both; }
```

这让 `.next` 避开左右两侧相关的先前浮动，出现在它们下方。浮动盒子还是浮动盒子；父容器不会仅因为外面的段落下移就自动变高。

![clear在容器外与容器内的对比：两者让后续内容下移，但内部清除节点才使父容器边框延伸](./assets/css-layout/clear-placement.png)

左图清除节点在容器外，段落下移了，绿色边框仍很矮。右图节点位于容器内部、浮动内容之后，它的正常流位置被推到浮动底部，父容器自动高度随之延伸。

**要影响哪个父容器的自动高度，就让清除节点参与那个容器内部的正常流。** `clear` 也不是全页面扫描所有浮动，它与当前格式化上下文中的浮动有关。

### 为什么用 ::after，而不是空 div

可以在容器末尾放一个空块并设置 `clear: both`。但这个节点没有实际内容，只服务布局。使用 `::after`，可以保持 HTML 更干净：

```css
.clearfix::after {
  content: "";
  display: block;
  clear: both;
}
```

`content` 生成伪元素，`display: block` 让它作为块盒参与排布，`clear: both` 让它避开两侧先前浮动。空内容通常不需要额外写 `height: 0`。

将 `.clearfix` 加到需要包住浮动的父容器上，而不是浮动元素自己身上。

### 实验：段落下移与父容器变高

先运行“不处理”，再切换两种方案，同时观察数值与边框。

::: sandpack#static 浮动与清除节点的位置

@file /index.html

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>浮动高度实验</title>
  <link rel="stylesheet" href="/style.css">
</head>
<body>
  <label>处理方式
    <select id="mode">
      <option value="none">不处理</option>
      <option value="outside">只让后续段落 clear</option>
      <option value="inside">父容器内部 ::after 清除</option>
    </select>
  </label>
  <output id="result"></output>
  <div class="stage">
    <div class="gallery"><div class="tile">浮动盒子 · 100px</div></div>
    <p class="next">后续段落</p>
  </div>
  <script src="/index.js"></script>
</body>
</html>
```

@file /style.css [active]

```css
body { margin: 16px; font: 16px/1.6 sans-serif; color: #222; }
select { max-width: 100%; font: inherit; }
output { display: block; margin: 12px 0; }
.stage { display: flow-root; min-height: 180px; }
.gallery { border: 2px solid #176b5b; }
.tile { float: left; width: 150px; height: 100px; background: #d9eee5; }
.next { margin: 0; background: #f7e6b5; }
body[data-mode="outside"] .next { clear: both; }
body[data-mode="inside"] .gallery::after {
  content: "";
  display: block;
  clear: both;
}
```

@file /index.js

```js
const mode = document.querySelector('#mode');
const gallery = document.querySelector('.gallery');
const result = document.querySelector('#result');
function update() {
  document.body.dataset.mode = mode.value;
  result.textContent = `父容器边框盒高度：${gallery.getBoundingClientRect().height}px`;
}
mode.addEventListener('change', update);
update();
```

:::

前两种方式的父容器边框盒高度均为 4px，第三种为 104px。外层 `.stage` 建立 BFC，是为了让局部实验不影响周围内容；它不替内部 `.gallery` 自动包住浮动。

## relative 为什么不会把后面的元素推开

相对定位先参与正常布局，再按偏移改变呈现位置。它原有布局占位仍保留；后续盒子不会按偏移后的新位置重新排布。

绝对定位则不保留同样的正常流占位。因此“向下移动 40px”在 relative 和 absolute 下会产生不同的周围布局结果。

### 实验：同样移动，普通流关系不同

::: sandpack#static 正常流占位与定位偏移

@file /index.html [active]

```html
<!DOCTYPE html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>正常流实验</title>
<style>
body { margin: 16px; font: 16px/1.6 sans-serif; }
#stage { position: relative; display: flow-root; min-height: 190px; margin-top: 12px; border: 2px solid #777; }
#first { height: 60px; background: #d9eee5; top: 40px; }
#second { height: 60px; background: #f7e6b5; }
output { display: block; }
</style>
<label>第一个元素 <select id="mode"><option>static</option><option>relative</option><option>absolute</option></select></label>
<div id="stage"><div id="first">第一个盒子</div><div id="second">第二个盒子</div></div>
<output id="result"></output>
<script type="module">
const mode = document.querySelector('#mode');
const first = document.querySelector('#first');
const second = document.querySelector('#second');
function update() {
  first.style.position = mode.value;
  const top = document.querySelector('#stage').getBoundingClientRect().top + 2;
  document.querySelector('#result').textContent = `第二个盒子相对内容顶部：${second.getBoundingClientRect().top - top}px`;
}
mode.addEventListener('change', update);
update();
</script></html>
```

:::

static 与 relative 下，第二个盒子都在 60px 位置。relative 只是把第一个盒子向下显示，可能重叠；absolute 下第二个盒子来到 0px，因为第一个盒子不再贡献原有正常流占位。

## 子绝父相：给覆盖元素稳定的定位依据

商品卡片右上角有个“新品”标签。它属于卡片，但不应该把标题向下挤。这里需要覆盖，不是环绕或横向排列。

```css
.product { position: relative; padding: 24px; border: 1px solid #176b5b; }
.tag { position: absolute; top: 8px; right: 8px; }
```

`absolute` 让标签脱离正常流，不占一行去挤标题。`top` 和 `right` 描述它与**定位包含块**边缘的距离。

普通块级祖先场景里，标签沿祖先链寻找能建立其定位包含块的祖先。`.product` 设置 `relative` 后，卡片成为定位依据；不写偏移时，卡片自己仍保留原来的正常流位置。

![定位依据对比：卡片没有定位时标签依赖外层，卡片relative时标签位于卡片右上角](./assets/css-layout/position-anchor.png)

左图标签绕过未定位的卡片，以外层为依据；右图标签回到卡片右上角。“最近”是最近的**符合条件的祖先**，不是最近的 DOM 父元素。

### 为什么不是子绝父绝

父元素 `absolute` 也能建立定位依据，但父元素自己也脱离正常流，整张卡片的布局随之变化。

“子绝父相”是常见搭配，不是语法强制。它的好处是：**子元素覆盖展示，父元素继续正常排布。** 父元素已有合适定位方式，不必为了口诀改成 `relative`。

### 包含块与 BFC 不是同一个概念

包含块回答“位置和尺寸以哪个区域计算”；BFC 回答“内部块布局按哪一组规则组织”。`relative` 可以建立绝对定位包含块，却不会因此建立 BFC，也通常不会解决浮动高度问题。

其他条件如 `transform` 也可能建立绝对定位包含块；没有符合条件的祖先时，会使用初始包含块。排查时不要只看直接父元素。

### 实验：切换父元素，观察标签与后续内容

::: sandpack#static 子绝父相与祖先链

@file /index.html

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>定位包含块实验</title>
  <link rel="stylesheet" href="/style.css">
</head>
<body>
  <label>卡片 position
    <select id="mode"><option>static</option><option>relative</option><option>absolute</option></select>
  </label>
  <output id="result"></output>
  <div class="outer">
    <article class="product">
      <h2>商品卡片</h2><p>普通内容负责撑开卡片。</p>
      <span class="tag">新品</span>
    </article>
    <p class="following">后续内容，观察它是否被卡片覆盖。</p>
  </div>
  <script src="/index.js"></script>
</body>
</html>
```

@file /style.css [active]

```css
body { margin: 16px; font: 16px/1.6 sans-serif; color: #222; }
output { display: block; margin: 12px 0; }
.outer { position: relative; border: 2px dashed #777; padding: 24px; min-height: 260px; }
.product { margin-top: 48px; padding: 24px; border: 2px solid #176b5b; background: #e8f4ef; }
.product h2 { font-size: 20px; margin: 0; }
.product p { margin: 12px 0 0; }
.tag { position: absolute; top: 8px; right: 8px; background: #b42318; color: white; padding: 2px 8px; }
.following { background: #f7e6b5; }
```

@file /index.js

```js
const mode = document.querySelector('#mode');
const product = document.querySelector('.product');
const result = document.querySelector('#result');
function update() {
  product.style.position = mode.value;
  result.textContent = mode.value === 'static'
    ? '标签以外层容器为定位依据。'
    : mode.value === 'relative'
      ? '标签以卡片为依据，卡片保留正常流位置。'
      : '标签仍以卡片为依据，但卡片自己也脱离正常流。';
}
mode.addEventListener('change', update);
update();
```

:::

## 其他定位方式也先问布局影响

| 值 | 保留正常流位置 | 重点检查 |
| --- | --- | --- |
| `static` | 是 | 默认布局，偏移属性不用于定位 |
| `relative` | 是 | 显示偏移不会给后面的元素重新腾空间 |
| `absolute` | 否 | 包含块是谁，父元素由什么内容撑高 |
| `fixed` | 否 | 通常相对视口，特定祖先可能改变包含块 |
| `sticky` | 是 | 滚动容器、偏移阈值与可用滚动距离 |

```css
.section-heading { position: sticky; top: 0; background: white; }
.overlay { position: absolute; left: 16px; right: 16px; top: 16px; }
```

`sticky` 不是写上就会吸顶，祖先滚动行为和空间都会影响结果。绝对定位元素同时设置左右偏移，且宽度为 `auto` 时，可在合适条件下占据中间可用区域；`auto` 不是固定的 0。

## z-index 为什么越写越大也没用

```css
.panel { position: relative; z-index: 1; }
.panel .dialog { position: absolute; z-index: 999; }
.toolbar { position: relative; z-index: 2; }
```

假设 `.panel` 与 `.toolbar` 在同一个父级层叠上下文里，父级先比较它们自身。`.dialog` 的 999 只参与 `.panel` 内部排列，不能跳出父级直接压过 `.toolbar`。

定位包含块与层叠上下文也不能混为一谈。单写 `relative`，`z-index` 仍为 `auto`，不等于一定创建了层叠上下文。

## 用三个问题选择方案

1. 需要文字绕图，并在图下方恢复行宽吗？考虑浮动。
2. 需要标签覆盖卡片，而卡片继续正常排布吗？考虑子绝父相。
3. 需要容器包住浮动吗？分析内部 clearfix 或 [BFC 的自动高度规则](./css-bfc.md)，不要先写死高度。
