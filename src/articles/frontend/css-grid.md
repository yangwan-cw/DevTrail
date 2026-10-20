---
title: CSS Grid布局：轨道、放置与内容约束
icon: code
---

# CSS Grid布局：轨道、放置与内容约束

Flex 擅长沿一条主轴组织项目，Grid 则能共同定义行与列。选择 Grid 的原因不是“更高级”，而是希望多个项目遵守同一套二维轨道，而不只是每行各自分配空间。

## 先区分容器、轨道、网格线和区域

容器启用 display: grid，直接子项成为网格项目。相邻网格线之间的空间是轨道；一条列轨道不是某个孩子，而是整个网格共用的尺寸规则。

```css
.layout { display: grid; grid-template-columns: 200px 1fr; gap: 16px; }
```

这里定义两列，不是强制只能有两个子项。更多项目按自动放置规则进入后续行。两个列轨道有三条列线，项目的起止线决定它占据哪个范围。

## 为什么 fr 不是百分比

fr 分配的是可用空间中的份额，不是容器总宽度的直接百分比。先扣除固定轨道和 gap，再进行相关弹性轨道分配。

600px 内容宽度，列为 200px 1fr、gap 为 20px，在无额外最小尺寸干扰的条件下，弹性列为 380px，不是 600px 的 100%。

两个弹性列 1fr 2fr，加 20px 间距时，剩余 580px 按 1:2 分配，约为 193.33px、386.67px。内容最小尺寸与其他约束还可能改变最终结果。

## 为什么两个 1fr 列仍可能撑出容器

1fr 不是“无条件从 0 开始等分”。在常见轨道定义中，它具有自动最小尺寸相关行为，长而不可断的内容可能让轨道下限变大。

```css
.grid { grid-template-columns: 1fr 1fr; }
```

如果第一项是一串很长的不可断文本，容器不一定能把它压到一半。要表达“轨道下限允许为 0，再分剩余空间”，可以用：

```css
.grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
```

![Grid轨道对比：自动最小尺寸可能被长内容撑开，零下限轨道允许列保持等分](./assets/css-layout/grid-minimum.png)

轨道允许变小，不等于内容自动变短。还需要给文字换行、裁切或省略等处理；必要时也检查网格项目本身的 min-width。

## 显式轨道与隐式轨道

grid-template-rows 定义的是显式行。内容超出后，浏览器还可能创建隐式行，由 grid-auto-rows 等控制。只写两行高度，不代表第五个项目一定被隐藏。

```css
.grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-rows: 80px;
  grid-auto-rows: minmax(60px, auto);
}
```

第一行有明确高度，后续行可以根据内容增长。把全部行固定为很矮的尺寸，内容依然可能溢出，不会因为是 Grid 就自动适配。

## 放置先决定占哪格，再决定格内对齐

```css
.featured { grid-column: 1 / 3; }
.badge { justify-self: end; align-self: start; }
```

grid-column 让项目占据从第 1 到第 3 条列线之间的区域，跨两列。justify-self/align-self 决定它在分配区域内部如何对齐，不会替它换到另一列。

items 对齐与 content 对齐也不同：前者针对项目在网格区域内的位置，后者针对整个轨道集合在容器剩余空间中的分布。

## 与 Flex 多行的关键区别

Flex 换行后，每行分别组织主轴剩余空间；最后一行少一项时，space-between 可能产生很大的空隙。Grid 的项目继续使用同一套列轨道，更容易保持跨行列对齐。

反过来，一个导航栏的项目长度各不相同，目标只是沿一轴分布，也未必要给它设计二维网格。不要为了统一技术栈强行让所有布局都用同一种方式。

### 实验：轨道能否收缩，与内容能否处理分开

::: sandpack#static Grid轨道下限与长文本

@file /index.html [active]

```html
<!DOCTYPE html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Grid最小尺寸实验</title>
<style>
body { margin: 16px; font: 16px/1.6 sans-serif; }
.viewport { overflow: auto; margin-top: 12px; }
#grid { width: 260px; display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.item { background: #d9eee5; }
.item + .item { background: #f7e6b5; }
#name { display: block; white-space: nowrap; }
output { display: block; margin-top: 12px; }
</style>
<label><input id="zero" type="checkbox">轨道下限改为0</label><br>
<label><input id="clip" type="checkbox">同时处理长文本溢出</label>
<div class="viewport"><div id="grid"><div class="item"><span id="name">A_VERY_LONG_UNBREAKABLE_PRODUCT_NAME</span></div><div class="item">第二列</div></div></div>
<output id="result"></output>
<script type="module">
const zero = document.querySelector('#zero');
const clip = document.querySelector('#clip');
const grid = document.querySelector('#grid');
const name = document.querySelector('#name');
function update() {
  grid.style.gridTemplateColumns = zero.checked ? 'repeat(2, minmax(0, 1fr))' : '1fr 1fr';
  name.style.overflow = clip.checked ? 'hidden' : 'visible';
  name.style.textOverflow = clip.checked ? 'ellipsis' : 'clip';
  document.querySelector('#result').textContent = `计算轨道：${getComputedStyle(grid).gridTemplateColumns}`;
}
zero.addEventListener('change', update);
clip.addEventListener('change', update);
update();
</script></html>
```

:::

开启零下限后，两列可成为 124px；文本仍可能越界。再开启溢出处理，才得到有限宽度中的省略显示。不要把“布局尺寸正确”和“内容呈现正确”混为一个条件。

## 项目应用前的检查

先列出行列约束，再考虑固定、弹性或内容尺寸；之后检查隐式轨道、跨列项目、超长文字与缺项。用真实内容检查，而不是只放几个宽度相近的数字块。
