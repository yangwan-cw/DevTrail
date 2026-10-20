---
title: CSS普通流、浮动与布局上下文
icon: code
---

# CSS普通流、浮动与布局上下文

布局不是给每个元素单独指定坐标。浏览器先建立盒子，再按所在布局环境安排它们。普通流是理解浮动、定位与 BFC 的起点。

## 普通流到底是什么

没有浮动、绝对定位等特殊安排时，内容主要按照文档顺序参与正常布局。常见水平书写模式下，普通块盒依次向下排列，行内内容在一行内排布，放不下时进入下一行。

普通流不是“所有元素都从上往下”；文字、行内图片、inline-block 都会参与行级布局。Flex 和 Grid 也有自己的子项布局规则，不能用普通块的纵向排列概括它们。

```html
<div class="block">一个块盒</div>
<span>行内文字</span><span>继续文字</span>
```

HTML 的语义与 CSS 的显示类型是两件事。把 span 设置成 block，会改变排布，但不会把它变成有标题语义的元素。

## 外部如何参与，内部怎样排布

inline-block 很适合说明两个观察方向：它对外像一个行内级整体，可与文字同排；对内能容纳块级内容，并建立独立 BFC。

同理，flex 容器自己仍可能作为父布局中的一个块盒，而它的直接子项由 Flex 规则安排。讨论“这个元素是块还是行内”时，应说明谈的是它对外的参与方式，还是它内部的布局模式。

## 行盒解释了图片下方的缝隙

行内图片与文字默认按 baseline 对齐，行盒还需要为文字下降部等留空间。图片下方的一点空白不一定是 margin，也不一定是图片文件里有白边。

```css
.photo { vertical-align: middle; }
```

这会改变行内对齐依据；若图片本来就应独占一块区域，也可以 display: block，让它不再参与同样的行内基线排列。两种写法改变的机制不同，不能不看场景一律套用。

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

## 浮动与绝对定位不能归成一种行为

两者都不按普通块盒方式占位，但浮动仍会缩短附近行盒，让文字环绕；绝对定位不会自动让正文避开覆盖区域。

另外，独立 BFC 的自动高度可纳入参与其中的相关浮动后代，却仍然忽略绝对定位子元素。所以“脱离正常流”只是开始，必须继续判断具体规则。

详细图文和实验见 [定位与浮动](./css-position-float.md) 与 [BFC 的边界和自动高度](./css-bfc.md)。

## 三类容易混淆的边界

| 概念 | 回答什么问题 |
| --- | --- |
| 格式化上下文 | 盒子按哪组布局规则相互作用 |
| 定位包含块 | 位置和尺寸相对哪个区域计算 |
| 层叠上下文 | 覆盖顺序在哪个层级里比较 |

relative 能建立绝对定位包含块，不代表建立 BFC；opacity 小于 1 能建立层叠上下文，也不是建立定位包含块的同义词。

调试时先说清“哪里不对”：顺序不对查布局，坐标不对查包含块，遮挡不对查层叠，尺寸不对查盒模型。一个看起来万能的声明，往往同时改变了不止一种关系。
