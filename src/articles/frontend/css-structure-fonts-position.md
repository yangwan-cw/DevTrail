---
title: CSS结构伪类、字体资源与定位入门
icon: code
---

# CSS结构伪类、字体资源与定位入门

结构选择器解决“选中谁”，字体和精灵图解决“怎样使用资源”，定位解决“放在哪里”。把这三类问题分开，写样式时就不容易混淆职责。

## nth-child 与 nth-of-type

```html
<div class="list">
  <h2>文章列表</h2>
  <p>第一节</p><p>第二节</p><p>第三节</p>
</div>
```

```css
.list p:nth-child(2) { color: #b42318; }
.list p:nth-of-type(2) { color: #176b5b; }
.list p:nth-last-of-type(-n + 2) { font-weight: 700; }
```

前一条匹配的是父元素第二个子元素且它必须是 p；第二条匹配第二个 p。例子中的 h2 会影响前者计数。倒数选择器从末尾计数，`-n + 2` 表达前两项或后两项，取决于使用哪个方向。

## root、empty 与 not

```css
:root { --accent: #176b5b; }
.list p:not(.disabled) { color: var(--accent); }
.placeholder:empty { display: none; }
```

不要靠 `:empty` 判断业务数据是否为空；文本、空白节点等与规范实现有关。用实际 DOM 与浏览器测试验证，必要时由应用明确表达状态。

## 边框画简单图形

```css
.arrow {
  width: 0;
  height: 0;
  border: 8px solid transparent;
  border-top-color: #176b5b;
}
```

宽高为零时，可通过相邻边框构成三角形。用于装饰时，不应让它成为用户理解操作的唯一线索。

## 网络字体要真实加载

```css
@font-face {
  font-family: "CourseFont";
  src: url("../fonts/course.woff2") format("woff2");
  font-style: normal;
  font-weight: 400;
  font-display: swap;
}
.title { font-family: "CourseFont", sans-serif; }
```

字体文件要存在并具备使用授权；跨源字体还要满足资源响应策略。资源声明与使用声明是两步，写了 family 不代表字体已经下载成功。

字体资源有不同格式，兼容写法需要根据目标浏览器选择。先检查资源地址能否加载，再检查字体名称是否与声明一致。

## 字体图标与精灵图

字体图标把字形用于图标显示，需要字体资源、映射和可访问的名称。装饰图标可从辅助技术中隐藏，但按钮仍要有清楚的名称。

精灵图通过一个资源中的不同区域显示图标：

```css
.sprite {
  display: inline-block;
  width: 20px;
  height: 20px;
  background-image: url("../images/icons.png");
  background-repeat: no-repeat;
  background-position: -40px -20px;
}
```

这些坐标只是演示，实际必须对应自己的资源。图标显示错误时先检查尺寸、位置与背景缩放，不要把别人的精灵图坐标当作通用常量。

## cursor 与布局入口

```css
.action { cursor: pointer; }
.badge-host { position: relative; }
.help { position: fixed; right: 16px; bottom: 16px; }
```

`cursor: pointer` 只改变指针，不让元素自动成为按钮。`relative` 保留正常布局位置，再按偏移显示；`fixed` 常用于固定帮助入口，但其参考框架可能受祖先变换等条件影响。

定位的完整参考对象与脱离文档流行为继续阅读下一章。

## 练习

在列表最前面插入标题，对比 child 与 of-type；检查网络字体加载结果；给一个原生按钮添加图标，再制作固定帮助入口，检查键盘操作和资源路径。
