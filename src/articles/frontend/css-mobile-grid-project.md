---
title: CSS移动适配、Grid与移动项目
icon: code
---

# CSS移动适配、Grid与移动项目

移动适配不能从“把 px 换成什么单位”开始。先问两个问题：**页面要覆盖哪些使用场景？空间变化时，内容应该重排，还是整体按比例缩放？** 这两个答案决定方案，rem、vw、Grid 只是实现它的工具。

一个商品页，标题长度、商品数量与用户字号都可能变化，通常应该优先保证内容可读；一个限定手机宽度的活动页，插画、装饰与模块比例可能更重要。两类页面不能不加区分地使用同一套“全量转换”。

## 一、先把常见方案放在同一张表里

| 路线 | 核心做法 | 常见适用场景 | 最需要注意的边界 |
| --- | --- | --- | --- |
| 内容驱动的响应式 | 流式宽度、Flex/Grid、媒体查询、最大宽度约束 | 同时覆盖手机、平板、桌面的内容站、业务系统、商品页 | 断点应由内容决定，不是照抄设备型号 |
| vw比例适配 | 按设计稿宽度，把选定尺寸转换成视口比例 | 以手机为主、设计比例明确的H5页面 | vw跟随视口，不跟随居中的页面容器；宽屏需要额外策略 |
| 动态rem比例适配 | 先让根字号随适配宽度变化，再转换尺寸 | 已采用rem规范的H5项目、存量工程与既有组件体系 | 根字号是全局约定，换算参数不一致会连锁失真 |
| 容器查询增强 | 组件根据自己所在容器的宽度切换布局 | 同一组件出现在侧栏、正文、弹窗等不同位置 | 它补充页面响应式，不替代viewport与页面级布局 |

**对没有既有技术约束的新建多端网页，这里优先选择内容驱动的响应式；只有明确需要保持设计稿比例的区域，才引入比例尺寸。** 这不是说rem或vw过时，也不是用市场占比给方案排名，而是按维护成本、内容变化和使用范围做工程选择。

可以直接按下面的顺序判断：

1. 手机、平板与桌面都要使用：先做流式布局与断点重排。
2. 仅覆盖手机H5，设计要求模块等比变化：评估vw，或沿用团队成熟的动态rem约定。
3. 项目已有rem组件库和换算规范：先保证一致，不为更换单位重写整个工程。
4. 页面够宽，但某个组件所在区域仍很窄：增加容器查询，而不是继续增加全局设备断点。

![先判断内容重排还是比例缩放，再选择页面布局和尺寸工具；容器查询负责组件所在空间](./assets/css-layout/mobile-strategies.png)

## 二、先建立正确的视口，不要禁止用户缩放

```html
<meta name="viewport" content="width=device-width, initial-scale=1">
```

移动浏览器需要合适的布局视口，否则可能按较宽的虚拟页面排布，再缩小显示。设置viewport是起点，不是适配已经完成：页面里固定1200px的盒子仍可能横向溢出。

不要用 `user-scalable=no`、`maximum-scale=1` 来掩盖尺寸问题。用户放大文字和页面是正常需求，应测试放大后的换行、按钮和内容可达性。

布局使用CSS像素，不是把手机物理分辨率直接写成页面宽度。750px设计稿可能对应375 CSS px的基准页面，也可能有别的交付约定；**先确认设计稿与CSS基准的关系，再换算**，不要只看到“750”就让viewport也变成750。

## 三、默认路线：流式布局，而不是全页面缩放

### 1. 让内容区有弹性，也有上限

```css
html { font-size: 100%; }
* { box-sizing: border-box; }
body { margin: 0; }

.page {
  width: 100%;
  max-width: 60rem;
  margin-inline: auto;
  padding-inline: 1rem;
}
```

小屏用可用宽度，大屏到上限后居中。这里的rem是**排版尺度**，根字号没有随视口缩放；它和后面“把根字号设成视口十分之一”的rem方案不是同一个约定。

