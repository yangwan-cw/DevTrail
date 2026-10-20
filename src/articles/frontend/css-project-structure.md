---
title: CSS网页实战：规范与整体布局
icon: code
---

# CSS网页实战：规范与整体布局

搭建页面时，先划分区域，再写区域内部的内容。顶部、导航、新闻和下载入口有不同职责；公共宽度与模块样式分开，后续修改才不会牵动整页。

## 开发前先拆结构

先识别 top、header、main-news 和 download 等区域，确认各自的职责、宽度、背景与重复元素，再写细节。

```text
page/
├── index.html
├── css/
│   ├── reset.css
│   ├── common.css
│   └── home.css
└── images/
```

公共规则和页面规则分别维护。只因为两个元素颜色相同就抽出组件，可能让毫不相关的内容产生耦合；复用应依据真实职责。

## 基础重置要有范围

```css
*, *::before, *::after { box-sizing: border-box; }
body { margin: 0; }
button, input { font: inherit; }
img { max-width: 100%; }
```

这个例子没有删除所有列表、标题、焦点和边框。重置是为了统一可控的基础，不是取消全部原生可用性。

## 内容容器与全宽背景

```html
<header class="page-header">
  <div class="page-width header-content">
    <a href="/">布局练习</a>
    <nav aria-label="主导航"><a href="/news">新闻</a><a href="/media">媒体</a></nav>
    <a href="/account">账号</a>
  </div>
</header>
```

```css
.page-width { width: min(1200px, calc(100% - 32px)); margin-inline: auto; }
.page-header { background-color: #17212b; color: white; }
.header-content { display: flex; align-items: center; gap: 24px; min-height: 80px; }
.header-content nav { flex: 1; display: flex; gap: 24px; }
.page-header a { color: inherit; }
```

背景可以铺满页面，里面的内容单独约束宽度。不同区域可以采用不同内容宽度，但固定数字不是所有页面的通用尺寸。

## 首屏区域先做大关系

```html
<main class="page-width">
  <section class="news-section" aria-label="最新内容">
    <div class="banner">轮播内容区域</div>
    <div class="news"><h2>最新新闻</h2><p>新闻摘要。</p></div>
    <aside class="download"><a href="/download">下载入口</a></aside>
  </section>
</main>
```

```css
.news-section { display: flex; gap: 16px; }
.banner { flex: 2; min-width: 0; }
.news { flex: 1; min-width: 0; }
.download { flex: 0 0 180px; }
@media (max-width: 800px) { .news-section { flex-direction: column; } }
```

这段是抽取布局关系后重新编写的例子。分栏之后再处理标题、背景和按钮，避免边画图标边改整体尺寸。

## CSS 顺序服务阅读

样式可以先写布局定位，再写尺寸与间距，最后写文字、背景和状态。统一顺序是为了更快找到声明，具体顺序与团队已有约定一致即可。

```css
.download-link {
  display: block;
  min-height: 48px;
  padding: 12px 16px;
  font-size: 16px;
  color: white;
  background-color: #176b5b;
}
```

不要把命名越长当成职责越清晰。深层选择器依赖具体结构，调整 HTML 时容易失效；应控制不必要的层级依赖。

## 练习与检查

用自己的内容做顶部和首屏，暂不使用原站图片。检查容器宽度、长文字、缩放和窄屏；再分别接入 logo、背景与下载入口。图片若用于识别品牌，应保留可访问名称。

