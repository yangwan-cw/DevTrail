---
title: CSS的BFC：布局边界、外边距与浮动高度
icon: code
---

# CSS的BFC：布局边界、外边距与浮动高度

“触发 BFC 就能清浮动”只描述了结果，没有解释计算规则。知道这个结论，仍然容易把 `overflow: hidden` 写成万能修复。

更值得理解的是：**浏览器怎样划分布局环境，边界内的盒子怎样计算位置与高度，以及哪些影响能跨越边界。**

## BFC 是什么，为什么需要这个概念

BFC 是 **Block Formatting Context，块格式化上下文**。先把“格式化”理解为排布，把“上下文”理解为一组布局规则及其作用范围。

浏览器不是逐个元素独立计算坐标。正常流中的块盒需要按顺序排布，相邻外边距可能折叠，文字行还可能受到浮动影响。为了判断哪些盒子之间按这些规则相互作用，需要明确它们处于什么布局环境。

**BFC 是描述这种布局环境的概念，不是后来专门补出来的“清浮动开关”。** 块盒原本就参与块格式化上下文；某些元素还会为自己的内容建立新的、独立的 BFC。

一个普通 `div` 并不因为 `display: block` 就自动为内部内容建立新的 BFC。它可以只是参与已有的块布局。这里要区分“参与一个上下文”和“建立一个新上下文”。

### 用一个嵌套结构理解边界

```html
<main>
  <section class="article">
    <div class="content">正文</div>
  </section>
</main>
```

如果 `.article` 没有建立独立 BFC，不能仅凭 HTML 多嵌套了一层，就认定内部浮动和外边距已被隔离。

```css
.article { display: flow-root; }
```

此时 `.article` 为内容建立独立 BFC。它自己如何摆放仍由外部布局决定；内部的部分浮动与外边距关系则受这条新边界约束。

“独立”不等于彻底隔离 CSS。子元素仍可继承文字颜色，选择器仍可匹配它，内容仍可能溢出。BFC 不是样式作用域、层叠上下文，也不是定位包含块。

## 哪些写法会建立 BFC

| 常见条件 | 需要一起考虑的影响 |
| --- | --- |
| 根元素 | 提供根级布局环境 |
| `display: flow-root` | 直接表达建立独立块格式化上下文的意图 |
| `float: left / right` | 元素自身浮动，内部建立 BFC；外部排列也改变 |
| `position: absolute / fixed` | 元素脱离正常流，内部建立 BFC |
| `display: inline-block` | 外部参与行内级排列，内部建立 BFC |
| `overflow: hidden / auto / scroll` 的普通块容器 | 建立 BFC，同时引入裁切或滚动相关行为 |
| 表格单元格等 | 还受表格布局规则约束 |

不要为了一个副作用，随意改变元素原有布局方式。给容器加 `float` 虽可建立 BFC，但也让整个容器参与浮动；给容器加绝对定位也会改变外部排布。

`position: relative` 不建立 BFC。`overflow: clip` 单独使用也不建立 BFC，不能简单记成“overflow 只要不是 visible 都行”。Flex 和 Grid 容器有自己的布局上下文，不能把所有独立布局环境都叫 BFC。

## 问题一：为什么父容器包不住浮动

```css
.container { border: 2px solid #176b5b; }
.item { float: left; width: 120px; height: 100px; }
```

父容器高度是 `auto`，但它没有建立独立 BFC。只有浮动子元素时，普通内容高度可能为 0，边框看起来压成一条线。

建立独立 BFC 后，自动高度计算会把**参与这个 BFC 的相关浮动后代的底部外边缘**纳入考虑。当浮动延伸得更低，容器高度相应增加。

```css
.container { display: flow-root; }
```

推导顺序是：父容器建立新 BFC → 使用对应的自动高度计算规则 → 相关浮动被纳入高度 → 背景和边框延伸到内容底部。不是因为子元素的 `float` 被移除了。

### 为什么固定高度不能自动变大

```css
.container { display: flow-root; height: 40px; }
.item { float: left; height: 100px; }
```