文字可以继续使用rem，布局主要使用百分比、fr、弹性剩余空间和内容约束。不需要先把所有px全部消灭，才能叫响应式。

### 2. 用断点切换结构，不只修改字号

```css
.catalog {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1.5rem;
}

@media (min-width: 48rem) {
  .catalog {
    grid-template-columns: 12rem minmax(0, 1fr);
  }
}
```

窄屏筛选区与结果区上下排列，足够宽后才并排。48rem只是示例，应由侧栏、正文最小可读宽度和间距总成本推出来，不是固定代表某一类设备。

等比缩放只让元素一起变小；结构响应式可以把侧栏移到上方、减少列数、将复杂操作改为更合适的组织方式。**空间不够时，改变排列往往比继续缩小内容更有价值。**

### 3. 不同尺寸各用合适的参照

| 内容 | 常见选择 | 为什么 |
| --- | --- | --- |
| 正文字号、排版间距 | rem/em，并保持合理根字号 | 保留文字尺度和局部联动关系 |
| 页面宽度 | 百分比加max-width | 随可用空间收缩，宽屏不过度拉伸 |
| 列宽与剩余空间 | fr、Flex | 由布局系统分配，而非逐项算百分比 |
| 图片宽高比例 | width:100%加aspect-ratio | 容器变化时仍保持约定比例 |
| 边框 | 按视觉规范保留CSS px等合适值 | 不必与整页几何尺寸一起放大 |
| 确实要跟视口等比变化的区域 | vw或有上限的比例值 | 仅用于需要这种关系的尺寸 |

这里不采用正文随视口连续放大的做法。文字是否好读不能只由屏幕宽度推导；页面缩放、用户字号与内容长度都需要单独验证。

## 四、vw路线：直接表达设计稿比例

假设设计稿基准宽度为375，某个模块设计宽度为75：

```text
目标vw值 = 设计尺寸 / 设计稿基准宽度 × 100
75 / 375 × 100 = 20vw
```

```css
.promotion-image { width: 20vw; }
```

在375 CSS px视口中它为75px，在414px视口中约为82.8px。它不是“所有手机都显示75px”，而是在不同宽度下维持同一视口比例。

### 为什么加了max-width，里面的vw仍继续变大

```css
.h5-page { max-width: 540px; margin-inline: auto; }
.promotion-image { width: 20vw; }
```

当视口为1200px时，页面停在540px，20vw却仍是240px。**限制父容器不会改变vw的参照对象。** 若设计想按最大540px继续保持原比例，这个模块的上限应为 `75 / 375 × 540 = 108px`：

```css
.promotion-image { width: min(20vw, 108px); }
```

这只修正了一个尺寸。其他比例尺寸同样需要匹配的上限，不能只修width，却让padding、图片高度继续增长。若整套H5都需要统一按最大内容宽度封顶，可采用统一封顶的rem基准，或在明确容器模型后使用容器相对尺寸；不要到处散落互不一致的补丁。

### 转换插件只做算术，不替你选方案

下面是PostCSS配置片段，需先安装对应插件并接入项目已有构建配置；不是将这段放进浏览器就能执行。

```js
import pxToViewport from 'postcss-px-to-viewport';

export default {
  plugins: [
    pxToViewport({
      viewportWidth: 375,
      unitPrecision: 5,
      viewportUnit: 'vw',
      fontViewportUnit: 'vw',
      propList: ['width', 'height', 'padding*', 'margin*', 'gap'],
      minPixelValue: 1,
      mediaQuery: false,
      exclude: /node_modules/,
    }),
  ],
};
```

这里刻意只转换选定的布局属性，不转换font-size和边框；`fontViewportUnit` 本身不是“禁止字号转换”的开关，真正的范围由propList等配置共同决定。插件名称、版本与分支的选项可能不同，应按实际安装包确认，不要混用多个教程中的配置。

组件库的设计基准也未必与业务稿相同。不能把第三方样式按375一律再转换，更不能把已经是rem/vw的产物二次当设计稿px处理。

## 五、动态rem路线：多一层统一的尺寸基准

