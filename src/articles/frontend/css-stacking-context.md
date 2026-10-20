---
title: CSS层叠上下文与z-index
icon: code
---

# CSS层叠上下文与 z-index

把 z-index 写到 999999，弹层仍被遮住，通常不是数字不够大，而是你在错误的比较范围里增加数字。

## 为什么需要层叠上下文

页面绘制不仅要决定盒子的位置，还要决定重叠时谁在上面。某些元素及其后代需要作为一个整体参与外部绘制顺序，内部再决定自己的覆盖关系。这个分层比较的范围就是层叠上下文。

它不是额外 DOM 节点，也不是页面上所有元素按 z-index 排一张全局榜单。**子级内部再大的数值，也不能直接越过父级在外部的排序。**

![两个父级层叠上下文之间先比较父级顺序，低层父级中的高z-index后代仍可被另一父级盖住](./assets/css-layout/stacking-boundary.png)

## 用两级比较理解 999 为什么输给 2

```css
.panel { position: relative; z-index: 1; }
.dialog { position: absolute; z-index: 999; }
.toolbar { position: relative; z-index: 2; }
```

假设 panel 与 toolbar 在同一个父级上下文，dialog 位于 panel 内。父级比较 panel 的 1 与 toolbar 的 2；dialog 的 999 在 panel 内部比较，不会作为父级直接子项与 2 对比。

可以把顺序理解成两条层级路径，而不是相加：panel/dialog 是“1 → 999”，toolbar 是“2”。外层第一处差异已经决定谁在上面，内部数值不能补偿外层差距。

## 哪些条件会创建新上下文

| 常见条件 | 容易忽略的点 |
| --- | --- |
| 根元素 | 提供根级比较范围 |
| relative/absolute 且 z-index 非 auto | relative 单独使用不等于一定创建 |
| fixed 或 sticky | 本身会建立相关上下文 |
| opacity 小于 1 | 即使接近 1 也可能改变层级边界 |
| transform 非 none | 不一定肉眼看到移动才发生 |
| Flex/Grid 子项且 z-index 非 auto | 不必先添加 position 才能使用这类 z-index |

这不是全部触发条件清单。排查祖先时，要检查实际计算样式，而不是只搜索源码里的 z-index。

opacity: 0 不会删除元素布局，也不保证它不接收点击；更不能把“完全透明”当成“没有层叠影响”。

## auto 与 0 为什么不完全一样

对 relative/absolute 元素而言，z-index: auto 不以这一个条件建立新层叠上下文；z-index: 0 会建立。两者看起来可能暂时一样，但后代参与比较的边界可以不同。

```css
.panel { position: relative; z-index: auto; }
```

若不存在其他创建条件，dialog 可能参与更外层的上下文比较。把 auto 改为 0 后，就可能将它限制到新边界内。因此“整理代码时补个 0”并不总是无害。

## 不是只有 z-index 才决定绘制顺序

未显式设置 z-index 的背景、普通流块、浮动、行内内容与定位元素仍有默认绘制规则。相同层级的相关元素还会受到文档顺序影响。

负 z-index 也不是“藏在所有东西后面”：它仍受所属上下文及背景绘制规则约束。排查时不能把整个绘制模型简化成比较两个数字。

## 为什么提高 z-index 不能解决裁切

overflow 引起的裁切与层叠排序是不同问题。元素即使在相关层级中更高，也可能仍被祖先的裁切边界截住。坐标错位则又与包含块有关。

先确认问题是被另一个元素覆盖、被容器裁切，还是定位依据错误。必要时调整 DOM 容器或挂载位置，但不能只用更大的 z-index 掩盖所有情况。

### 实验：提高孩子与移除父级边界

::: sandpack#static z-index比较的是哪个层级

@file /index.html [active]

```html
<!DOCTYPE html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>层叠上下文实验</title>
<style>
body { margin: 16px; font: 16px/1.6 sans-serif; }
#stage { position: relative; margin-top: 12px; height: 200px; }
#panel { position: relative; z-index: 1; height: 170px; background: #d9eee5; }
#dialog { position: absolute; top: 60px; left: 10px; width: 210px; height: 70px; background: #b42318; color: white; z-index: 999; }
#toolbar { position: absolute; top: 90px; left: 50px; width: 210px; height: 70px; background: #f7e6b5; z-index: 2; }
</style>
<label><input id="boundary" type="checkbox" checked>父容器z-index: 1</label><br>
<label>孩子数值 <select id="level"><option>999</option><option>999999</option></select></label>
<div id="stage"><div id="panel">父容器<div id="dialog">内部弹层</div></div><div id="toolbar">外部工具条：2</div></div>
<output id="result"></output>
<script type="module">
const boundary = document.querySelector('#boundary');
const level = document.querySelector('#level');
function update() {
  document.querySelector('#panel').style.zIndex = boundary.checked ? '1' : 'auto';
  document.querySelector('#dialog').style.zIndex = level.value;
  document.querySelector('#result').textContent = boundary.checked ? '提高孩子数值仍无法跨越父级边界。' : '没有其他触发条件时，孩子可以参与更外层比较。';
}
boundary.addEventListener('change', update);
level.addEventListener('change', update);
update();
</script></html>
```

:::

父级边界开启时，两档孩子数值都被工具条盖住；关闭后，内部弹层可以盖过工具条。再给 panel 加 opacity: .9，观察即使 z-index: auto，也可能重新建立边界。

## 三种概念最后再分开一次

包含块处理坐标，BFC 处理布局规则，层叠上下文处理覆盖比较。transform 可能同时建立定位包含块与层叠上下文，但不是因此就建立 BFC。这些概念不能互相替代。
