---
title: CSS定位与包含块：坐标和百分比的依据
icon: code
---

# CSS定位与包含块：坐标和百分比的依据

“相对父元素”太含糊。一个绝对定位标签可能跳过直接父元素；width 的百分比与 translate 的百分比也可能使用不同依据。理解包含块，才能预测坐标和尺寸。

## 包含块是什么

包含块是计算某些位置与尺寸时使用的矩形依据，不等于 DOM 父节点，也不保证元素一定被它包住。内容可以越界，裁切又由其他规则决定。

常见普通块正常流中，计算依据通常来自合适的祖先内容区域；绝对定位则寻找能建立其定位包含块的祖先。在普通块级定位祖先场景里，绝对定位依据的是祖先内边距盒，而不是它的外边距边缘。

```css
.parent { position: relative; padding: 20px; border: 2px solid; }
.child { position: absolute; top: 0; left: 0; }
```

子元素不会自动等到 padding 之后才从内容起点开始。top: 0、left: 0 可以把它放到定位依据的相应边缘，因此可能覆盖父元素内边距区。

## 子绝父相为什么有效

relative 让父元素建立绝对定位包含块，同时父元素保留正常流占位；absolute 让孩子覆盖展示。它是一种职责清晰的搭配，不是定位语法要求父元素必须 relative。

父元素 absolute 或 fixed 也可以提供定位依据，但它自己也离开普通流。transform 等条件同样可能建立包含块。若直接父元素不满足条件，继续向祖先寻找，而不是默认使用它。

含对照图的祖先链实验见 [子绝父相](./css-position-float.md)。

## 不同百分比先找不同依据

| 声明 | 普通相关场景的计算依据 |
| --- | --- |
| `width: 50%` | 包含块的相应宽度 |
| 绝对定位 `left: 50%` | 绝对定位包含块宽度 |
| 绝对定位 `top: 50%` | 绝对定位包含块高度 |
| `translateX(-50%)` | 元素自身的变换参考盒宽度 |
| `font-size: 150%` | 父级字号 |

所以 left: 50% 加 translateX(-50%) 不是抵消成 0。前者把元素左边移到容器中点，后者再回退自己的半宽，最终把自身中心对准容器中心。

```css
.dialog {
  position: absolute;
  left: 50%; top: 50%;
  transform: translate(-50%, -50%);
}
```

尺寸变化时，此写法不需要手算负半宽。但如果场景只是让普通子项居中，Flex 可能更直接，也避免无必要的脱流与覆盖。

## 百分比高度不能与宽度机械类比

普通块宽度通常能从祖先可用区域得到明确依据；父元素高度为 auto 时，它又可能依赖孩子内容。此时 height: 100% 不一定有同样明确的计算起点。

绝对定位和其他布局模式有自己的规则。先确认布局类型、包含块及是否有确定尺寸，再判断百分比高度；不要把每一级祖先都强行写 height: 100%。

## left、right、width 怎样一起求解

```css
.overlay { position: absolute; left: 16px; right: 16px; width: auto; }
```

在普通非替换元素及相关条件下，浏览器可为 width 求出中间剩余空间。若再写明确 width，三个约束可能超出需要；处理还与书写方向、外边距及其他条件有关。

因此 auto 是参与约束求解的值，不是普遍等于 0 或 100%。遇到位置异常，要列出所有约束，而不是只盯 left。

## fixed 为什么有时不跟视口

fixed 通常相对视口固定。但特定祖先条件，例如非 none 的 transform，可能为 fixed 后代建立包含块，使它看起来跟着祖先移动或被祖先相关行为影响。

排查“固定按钮随区域滚动”，应检查祖先链，不要只不断提高 z-index。层叠顺序不会改变它的定位依据。

### 实验：容器百分比与自身百分比

::: sandpack#static 50%与50%为什么不能互相抵消

@file /index.html [active]

```html
<!DOCTYPE html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>包含块与百分比实验</title>
<style>
body { margin: 16px; font: 16px/1.6 sans-serif; }
#parent { position: relative; width: 240px; height: 140px; padding: 16px; border: 2px solid #176b5b; margin-top: 16px; background: #eef4f1; }
#child { position: absolute; left: 50%; top: 50%; width: 80px; height: 40px; background: #b42318; color: white; }
output { display: block; margin-top: 12px; }
</style>
<label><input id="center" type="checkbox">回退自身半宽和半高</label>
<div id="parent"><div id="child">定位内容</div></div><output id="result"></output>
<script type="module">
const center = document.querySelector('#center');
const child = document.querySelector('#child');
const parent = document.querySelector('#parent');
function update() {
  child.style.transform = center.checked ? 'translate(-50%, -50%)' : 'none';
  const p = parent.getBoundingClientRect();
  const c = child.getBoundingClientRect();
  document.querySelector('#result').textContent = `子元素左边距父边框左边：${c.left - p.left}px；上边：${c.top - p.top}px`;
}
center.addEventListener('change', update);
update();
</script></html>
```

:::

父内边距盒宽 272px、高 172px。未回退时，相对父外边框的左距离为 138px、上距离为 88px；回退后减去自身的 40px 与 20px，变成 98px、68px。2px 差值来自边框，不能忽略计量边界。

## 定位问题的检查表

先确认 normal flow 是否保留，再找定位包含块，随后算偏移与尺寸依据，最后看祖先变换、滚动和裁切。覆盖关系留给层叠上下文处理，不要混用术语。