rem本身只依赖根字号，并不会自动适配手机。比例适配需要先让根字号随适配宽度变化。

约定页面宽度等于10rem，375px基准下根字号为37.5px，那么75px设计尺寸就是2rem：

```css
/* 独立H5的比例约定，不与前面的排版rem约定直接混用。 */
html { font-size: min(10vw, 54px); }
body { margin: 0; font-size: 16px; }
.h5-page { width: 100%; max-width: 540px; margin-inline: auto; }
.promotion-image { width: 2rem; }
```

375px视口下2rem为75px；414px下约为82.8px；达到540px后根字号停在54px，2rem也停在108px。**页面宽度和根字号一起封顶**，才能维持同一套换算关系。

这段为说明几何比例使用固定body字号，不能据此承诺文字无障碍已经解决。若项目使用这种全局根字号，排版、字号放大与第三方rem组件必须另有一致约定；不适合将它直接粘进现有内容站的全局样式。

### CSS控制与脚本控制，都能驱动根字号

已有工程也可能使用脚本：

```js
function updateRootSize() {
  const width = Math.min(document.documentElement.clientWidth, 540);
  document.documentElement.style.fontSize = `${width / 10}px`;
}
updateRootSize();
window.addEventListener('resize', updateRootSize);
```

脚本应按项目生命周期清理监听，并处理首屏执行时机。只有需要额外运行时规则或已有兼容约束时，才有理由保留脚本，不必为了rem特地增加一段resize逻辑。

lib-flexible是这种适配历史中的常见方案之一，维护既有项目时要理解它的实际版本与配套约定；新项目不能只因“以前大家这么做”就同时引入动态根字号、缩放viewport和另一套vw转换。

PostCSS换算仍需与根字号对应：

```js
import pxtorem from 'postcss-pxtorem';

export default {
  plugins: [
    pxtorem({
      rootValue: 37.5,
      unitPrecision: 5,
      propList: ['width', 'height', 'padding*', 'margin*', 'gap'],
      minPixelValue: 2,
      mediaQuery: false,
      exclude: /node_modules/,
    }),
  ],
};
```

rootValue决定**构建时如何除**，根字号决定**浏览器运行时如何乘**。375稿按37.5转换、运行时却按“宽度/7.5”设根字号，结果自然不同。构建配置不会自动替你写好运行时html样式。

### vw与动态rem究竟差在哪

根字号恰为10vw且没有封顶时，2rem与20vw的几何结果相同。主要差别是控制链路：vw直接随视口；rem通过根字号统一控制，可统一封顶，却会影响所有依赖根字号的样式。

如果根字号只在375与414两个断点写成固定值，中间就只是阶梯变化，不是连续适配。没有哪一个单位天然更“高清”，图片清晰度、DPR和几何尺寸应分开处理。

### 实验一：内容封顶之后，尺寸跟谁变化