这里父容器被明确要求使用 40px 高度，建立 BFC 不会替你把 `height` 改为 `auto`。浮动仍可超过它。

因此这个方案有两个重要前提：**父容器建立独立 BFC，且依赖自动高度计算。** 不要把“BFC 可以包含浮动”扩展成任何高度设置都会自动容纳内容。

### 为什么它不能包住绝对定位子元素

```css
.container { display: flow-root; position: relative; }
.item { position: absolute; top: 0; height: 100px; }
```

自动高度计算仍然忽略绝对定位子元素。浮动与绝对定位都脱离正常流，但相关高度规则并不相同，不能从“同样脱离正常流”推导出“同样撑高父容器”。

![BFC自动高度对比：浮动子元素使容器延伸，绝对定位子元素仍从高度很小的容器中溢出](./assets/css-layout/bfc-height.png)

两边父容器都设置了 `flow-root`，差别只有子元素的布局方式。左图父容器的绿色边框包住浮动；右图绝对定位盒子还在，但边框高度没有随之增长。

**绝对定位元素自己能为内部内容建立 BFC，不代表它会作为普通内容撑高外面的父容器。** 这两个观察方向必须分开。

### 实验：浮动、绝对定位与固定高度

::: sandpack#static BFC的自动高度不是万能包裹

@file /index.html

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>BFC自动高度实验</title>
  <link rel="stylesheet" href="/style.css">
</head>
<body>
  <p><label>父容器
    <select id="context"><option value="block">普通块</option><option value="flow-root">flow-root</option><option value="hidden">overflow: hidden</option></select>
  </label></p>
  <p><label>子元素
    <select id="child"><option value="float">float: left</option><option value="absolute">position: absolute</option></select>
  </label></p>
  <p><label><input id="fixed" type="checkbox">把父容器高度固定为40px</label></p>
  <output id="result"></output>
  <div class="stage"><div class="container"><div class="item">100px高的子元素</div></div></div>
  <script src="/index.js"></script>
