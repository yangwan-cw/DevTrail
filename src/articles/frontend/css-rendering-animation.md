---
title: CSS渲染与动画性能：从变化路径到实际测量
icon: code
---

# CSS渲染与动画性能：从变化路径到实际测量

“用 transform 就快”是一个不完整的结论。动画成本与需要更新的布局、绘制和合成信息有关，也与元素内容、浏览器优化和设备有关。

先理解改变了什么，再观察浏览器实际做了什么，比背一个 GPU 口诀更可靠。

## 从样式到画面的主线

浏览器解析 HTML 与 CSS，为元素计算样式，再计算布局几何、生成绘制信息，随后通过光栅化与合成等步骤显示。加载与处理会交错，实际实现也不总是每次完整重走所有阶段。

| 阶段 | 主要问题 | 常见变化示例 |
| --- | --- | --- |
| 样式计算 | 最终应用哪些样式 | 类名、匹配规则或继承值改变 |
| 布局 | 位置与尺寸是多少 | 宽度改变导致相邻项移动或文字换行 |
| 绘制 | 哪些内容怎样画 | 文字颜色、背景、阴影等改变 |
| 光栅化与合成 | 怎样形成并组合最终图像 | 相关图层的变换与透明度更新 |

这张表不是严格的属性性能清单。具体内容与环境可能触发更多工作，应该用实际页面测量。

## 为什么 width 与 transform 影响不同

改变 width 会改变布局尺寸。文字可能重新换行，父级与兄弟元素也可能需要重新计算。

transform 改变呈现，不按变换后的外观重新分配普通流占位。因此在具备相应优化条件时，它可能避免逐帧重复布局。但它也可能造成覆盖、改变包含块或层叠上下文，并不是什么都不影响。

![width变化重新分配相邻空间，而transform移动仍保留原来的布局占位](./assets/css-layout/layout-vs-transform.png)

图中两种变化都让绿色元素的外观发生改变。左侧后续盒子被宽度变化推走；右侧绿色元素移动后与后续区域重叠，后续盒子没有重新让位。这是布局机制的差别，不直接等于某设备上的帧率结论。

## transform 并不是自动免绘制

元素能否使用已有图像进行合成更新，取决于浏览器处理、图层状态与内容变化。复杂滤镜、阴影、大面积图像或持续内容更新，都可能带来额外成本。

同样，opacity 动画常有优化机会，也不能概括为“所有透明度变化永远零绘制”。不要为了制造图层给每个元素随意加 3D 变换，图层也有内存与合成成本。

## 过渡与关键帧解决不同问题

transition 连接属性状态变化，通常需要前后值改变。animation 使用关键帧描述时间过程，可设置次数、方向与延迟。二者都不会让不合适的布局动画自动变得便宜。

```css
.card { transition: transform 200ms ease; }
.card:hover { transform: translateY(-4px); }
```

只列出需要变化的属性，可减少后来新增布局声明意外参与过渡。transition: all 不一定立刻出错，但让变化范围更难预测。

```css
@keyframes move {
  from { transform: translateX(0); }
  to { transform: translateX(80px); }
}
.moving { animation: move 600ms ease-in-out alternate; }
```

duration 描述时间，timing-function 描述进度曲线，不是速度恒定的保证。steps 可用于离散序列帧，资源尺寸与步数要一致。更完整的语法与行盒对齐见 [变换与动画](./css-transform-animation.md)。

## 为什么读布局也可能触发同步工作

脚本修改布局相关样式后，浏览器原本可以等到合适时机统一处理。但马上读取必须得到最新几何信息的属性时，浏览器可能需要先完成待处理布局。

```js
for (const element of elements) {
  element.style.width = '200px';
  console.log(element.offsetWidth);
}
```

交错写入和读取，可能造成反复同步布局。不是所有读取都昂贵，也不是每次都会完整重排；关键是有没有尚未处理的变化，以及读取是否要求最新结果。

```js
const widths = elements.map(element => element.offsetWidth);
elements.forEach((element, index) => {
  element.style.width = `${widths[index] + 20}px`;
});
```

先批量读取，再批量写入，有助于减少这种交错。requestAnimationFrame 只是把回调安排在相关渲染时机附近，不会自动消灭回调内部的布局读写冲突，也不保证所有设备都以同一帧率运行。

### 实验：测量占位与视觉位置，而不是凭感觉判断快慢

::: sandpack#static 布局变化与视觉变化的对照

@file /index.html [active]

```html
<!DOCTYPE html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>渲染变化路径实验</title>
<style>
body { margin: 16px; font: 16px/1.6 sans-serif; }
#row { display: flex; gap: 12px; margin-top: 12px; min-height: 80px; }
#moving { flex: none; width: 100px; height: 60px; background: #d9eee5; transition: width 400ms ease, transform 400ms ease; }
#next { flex: 1; min-width: 0; background: #f7e6b5; }
select, button { font: inherit; max-width: 100%; }
output { display: block; margin-top: 12px; }
</style>
<label>变化 <select id="mode"><option value="width">width: 100 → 180px</option><option value="transform">translateX: 0 → 80px</option></select></label>
<button id="toggle" type="button">切换目标状态</button>
<div id="row"><div id="moving">动画元素</div><div id="next">后续元素</div></div><output id="result"></output>
<script type="module">
const mode = document.querySelector('#mode');
const moving = document.querySelector('#moving');
const next = document.querySelector('#next');
let active = false;
function report() {
  const start = document.querySelector('#row').getBoundingClientRect().left;
  document.querySelector('#result').textContent = `布局宽度：${moving.offsetWidth}px；后续元素左位置：${(next.getBoundingClientRect().left - start).toFixed(0)}px`;
}
function update() {
  moving.style.width = active && mode.value === 'width' ? '180px' : '100px';
  moving.style.transform = active && mode.value === 'transform' ? 'translateX(80px)' : 'none';
}
mode.addEventListener('change', () => { active = false; update(); });
document.querySelector('#toggle').addEventListener('click', () => { active = !active; update(); });
moving.addEventListener('transitionend', report);
report();
</script></html>
```

:::

等待过渡结束后，width 模式布局宽度为 180px，后续位置为 192px；transform 模式布局宽度仍为 100px，后续位置仍为 112px。视觉重叠是保留占位后的预期现象。

## 怎样真正验证性能

在开发者工具 Performance 中录制同一段交互，查看主线程活动、样式计算、Layout、Paint 与帧耗时，比较动画前后。Rendering 中的绘制闪烁等辅助显示可以帮助判断区域是否重复重绘。

不要只看一次录制或“看起来很顺”。同样内容、相近交互、明确设备与页面环境，才有可比较结果。实验数值证明布局路径不同，不证明 transform 在任何页面都比 width 快。

## 最后判断动画有没有必要

动画应说明状态变化，而不是让点击目标持续移动。先保持内容可读与布局稳定，再降低不必要的变化范围；最后根据真实测量优化瓶颈，不要用“开启 GPU”代替诊断。