::: sandpack#static vw与封顶rem的对照

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>比例适配与宽度上限</title>
<style>
* { box-sizing: border-box; }
html { font-size: min(10vw, 54px); }
body { margin: 0; font: 16px/1.6 sans-serif; }
main { width: 100%; max-width: 540px; margin-inline: auto; padding: 16px; }
.sample { height: 40px; margin-block: 12px; padding: 6px; }
#raw { width: 20vw; background: #dcecf8; }
#capped { width: 2rem; background: #d7eddf; }
output { display: block; white-space: pre-wrap; overflow-wrap: anywhere; }
</style>
<main><p>同一375基准下的75px设计尺寸</p>
<div id="raw" class="sample">20vw</div><div id="capped" class="sample">2rem</div><output id="result"></output></main>
<script type="module">
function measure() {
  const width = id => document.querySelector(id).getBoundingClientRect().width.toFixed(1);
  document.querySelector('#result').textContent = '视口：' + innerWidth + 'px\n内容上限：540px\n20vw：' + width('#raw') + 'px\n封顶2rem：' + width('#capped') + 'px';
}
addEventListener('resize', measure); measure();
</script></html>
```

:::

375px与414px时两个区域一样宽，超过540px后才出现差别。这个例子用于看清参照对象，不代表正文也应该按这个根字号等比缩放。

## 六、Grid解决排列，不负责决定适配策略

把商品列表写成Grid，不会自动决定该显示两列还是四列，也不会自动处理安全区。Grid的职责是管理行列轨道，移动适配的职责是决定不同空间下的内容规则。

### 固定列数加断点：产品要求明确时更直接

```css
.products {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
}
@media (min-width: 48rem) {
  .products { grid-template-columns: repeat(4, minmax(0, 1fr)); }
}
.product { min-width: 0; }
.product-title { overflow-wrap: anywhere; }
```

如果需求就是“窄屏两列，足够宽后四列”，应把规则写清楚，不必强行追求没有媒体查询。fr分配的是扣除gap等成本后的剩余空间，`minmax(0,1fr)`允许轨道收缩，但宽图片、长文本和内部固定宽度仍要分别处理。

### 自动列数：卡片最小宽度比设备断点更重要时

```css
.products {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr));
  gap: 0.75rem;
}
```

浏览器按可用宽度容纳尽可能多的列。`min(100%,10rem)`避免容器本身比10rem还窄时，最小轨道直接超出它。

auto-fit会折叠空轨道，让已有项目继续分配空间；auto-fill倾向保留可容纳的轨道。只有少量商品时，两者可能出现明显不同。若不希望一件商品铺满整行，需要单独限制列宽或选择保留轨道的策略。

Flex更适合导航、工具条等一维排列；Grid更适合跨行对齐的商品矩阵。两者可以在一个页面里协作，不是必须只选一个。

## 七、组件适配：为什么还需要容器查询

同一个商品组件在桌面正文里有500px宽，在侧栏里只有220px。此时屏幕宽度一样，组件却需要不同布局，媒体查询无法只凭viewport区分这两个位置。

```css
.product-slot { container-type: inline-size; }
.product-summary { display: block; }

@container (min-width: 28rem) {
  .product-summary {
    display: grid;
    grid-template-columns: 8rem minmax(0, 1fr);
    gap: 1rem;
  }
}
```

查询容器设在外层，内部组件根据这个容器的空间改变排列；不是让一个元素用自己查询出的尺寸反过来任意决定自身大小。需结合项目目标浏览器与WebView确认支持范围，基础单列布局应在增强规则不可用时仍可阅读。

容器查询不是替换所有媒体查询：页面整体结构看viewport，组件内部结构看容器，这样职责更清楚。

## 八、移动项目还要处理高度、安全区和覆盖

### 1. 100vh不一定等于此刻可见高度

手机浏览器地址栏展开与收起会改变可用空间。需要尽量稳定、适合较小可见区域时可以评估svh；需要跟随动态视口变化时可以评估dvh。它们解决高度参照问题，不改变前面宽度适配策略。

```css
.screen {
  min-height: 100vh;
  min-height: 100dvh;
}
```

旧环境保留前一条回退，支持dvh时覆盖。这里使用min-height让内容仍能增长，不把长页面锁死在一屏内。dvh可能随浏览器界面变化而更新，也不是所有键盘遮挡问题的自动解法，仍需真机验证焦点与可见区域。

### 2. 固定底栏要预留安全区与内容空间

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
```

```css
:root { --tabbar-height: 3.5rem; }
.page {
  padding-bottom: calc(var(--tabbar-height) + env(safe-area-inset-bottom, 0px) + 1rem);
}
.tabbar {
  position: fixed;
  inset-inline: 0;
  bottom: 0;
  width: 100%;
  max-width: 60rem;
  margin-inline: auto;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  padding-bottom: env(safe-area-inset-bottom, 0px);
  background: white;
}
.tabbar a {
  min-height: var(--tabbar-height);
  display: grid;
  place-items: center;
}
```

内容区预留“操作区高度+安全区”，底栏自己也加入安全区padding。否则最后一项可能被挡住，或者底部操作贴到系统手势区域。

