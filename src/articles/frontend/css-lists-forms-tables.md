---
title: CSS列表、表格与表单练习
icon: code
---

# CSS列表、表格与表单练习

列表、表格和表单都应先有正确结构，再处理样式。本章用这些常见内容练习继承、列表标记和结构选择器，分清内容、外观与提交数据各自的职责。

## 新闻列表：先有结构，再做排版

```html
<ul class="news">
  <li><a href="/news/1">第一条新闻</a><span class="badge">新</span></li>
  <li><a href="/news/2">第二条新闻</a></li>
</ul>
```

```css
.news { margin: 0; padding: 0; list-style: none; color: #333333; }
.news li { padding: 8px 0; }
.news a { color: inherit; }
.badge { margin-left: 8px; color: #b42318; font-size: 12px; }
```

列表语义不因移除项目符号而变成普通容器。公共字号、颜色可以集中设置，链接是否继承则要明确，不能假定所有浏览器默认规则都被父级覆盖。

## 表格边框和结构伪类

```html
<table class="schedule">
  <caption>学习安排</caption>
  <thead><tr><th scope="col">日期</th><th scope="col">主题</th></tr></thead>
  <tbody>
    <tr><th scope="row">周一</th><td>列表</td></tr>
    <tr><th scope="row">周二</th><td>表格</td></tr>
  </tbody>
</table>
```

```css
.schedule { border-collapse: collapse; }
.schedule th, .schedule td { padding: 8px 16px; border: 1px solid #cccccc; }
.schedule tbody tr:nth-child(even) { background-color: #e8f4ef; }
```

`colspan` 合并列，`rowspan` 合并行。合并后应按真实单元格网格检查，不是每一行都必须有相同数量的标签。

对前几行与合并单元格使用结构选择器时，要注意它数的是 DOM 中的元素，不是视觉表格的列号。

## 表单标签与原生行为

```html
<form action="/search" method="get" class="search">
  <label for="keyword">关键词</label>
  <input id="keyword" name="q" type="search" required>
  <button type="submit">搜索</button>
</form>
```

```css
.search input, .search button { font: inherit; }
.search input { padding: 8px; border: 1px solid #666666; }
```

`name` 决定字段名，GET 提交会把字段放入目标 URL 的查询参数。`/search` 需由应用实现，不会仅凭这个例子出现结果页。

## 选择控件和默认状态

```html
<fieldset>
  <legend>通知方式</legend>
  <label><input type="radio" name="channel" value="email" checked>邮箱</label>
  <label><input type="radio" name="channel" value="sms">短信</label>
</fieldset>
<label for="comment">留言</label>
<textarea id="comment" name="comment" rows="4">初始内容</textarea>
<label for="level">阶段</label>
<select id="level" name="level">
  <option value="basic">基础</option>
  <option value="advanced">进阶</option>
</select>
```

同一表单里的同名 radio 属于一组。textarea 的初始文字放在标签之间。按钮应明确 `type`，避免普通操作意外触发表单提交。

不同类型控件有自身行为与浏览器实现，不能因为它看起来像方框就只按普通 `div` 处理。HTML 负责控件类型和提交字段，CSS 负责它的呈现。

## 练习

制作新闻列表与日程安排表，练习继承、单元格合并和隔行样式；再做搜索表单，用 Network 查看提交地址与字段，明确结构、样式、数据各自负责的内容。
