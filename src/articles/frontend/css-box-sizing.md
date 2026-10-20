---
title: CSS盒模型与尺寸计算
icon: code
---

# CSS盒模型与尺寸计算

写了 `width: 240px`，为什么量出来却是 `276px`？关键是：**CSS 的 `width` 不一定量整个盒子，它量哪一层由 `box-sizing` 决定。**

## 先认清盒子的四层

每个元素的盒子从里到外是内容区、内边距、边框、外边距：

1. **内容区（content）**：文字、图片等内容所在的区域。
2. **内边距（padding）**：内容与边框之间的留白。
3. **边框（border）**：围住内容和内边距的边线。
4. **外边距（margin）**：边框外侧与其他盒子之间的距离。

背景通常画在内容区和内边距下方；margin 是盒子外的间隔，不属于背景区域。下面讨论 `width` 时，先看内容区、padding 和 border；margin 要另外计算。

![盒子的四层结构及背景覆盖范围](./assets/css-layout/box-model-layers.svg)

![content-box 与 border-box 的 width 计量边界对比](./assets/css-layout/box-sizing-comparison.png)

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

改变 padding 或 border 时，边框盒仍按 `240px` 计算，变化由内容区吸收。**border-box 不把 margin 算进 width**，它只把 padding 和 border 纳入 `width`。

### 在线实验：拖动数值，自己算一次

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

function update() {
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
    `声明的 width ${style.width}（${style.boxSizing}）`;
}

[mode, width, padding, border].forEach((control) => {
  control.addEventListener('input', update);
  control.addEventListener('change', update);
});

update();
```

:::

先保持默认数值观察：`content-box` 的边框盒是 `276px`；切到 `border-box` 后，边框盒变成 `240px`，内容区变成 `204px`。接着拖动 padding：前者边框盒变宽，后者内容区变窄。margin 没放进这个计算，因为它在边框盒外面。

## 为什么 `width: 100%` 会溢出

假设父元素内容区宽 `300px`，子元素使用默认的 `content-box`：

```css
.parent {
  width: 300px;
}

.child {
  width: 100%;
  padding: 20px;
  border: 2px solid;
}
```

`100%` 先让子元素的**内容区**达到 `300px`，随后再加左右 padding 和 border：

```text
子元素边框盒 = 300 + 20 × 2 + 2 × 2 = 344px
超出父元素内容区 = 344 - 300 = 44px
```

![content-box 下子元素 width 100% 如何超出父容器](./assets/css-layout/width-100-overflow.svg)

可以将子元素改成 `box-sizing: border-box`，也可以不写 `width: 100%`，让普通块元素使用默认的 `width: auto`。在普通流中，`auto` 会结合可用空间以及 margin、padding、border 计算内容宽度，让盒子适应可用宽度；它不是先把内容设成 `100%` 再额外加边框。Flex、Grid 等布局还有各自的尺寸分配规则，遇到溢出时也要检查布局本身。

![普通块元素的 width auto 与 width 100% 对比](./assets/css-layout/width-auto-vs-100.svg)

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

## `width` 不是所有情况下的最终尺寸

`width` 给出尺寸意图，最终使用尺寸还受约束和布局影响。例如：

```css
.content {
  width: 600px;
  max-width: 100%;
  margin-inline: auto;
}
```

父区域不足 `600px` 时，`max-width` 限制宽度，避免内容盒按固定宽度继续扩张。反过来，`min-width` 会设定下限；若写 `width: 100px; min-width: 200px`，最终宽度不会小于 `200px`。所以遇到尺寸不对，还要一起检查 `min-width`、`max-width` 以及 Flex/Grid 的最小尺寸行为。

高度也有自己的计算规则：普通流中的 `height: 100%` 通常需要父元素有可确定的高度作为参照；父元素高度仅由内容撑开时，不能把它理解为“跟随父元素最终高度”。不要将宽度的百分比计算过程直接套到高度上。

## 浏览器工具里看到的尺寸是什么

不同接口会量不同区域，因此数字可能不同：

| 读取方式 | 大致包含 | 不包含或注意点 |
| --- | --- | --- |
| DevTools 盒模型图 | content、padding、border、margin 分层 | 适合确认每一层的值 |
| `clientWidth` | 内容区与 padding | 不含 border；有滚动条时还要考虑滚动条占用 |
| `offsetWidth` | padding 与 border 在内的布局宽度 | 不含 margin；通常取整数 |
| `getBoundingClientRect().width` | 变换后的可视边框矩形 | 可能是小数；`transform: scale()` 会影响它 |

例如 `transform: scale(1.2)` 会让元素看起来更宽，但不会按比例改变它在正常布局中的占位。`getBoundingClientRect()` 读可视矩形，`offsetWidth` 读布局尺寸；测量前先确认要回答的问题是“布局占多宽”还是“屏幕上看起来多宽”。

## 记住这三个问题

遇到尺寸不符合预期时，按顺序问：

1. 我读到的 `width` 是内容区宽度，还是边框盒宽度？看 `box-sizing`。
2. padding、border、margin 分别在哪一层？先只把 padding 和 border 加入边框盒计算。
3. 我用什么方式测量？DevTools、`offsetWidth` 和 `getBoundingClientRect()` 观察的对象不完全一样。

只要把“声明控制的边界”和“测量看到的边界”对上，`240px` 为什么会量成 `276px`，以及 `100%` 为什么可能溢出，就能直接从公式推出结果。