env的默认值处理不支持该变量的情况，不意味着普通浏览器一定出现非零安全区。横屏还应考虑左右安全区，不能只在竖屏截图里观察底部。

如果标签可能换成多行，预留的固定高度也要随之验证。更复杂的动态底栏可考虑让它参与页面网格流布局，或可靠测量实际高度；不要让保留空间只存在于一个过时常量里。

## 九、把默认方案落成一个可用页面

下面使用正常排版rem、两列/四列Grid、流式内容区与移动底栏，没有引入动态根字号或px转换插件。书封作为本地插图数据嵌入，不依赖外部图片服务。

### 实验二：完整商品列表

::: sandpack#static 内容重排的移动商品页

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN">
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>前端书架</title>
<style>
* { box-sizing: border-box; }
html { font-size: 100%; scroll-padding-bottom: 6rem; }
body { margin: 0; font: 1rem/1.6 sans-serif; color: #24332c; background: #f4f6f5; }
:root { --bar-height: 3.5rem; }
.page { width: 100%; max-width: 60rem; margin-inline: auto; padding: 1rem 1rem calc(var(--bar-height) + env(safe-area-inset-bottom, 0px) + 1rem); }
header { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 1rem; }
h1 { margin: 0; font-size: 1.5rem; }
select { font: inherit; max-width: 100%; }
.products { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem; padding: 0; margin: 0; list-style: none; }
.product { min-width: 0; display: flex; flex-direction: column; padding: 0.75rem; border: 1px solid #d5dfd9; border-radius: 6px; background: white; }
.cover { display: block; width: 100%; height: auto; aspect-ratio: 4 / 3; object-fit: contain; background: #edf3ef; }
.product h2 { font-size: 0.9375rem; margin: 0.75rem 0; overflow-wrap: anywhere; }
.price { color: #ad283a; margin: auto 0 0.75rem; font-weight: bold; }
button { min-height: 2.75rem; padding: 0.5rem; width: 100%; font: inherit; background: #23784f; color: white; border: 0; border-radius: 4px; overflow-wrap: anywhere; }
button:focus-visible, a:focus-visible, select:focus-visible { outline: 3px solid #2178b5; outline-offset: 3px; }
.tabbar { position: fixed; inset-inline: 0; bottom: 0; display: grid; grid-template-columns: repeat(3, minmax(0,1fr)); width: 100%; max-width: 60rem; margin-inline: auto; padding-bottom: env(safe-area-inset-bottom, 0px); border-top: 1px solid #c8d8ce; background: white; }
.tabbar a { display: flex; flex-wrap: wrap; align-items: center; align-content: center; justify-content: center; gap: 0 0.25rem; min-height: var(--bar-height); padding: 0.5rem; color: #285b40; text-decoration: none; }
output { display: block; margin-top: 1rem; overflow-wrap: anywhere; }
@media (min-width: 48rem) {
  .products { grid-template-columns: repeat(4, minmax(0,1fr)); }
  .tabbar { display: none; }
  .page { padding-bottom: 1rem; }
}
</style>
<main class="page" id="books">
  <header><h1>前端书架</h1><label>分类 <select id="category"><option value="all">全部</option><option value="css">CSS</option><option value="js">JavaScript</option></select></label></header>
  <ul class="products" id="products"></ul>
  <output id="result" aria-live="polite"></output>
</main>
<nav class="tabbar" aria-label="底部导航"><a href="#books">书架</a><a href="#category">分类</a><a href="#result">已选 <span id="count">0</span></a></nav>
<script type="module">
const books = [
  { id: 'a', category: 'css', name: 'CSS布局与移动适配', price: 3900, color: '#25704d', cover: 'CSS' },
  { id: 'b', category: 'js', name: 'JavaScript异步与事件循环', price: 4900, color: '#306f9e', cover: 'JS' },
  { id: 'c', category: 'css', name: 'Grid组件设计：从内容约束到响应式重排', price: 4500, color: '#8c4b58', cover: 'GRID' },
  { id: 'd', category: 'js', name: '对象原型与函数实践', price: 4200, color: '#756122', cover: 'CODE' },
];
const selected = new Set();
const list = document.querySelector('#products');
function cover(book) {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="0 0 320 240"><rect width="320" height="240" fill="#edf3ef"/><rect x="83" y="25" width="154" height="190" rx="3" fill="' + book.color + '"/><path d="M98 25v190" stroke="#ffffff" stroke-opacity=".3" stroke-width="2"/><text x="165" y="119" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="27" fill="white">' + book.cover + '</text><path d="M120 151h90M120 163h60" stroke="white" stroke-width="3"/></svg>';
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
function render() {
  const category = document.querySelector('#category').value;
  list.replaceChildren();
  for (const book of books.filter(book => category === 'all' || book.category === category)) {
    const item = document.createElement('li'); item.className = 'product';
    const image = document.createElement('img'); image.className = 'cover'; image.src = cover(book); image.alt = book.name + '示意封面'; image.width = 320; image.height = 240;
    const title = document.createElement('h2'); title.textContent = book.name;
    const price = document.createElement('p'); price.className = 'price'; price.textContent = '¥' + (book.price / 100).toFixed(2);
    const button = document.createElement('button'); button.type = 'button'; button.dataset.id = book.id;
    button.textContent = selected.has(book.id) ? '已选' : '加入书单'; button.disabled = selected.has(book.id);
    item.append(image, title, price, button); list.append(item);
  }
  document.querySelector('#count').textContent = selected.size;
  document.querySelector('#result').textContent = '当前商品：' + list.children.length + '件；已选：' + selected.size + '本';
}
list.addEventListener('click', event => {
  const button = event.target.closest('button[data-id]');
  if (!button || !list.contains(button)) return;
  selected.add(button.dataset.id);
  button.textContent = '已选'; button.disabled = true;
  document.querySelector('#count').textContent = selected.size;
  document.querySelector('#result').textContent = '当前商品：' + list.children.length + '件；已选：' + selected.size + '本';
});
document.querySelector('#category').addEventListener('change', render); render();
</script></html>
```

:::

窄屏两列、宽屏四列，标题自己换行，不要求每一条商品文案长度相同。卡片用纵向Flex把价格和操作区推到底部，整组商品则由Grid对齐。分类变化不丢失已选状态，因为状态在Set里，不是靠按钮文字反推。

这个示例不包含支付与真实商品请求，专门呈现适配和状态组织。两列不意味着可以无限缩窄：若目标视口或文字放大后已经无法容纳，应增加单列降级，而不是截断重要信息。

## 十、把适配规则写成团队约定

一个移动项目至少应明确：

1. 设计稿基准宽度及与CSS像素的关系。
2. 哪些区域内容重排，哪些区域保持几何比例。
3. 根字号是排版基准还是比例基准，是否存在宽度上限。
4. 哪些属性允许自动换算，第三方样式是否排除。
5. 图片比例、长文本、底栏高度和安全区如何处理。
6. 目标浏览器与WebView范围，以及新能力的回退方式。

样式文件可按reset、公共变量、商品列表、底栏等职责组织；使用Less/Sass也不会改变适配数学。团队规范的价值是让设计、构建与运行时使用同一套约定，而不是规定“全项目只能有一种单位”。

## 十一、验收看连续变化，也看内容变化

先检查320、375、414等常见窄屏宽度，再检查平板、横屏、桌面及断点前后一两个像素；这些是测试样本，不是只支持这些尺寸。连续拖动时，不能出现某一段宽度意外溢出。

再检查长标题、英文长词、只有一件商品、空列表、图片失败、200%文字或页面缩放、键盘打开和底栏遮挡。安全区和浏览器工具栏变化需要真机补测，桌面模拟器不能替代所有移动环境。

**最终选择可以概括为：普通多端页面优先内容重排，明确的手机H5比例区域按约定缩放，存量rem工程保持一致，复用组件按容器增强。Grid参与实现这些规则，但不替你决定规则。**
