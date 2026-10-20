---
title: CSS网页实战：新闻与媒体组件
icon: code
---

# CSS网页实战：新闻与媒体组件

内容模块常见的问题是状态切换引起尺寸变化、长标题挤压日期、覆盖层位置不对。本章用新闻列表与媒体卡片把边框、Flex、定位和过渡组合起来。

## 新闻标题与选中状态

```html
<nav class="news-categories" aria-label="新闻分类">
  <a href="/news" aria-current="page">最新</a>
  <a href="/news/events">活动</a>
  <a href="/news/notices">公告</a>
</nav>
```

```css
.news-categories { display: flex; gap: 16px; border-bottom: 1px solid #cccccc; }
.news-categories a { padding: 12px 0; border-bottom: 3px solid transparent; }
.news-categories a[aria-current="page"] { color: #176b5b; border-bottom-color: currentColor; }
```

保留透明边框可以避免切换颜色时新增加边框造成尺寸改变。hover 与选中状态不同，不能用鼠标是否悬停判断当前分类。

这里是分类导航。真正的页内 tabs 还需要对应的键盘、焦点和内容状态管理，不是换几个类名就完成。

## 公告行的宽度分配

```html
<ul class="notice-list">
  <li><span class="label">公告</span><a href="/news/1">一条很长的公告标题</a><time datetime="2026-10-14">10-14</time></li>
</ul>
```

```css
.notice-list { padding: 0; list-style: none; }
.notice-list li { display: flex; align-items: center; gap: 12px; padding: 8px 0; }
.notice-list a { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.notice-list time { flex-shrink: 0; color: #666666; }
```

标题使用剩余空间，日期不被挤碎。完整标题和可访问的链接名称仍应保留，不把省略后的文字当成唯一数据。

## 媒体项先明确图片与覆盖层

```html
<article class="media-item">
  <a class="media-link" href="/media/1">
    <img src="./images/media-cover.jpg" alt="内容封面">
    <span class="media-overlay"><span>观看媒体</span></span>
  </a>
  <h3><a href="/media/1">CSS 布局练习</a></h3>
</article>
```

```css
.media-link { display: block; position: relative; }
.media-link img { display: block; width: 100%; height: auto; }
.media-overlay {
  position: absolute; inset: 0;
  display: flex; align-items: center; justify-content: center;
  color: white; background-color: rgb(0 0 0 / 50%);
  opacity: 0; transition: opacity 180ms ease;
}
.media-link:hover .media-overlay { opacity: 1; }
```

链接本身始终可操作，覆盖层用于悬停反馈。父元素相对定位、覆盖层绝对定位，决定了遮罩覆盖的是哪一块区域；opacity 的变化再通过过渡平滑呈现。

## 公共组件复用哪些东西

标题行、类别标签、媒体项和列表间距可以分别封装。不要把所有内容都塞进一个可配置到难以理解的巨大选择器。

```css
.section-title { display: flex; align-items: center; justify-content: space-between; }
.media-grid { display: flex; flex-wrap: wrap; justify-content: space-between; }
.media-item { width: 30%; }
```

卡片宽度与行内间距要一起计算，确保同一行能容纳预期数量。换行之后再检查最后一行的分布，不要只检查满行效果。

## 练习

用自己的新闻和媒体数据组合页面；测试超长标题、缺失图片、窄屏与键盘焦点。背景坐标和图片尺寸根据自己的资源设置，不复制未经匹配的常量。

