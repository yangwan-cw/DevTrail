---
title: CSS函数、BFC与媒体查询
icon: code
---

# CSS函数、BFC与媒体查询

重复值可以提取为自定义属性，组合尺寸可以使用计算函数，布局隔离问题则要理解 BFC。媒体查询进一步让同一套内容在不同宽度下采用合适的排布。

## 长文本的省略条件

```css
.title {
  width: 240px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
```

文字必须受尺寸和溢出规则约束。进入 Flex 项目后还需检查最小尺寸，不能看到没有省略号就只反复添加 `text-overflow`。

## var 与自定义属性

```css
:root { --accent: #176b5b; --space: 16px; }
.card { color: var(--accent); padding: var(--space); }
.card.is-warning { --accent: #b42318; }
.optional { color: var(--optional-color, #333333); }
```

自定义属性参与层叠和继承，是浏览器运行时的样式机制，不等同于预处理器变量。fallback 也不能保证任何不合法属性值都被替换成正确值。

## calc 用表达式组合单位

```css
.content { width: calc(100% - 32px); margin-inline: auto; }
```

加减运算符两侧应有空格。表达式仍需满足目标属性的类型规则，并不是写了函数就可以随意混合任何值。

## blur 与 gradient

```css
.blurred { filter: blur(2px); }
.banner { background-image: linear-gradient(90deg, #e8f4ef, #ffffff); }
```

blur 改变整个元素渲染结果，不会替你保护敏感数据。渐变是图像类型，不是 `background-color` 的颜色值。正文上不要为了效果损害可读性。

## 浏览器前缀先查兼容性

浏览器前缀用于某些属性的实验或兼容实现，例如 `-webkit-`、`-moz-`。是否需要前缀取决于属性与目标浏览器，不要给所有属性机械加四种前缀。

## BFC：不要用一句口诀代替计算规则

BFC 是块格式化上下文。要理解它怎样影响浮动高度与外边距，需要区分上下文边界、自动高度和子元素的布局方式。

这里将完整推导放在 [BFC：布局边界、外边距与浮动高度](./css-bfc.md)，包含示意图和可运行实验。先理解为什么浮动能被纳入自动高度、绝对定位却不能，再决定是否需要建立独立 BFC。

## 媒体查询的三种入口

```html
<link rel="stylesheet" href="./compact.css" media="(max-width: 700px)">
```

```css
@media (max-width: 700px) {
  .columns { flex-direction: column; }
}
```

还可以在样式表中使用带条件的 `@import`，但它与资源依赖、加载顺序有关，通常不必为了模块拆分都改成 CSS 内部导入。

## 条件表达的是环境，不是设备品牌

```css
@media screen and (min-width: 700px) { .navigation { display: flex; } }
@media (max-width: 699px), (orientation: portrait) { .hint { font-size: 16px; } }
```

`and` 组合条件，逗号组合不同查询。断点应该根据内容在哪里放不下决定，不是用一个固定宽度永远代表某种手机。

测试断点前后、缩放、横竖屏和长文本；不要只看一张截图。

## 练习

把重复颜色提取为自定义属性；用 calc 约束内容宽度；做含浮动的正文并比较建立 BFC 前后的高度；最后将双栏在窄屏切换成单栏。
