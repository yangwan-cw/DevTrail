---
title: CSS外边距折叠：条件、计算与边界
icon: code
---

# CSS外边距折叠：条件、计算与边界

两段各写了 margin，间距却没有相加；给第一段 margin-top，父元素背景也一起下移。它们可能是外边距折叠，不是 margin 被忽略。

## 为什么存在折叠规则

文档中的段落常各自声明上下间距。如果相邻垂直外边距总是相加，两段之间就容易比段落与其他边界之间更疏。折叠规则允许符合条件的垂直外边距共享一段间距。

这解释了它在文档排版中的价值，但不是说任何看似多余的间距都应折叠。浏览器依据盒子关系与布局条件判断，不依据我们主观认为“这里应该紧一点”。

## 先确定会不会折叠，再做计算

本文讨论常见水平书写模式中的普通块布局。需要区分三种关系：相邻兄弟块、父元素与首尾子块，以及符合条件的空块自己的上下外边距。

| 场景 | 观察重点 |
| --- | --- |
| 普通流兄弟块的相邻上下 margin | 可能折叠，不是所有兄弟间距都相加 |
| 父与首个子块的上 margin | 是否有上边框、上内边距、行内内容、独立 BFC 等隔开 |
| 父与末个子块的下 margin | 高度、最小高度与底部分隔条件还会参与判断 |
| 符合条件的空块 | 没有内容、边框、内边距及相关高度限制时可能上下贯通 |
| Flex/Grid 子项之间 | 不套用普通块的相邻外边距折叠 |
| 浮动与绝对定位盒子 | 不按上述普通流折叠规则处理 |

水平 margin 不按这里的规则折叠。给元素加背景也不会阻止折叠，因为背景不是边框或内边距。

## 正负值怎样计算

已确定这些外边距相互折叠时，可用“最大的正值 + 最小的负值”理解结果；没有正值或负值时，该部分按 0 处理。

| 参与折叠的值 | 结果 | 含义 |
| --- | --- | --- |
| 30px 与 20px | 30px | 取最大正值 |
| 30px 与 -20px | 10px | 正负抵消一部分 |
| -30px 与 -20px | -30px | 取绝对值更大的负值 |
| 30px、20px、-10px | 20px | 多个值也不是逐对随意相加 |

![外边距折叠计算对照：两个正值取较大值，正负值相抵，两个负值使区域发生重叠](./assets/css-layout/margin-arithmetic.png)

负结果意味着后面的盒子可能向上侵入前一个区域。它不是浏览器禁止的值，但内容可能重叠。不要拿负 margin 随意抵消一个尚未定位清楚的尺寸错误。

## 为什么首个孩子把父背景一起推走

```css
.parent { background: #d9eee5; }
.child { margin-top: 30px; }
```

在符合父子折叠条件时，子元素上 margin 不作为父内部的 30px 留白，而是与父级相关外边距折叠。看起来就像 parent 被一起向下推。

有不同的解决方向：真正需要内部留白时用 padding；需要边界隔离时可建立 BFC；本来需要边框时边框也会分隔相关 margin。不要为了“阻止折叠”无条件给每个容器添加 1px 透明边框。

```css
.parent { padding-top: 30px; }
.child { margin-top: 0; }
```

这个方案明确表达父容器内部留白。与之相比，flow-root 表达的是独立块布局边界，会带来其他 BFC 行为。两种方式不是同一语义。

## BFC 为什么不会消灭内部所有折叠

父元素建立独立 BFC，能阻止与内部子元素的相关外边距折叠。但两个普通子块仍在同一内部上下文中，相邻垂直 margin 仍可能折叠。

若要让两段间距分别计算，可使用建立独立 BFC 的包装层隔开关系，或直接采用适合需求的 Flex/Grid 与 gap。方案选择要看内容和布局目标，不是为了消灭所有折叠。

完整父子背景图与 BFC 包含浮动的计算见 [BFC 与布局边界](./css-bfc.md)。

### 实验：先预测两段实际距离

::: sandpack#static 外边距折叠的正负值

@file /index.html [active]

```html
<!DOCTYPE html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>外边距折叠实验</title>
<style>
body { margin: 16px; font: 16px/1.6 sans-serif; }
.stage { display: flow-root; min-height: 190px; margin-top: 12px; }
.item { height: 60px; padding-left: 12px; }
#first { background: #d9eee5; margin-bottom: 30px; }
#second { background: #f7e6b5; margin-top: 20px; }
</style>
<label>数值组合 <select id="mode"><option value="positive">30 与 20</option><option value="mixed">30 与 -20</option><option value="negative">-30 与 -20</option></select></label>
<div class="stage"><div class="item" id="first">第一个盒子</div><div class="item" id="second">第二个盒子</div></div>
<output id="result"></output>
<script type="module">
const mode = document.querySelector('#mode');
const first = document.querySelector('#first');
const second = document.querySelector('#second');
function update() {
  first.style.marginBottom = mode.value === 'negative' ? '-30px' : '30px';
  second.style.marginTop = mode.value === 'positive' ? '20px' : '-20px';
  const distance = second.getBoundingClientRect().top - first.getBoundingClientRect().bottom;
  document.querySelector('#result').textContent = `盒子边缘之间的距离：${distance}px`;
}
mode.addEventListener('change', update);
update();
</script></html>
```

:::

结果分别是 30、10、-30px。再给 stage 加 display: flex 和 flex-direction: column，观察这些子项外边距不再按普通块方式折叠。内容发生重叠的选项是刻意保留的反例。

## 排查不是直接改数值

先找正在折叠的两条边，再检查是否有更多 margin 通过空盒贯通。接着确定需求是盒内留白、盒间距离还是布局边界隔离。只有弄清这些关系，修改才不会影响其他段落。