</body>
</html>
```

@file /style.css [active]

```css
body { margin: 16px; font: 16px/1.6 sans-serif; color: #222; }
p { margin: 0 0 8px; }
select { font: inherit; max-width: 100%; }
output { display: block; margin: 12px 0; }
.stage { display: flow-root; min-height: 160px; }
.container { position: relative; border: 2px solid #176b5b; }
.item { width: 140px; height: 100px; background: #d9eee5; }
```

@file /index.js

```js
const context = document.querySelector('#context');
const child = document.querySelector('#child');
const fixed = document.querySelector('#fixed');
const container = document.querySelector('.container');
const item = document.querySelector('.item');
const result = document.querySelector('#result');
function update() {
  container.style.display = context.value === 'flow-root' ? 'flow-root' : 'block';
  container.style.overflow = context.value === 'hidden' ? 'hidden' : 'visible';
  container.style.height = fixed.checked ? '40px' : 'auto';
  item.style.float = child.value === 'float' ? 'left' : 'none';
  item.style.position = child.value === 'absolute' ? 'absolute' : 'static';
  result.textContent = `父容器边框盒高度：${container.getBoundingClientRect().height}px`;
}
context.addEventListener('change', update);
child.addEventListener('change', update);
fixed.addEventListener('change', update);
update();
```

:::

按下面顺序验证，再自己预测其他组合：

1. 普通块 + 浮动：边框盒高度为 4px。
2. flow-root + 浮动：高度为 104px。
3. flow-root + 绝对定位：高度回到 4px。
4. flow-root + 浮动 + 固定高度：高度为 44px，子元素仍可溢出。
5. overflow: hidden + 浮动 + 固定高度：高度仍为 44px，但超出部分被裁切。

这也说明“看不到溢出”不等于“容器正确容纳了内容”。

## 问题二：为什么外边距像跑到父元素外面

普通块布局中，某些相邻的垂直外边距会折叠。折叠不是把两个值相加；两个正外边距折叠时通常取较大值，负值另有计算规则。

容易困惑的是父子外边距：父元素顶部没有边框、内边距或其他相关分隔条件时，首个正常流块子元素的上外边距可能与父元素折叠。

```html
<div class="shell">
  <p class="heading">第一段内容</p>
</div>
```

```css
.shell { background: #e8f4ef; }
.heading { margin: 30px 0 0; }
```

你想让文字离背景顶部 30px，结果却可能是背景和文字一起向下移动。背景本身不是阻止折叠的分隔条件。

```css
.shell { display: flow-root; }
```

父元素建立 BFC 后，内部内容与父元素之间的相关外边距折叠被阻断，子元素上外边距留在容器内部。

![父子外边距对比：普通块的子元素上外边距可能移到父元素外部，BFC容器内部保留这段空白](./assets/css-layout/bfc-margin.png)

左图背景从文字附近开始，空白出现在背景外；右图同样是 30px 上外边距，背景覆盖了文字上方的留白。这张图没有用父元素 padding 替代子元素 margin，改变的只是是否建立独立 BFC。

### 为什么不是“开启 BFC 后所有 margin 都不折叠”

```css
.shell { display: flow-root; }
.first { margin-bottom: 30px; }
.second { margin-top: 20px; }
```

如果两个普通块子元素仍在同一个内部 BFC，且满足相邻垂直外边距折叠条件，之间仍可能只有 30px，而不是 50px。

父元素建立 BFC 阻断的是边界处的相关折叠，不是把内部所有折叠规则删除。需要隔离两段之间的折叠时，可给其中一段增加一个建立 BFC 的包装层，让对应外边距不再通过同一边界折叠。

```html
<div class="first">第一段</div>
<div class="wrapper"><div class="second">第二段</div></div>
```

```css
.first { margin-bottom: 30px; }
.wrapper { display: flow-root; }
.second { margin-top: 20px; }
```

这里 first 到 wrapper 的外部距离，与 wrapper 内部 second 的上外边距分别计算。若需求本来就是“父元素内部留白”，直接用 `padding` 往往更清楚，不必为所有间距建立 BFC。

## 问题三：旁边的块盒为什么与浮动背景重叠

普通块盒的背景可能延伸到浮动下方，而内部文字行绕开浮动。看到文字避让，不代表整个块盒也避开了。

```css
.photo { float: left; width: 120px; margin-right: 16px; }
.summary { display: flow-root; }
```

旁边的 `.summary` 建立独立 BFC 后，其边框盒不会与同一上下文中相关浮动的外边距盒重叠。空间足够时，它可排在浮动旁；空间不够时，它可能移到下方，不保证永远双栏。

若只是为了图文环绕，不要给段落随意加 `flow-root`，因为这会改变原来的环绕关系。若目标是稳定的两栏布局，也可以直接选择 Flex。

## clearfix、BFC 与 overflow 怎么选

| 方案 | 怎样起作用 | 需要注意 |
| --- | --- | --- |
| 内部 clearfix | 清除节点下移，影响父容器正常流高度 | 节点必须放在相关容器内 |
| `display: flow-root` | 建立 BFC，自动高度纳入相关浮动 | 同时改变边界处外边距等布局行为 |
| `overflow: hidden` | 建立 BFC，同时裁切溢出 | 下拉菜单、阴影或其他内容可能被裁切 |
| `overflow: auto` | 建立 BFC，并处理溢出滚动 | 可能出现滚动条，改变滚动行为 |

没有哪一种方案在所有场景都最合适。先确定是要让后续内容下移、让父容器包住浮动，还是确实需要裁切与滚动，再选声明。

## 排查时按这个顺序问

1. 观察对象是参与已有 BFC，还是为内容建立了新的 BFC？
2. 高度依赖自动计算，还是被 `height` 固定？
3. 子元素是浮动、绝对定位，还是普通流内内容？
4. 外边距问题发生在父子边界，还是内部两个兄弟之间？
5. 修复是否同时带来了裁切、滚动或外部排列变化？

能回答这些问题，BFC 就不再是面试口诀，而是一套可以预测和验证的布局规则。
