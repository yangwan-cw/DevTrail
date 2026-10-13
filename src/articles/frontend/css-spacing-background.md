---
title: CSS边距、阴影与背景
icon: code
---

# CSS边距、阴影与背景

间距问题不只是“多加几个像素”。先区分盒内留白与盒外距离，再检查折叠和尺寸计算，才能解释元素之间的真实关系。

## padding 与 margin 的边界

```css
.card {
  padding: 16px;
  margin: 24px;
  border: 1px solid #176b5b;
  background-color: #e8f4ef;
}
```

内边距位于内容与边框之间，外边距位于边框之外。外边距不会成为当前元素背景的区域。

## 上下外边距可能折叠

```html
<p class="first">第一段</p>
<p class="second">第二段</p>
```

```css
.first { margin-bottom: 30px; }
.second { margin-top: 20px; }
```

在符合折叠条件的普通块布局中，两段之间可能是 30px，而不是 50px。父元素与首个子元素的上外边距也可能折叠，造成看起来父元素一起移动的效果。

不是所有上下外边距都折叠，负值的计算也不能按“取最大值”概括。Flex、Grid 等场景有不同规则；先确认布局上下文。

## 块盒水平居中

```css
.content {
  width: 640px;
  max-width: 100%;
  margin-inline: auto;
}
```

普通块布局中，当元素尺寸和可用空间满足条件时，左右自动外边距可用于居中。宽度已经填满可用区域时，不会凭空产生左右空隙；它也不是通用的垂直居中方案。

## box-sizing 决定尺寸包含哪些部分

```css
.box {
  box-sizing: border-box;
  width: 240px;
  padding: 16px;
  border: 2px solid #176b5b;
}
```

这里的 240px 包含内边距和边框，内容区宽度为 204px。切换成 `content-box` 后再观察，理解为何同样写 `width` 结果不同。

## outline、box-shadow 与 text-shadow

```css
.button { outline: 2px solid #176b5b; outline-offset: 3px; }
.card { box-shadow: 0 4px 12px rgb(0 0 0 / 15%); }
.title { text-shadow: 1px 1px 2px rgb(0 0 0 / 20%); }
```

轮廓常用于焦点提示，不占据与边框相同的布局空间。盒阴影与文字阴影的作用对象不同；它们不应被当作 padding 或 border 的替代计算项。

不要为了让界面看起来整齐直接移除所有焦点轮廓。

## 背景图片的几个独立属性

```css
.banner {
  min-height: 200px;
  background-color: #e8f4ef;
  background-image: url("../images/banner.jpg");
  background-repeat: no-repeat;
  background-position: center;
  background-size: cover;
}
```

图片文件需要实际存在。`repeat` 控制平铺，`position` 控制位置，`size` 控制图片如何适配区域。

`cover` 保持比例覆盖区域，可能裁切；`contain` 保持比例完整放入，可能留下空白。背景没有因为加载图片就自动获得图片的内容尺寸。

## attachment 和缩写

```css
.banner {
  background: #e8f4ef url("../images/banner.jpg") center / cover no-repeat;
}
```

缩写中的 `/` 分开位置与尺寸。`background-attachment` 控制滚动关联，使用 `fixed` 等值时还要考虑实际设备行为，不必为了炫技让所有图片固定。

背景缩写会重置所包含的未指定子属性，后写一条缩写可能覆盖前面设置的背景图片或尺寸。

## 背景图片与 img 怎样选

有内容意义的图片优先使用 `img`，提供替代文本；装饰背景可以使用背景声明。背景图没有 `alt`，也不能拿来承载唯一的关键说明。

## 练习

制作一段固定最大宽度的介绍内容，分别使用 padding、margin 和 border。再放入背景图片，切换 cover 与 contain，最后在开发工具里核对实际内容区和边框盒尺寸。
