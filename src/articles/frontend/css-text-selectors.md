---
title: CSS文字、字体与选择器
icon: code
---

# CSS文字、字体与选择器

文字排版决定内容是否容易阅读，选择器决定规则作用于谁。先把字号、行高和对齐的职责分清，再用选择器精确表达元素之间的关系。

## 文本属性：从内容到行内呈现

```html
<article class="note">
  <h1>CSS Study Notes</h1>
  <p>今天学习文字装饰、缩进和对齐。</p>
  <a href="/notes">全部笔记</a>
</article>
```

```css
.note h1 { text-transform: uppercase; }
.note p { text-indent: 2em; }
.note a { text-decoration: underline; }
```

| 属性 | 作用 | 常见值 |
| --- | --- | --- |
| `text-decoration` | 文字装饰线 | `underline`、`line-through`、`none` |
| `text-transform` | 按语言规则转换大小写 | `uppercase`、`lowercase`、`capitalize` |
| `text-indent` | 首行缩进 | `2em`、长度、百分比 |
| `letter-spacing` | 字符间距 | `normal`、长度 |
| `word-spacing` | 单词间距 | `normal`、长度 |

大小写转换是显示处理，不意味着源文本被修改。`2em` 缩进随当前元素字号变化，不能把它理解成固定两个空格。中文全文通常不需要通过增大字符间距来制造缩进。

## text-align 对齐的对象是什么

```html
<div class="container">
  <span>这段文字会居中。</span>
  <div class="block">这个块并不会因此在父容器中居中。</div>
</div>
```

```css
.container { text-align: center; }
.block { width: 220px; background-color: #e8f4ef; }
```

`text-align` 对齐块容器中的行内级内容，不是把所有子元素移动到中央。图片保持行内级参与排布时，也能作为行内内容参与这种对齐；块级子元素居中要另行处理。

`justify` 尝试两端对齐，最后一行通常不会按同样方式拉伸。不要为了对齐机械填充空格。

### 实验：对齐文字与对齐盒子

::: sandpack#static 观察 text-align 的作用范围

@file /index.html [active]

```html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>文本对齐实验</title>
<link rel="stylesheet" href="/style.css">
<div class="controls">父级对齐：<select id="align">
<option>center</option>
<option>left</option>
<option>right</option>
<option>justify</option>
</select>　块元素宽度：<input id="width" type="range" min="120" max="360" value="220">
<output id="value">220px</output>
</div>
<div class="panel">
<span class="inline">行内文字与行内内容</span>
<div class="block">我是一个固定宽度的块元素。父级的 text-align 可以对齐我的文字，但不会移动我的盒子。</div>
</div>
<script src="/script.js">
</script>
</html>
```

@file /style.css

```css
body {
  font:16px/1.6 system-ui,sans-serif;
  padding:20px;
  color:#26332f
}
.panel {
  width:100%;
  max-width:520px;
  border:1px solid #9bb8aa;
  padding:16px;
  text-align:center;
  background:#f2f7f4
}
.inline {
  padding:4px;
  background:#d8eee3
}
.block {
  width:220px;
  margin-top:12px;
  padding:8px;
  background:#f6e9c9;
  text-align:left
}
.controls {
  margin-bottom:12px
}
```

@file /script.js

```js
const panel=document.querySelector('.panel'),
  block=document.querySelector('.block'),
  select=document.querySelector('#align'),
  range=document.querySelector('#width'),
  value=document.querySelector('#value');
select.onchange=()=>panel.style.textAlign=select.value;
range.oninput=()=>{block.style.width=range.value+'px';
value.value=range.value+'px'}
```

:::

## 字体属性和字体回退

```css
.note {
  font-family: "PingFang SC", "Microsoft YaHei", sans-serif;
  font-size: 18px;
  font-weight: 400;
  font-style: normal;
  line-height: 1.6;
}
.note h1 { font-weight: 700; }
```

`font-family` 是候选列表，不保证第一种字体在每台设备上存在。名称包含空格时使用引号，最后提供通用字体族。

`font-weight` 表示字重，`font-style` 表示正体、斜体等。实际效果还取决于字体是否有相应字形；不要把数值加大误当作必定有无限多档字重。

`font-variant: small-caps` 可以呈现小型大写字母效果，实际显示还取决于字体与文字内容。

### 实验：字体候选列表与字重

::: sandpack#static 调整字体声明并观察回退

@file /index.html [active]

```html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>字体回退实验</title>
<link rel="stylesheet" href="/style.css">
<div class="controls">
<label>字体栈 <select id="family">
<option value='system-ui, sans-serif'>system-ui, sans-serif</option>
<option value='"PingFang SC", "Microsoft YaHei", sans-serif'>PingFang SC, Microsoft YaHei, sans-serif</option>
<option value='serif'>serif</option>
<option value='monospace'>monospace</option>
</select>
</label>
<label>字重 <input id="weight" type="range" min="100" max="900" step="100" value="400">
<output id="weightOut">400</output>
</label>
<label>
<input id="italic" type="checkbox">斜体</label>
</div>
<div class="sample" id="sample">文字排版 Typography 123<br>同一字体栈也可能为中英文选择不同字体。</div>
<p class="hint" id="result">
</p>
<script src="/script.js">
</script>
</html>
```

@file /style.css

```css
body {
  font:16px/1.6 system-ui,sans-serif;
  padding:20px;
  color:#26332f
}
.sample {
  max-width:560px;
  margin-top:14px;
  padding:20px;
  border:1px solid #b7c8bf;
  background:#f5f8f6;
  font-size:28px
}
.controls {
  display:grid;
  gap:10px;
  max-width:560px
}
.hint {
  font-size:14px;
  color:#52635b
}
```

@file /script.js

```js
const family=document.querySelector('#family'),
  weight=document.querySelector('#weight'),
  weightOut=document.querySelector('#weightOut'),
  italic=document.querySelector('#italic'),
  sample=document.querySelector('#sample'),
  result=document.querySelector('#result');
function update() {
sample.style.fontFamily=family.value;
sample.style.fontWeight=weight.value;
sample.style.fontStyle=italic.checked?'italic':'normal';
weightOut.value=weight.value;
result.textContent='浏览器报告的计算字体栈：'+getComputedStyle(sample).fontFamily+'。实际采用的字形还取决于设备上安装的字体。'}family.onchange=update;
weight.oninput=update;
italic.onchange=update;
update();
```

:::

## line-height 与单行居中

```css
.single-line {
  height: 48px;
  line-height: 48px;
}
.article-text {
  font-size: 18px;
  line-height: 1.6;
}
```

让行高与固定高度相等，是单行内容居中的常见练习；多行内容不能直接套用。行高不是字体实际字形高度。

正文常使用无单位比例，避免继承固定计算长度后子元素字号变化却沿用不合适的行高。

### 实验：字号变化时行高如何跟随

::: sandpack#static 比较字体设置与继承行高

@file /index.html [active]

```html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>字体与行高实验</title>
<link rel="stylesheet" href="/style.css">
<label>子级字号 <input id="size" type="range" min="18" max="40" value="30">
<output id="sizeOut">30px</output>
</label>　<label>
<input id="percent" type="checkbox">父级使用 150% 行高</label>
<div class="card parent" id="parent">父元素 20px / 1.5<div class="child" id="child">子元素通过父级继承行高<br>第二行文字展示行盒间距</div>
<div class="child fixed" id="fixed">这里把行高固定为 30px<br>字号变化时观察行距</div>
</div>
<p id="result">
</p>
<script src="/script.js">
</script>
</html>
```

@file /style.css

```css
body {
  font:16px/1.6 system-ui,sans-serif;
  padding:20px;
  color:#26332f
}
.card {
  max-width:520px;
  padding:16px;
  border:1px solid #b7c8bf;
  background:#f5f8f6
}
.parent {
  font-size:20px;
  line-height:1.5
}
.child {
  font-size:30px;
  margin:8px 0;
  padding:8px;
  background:#e1f0e8
}
.fixed {
  line-height:30px;
  background:#f8edcf
}
```

@file /script.js

```js
const size=document.querySelector('#size'),
  parent=document.querySelector('#parent'),
  child=document.querySelector('#child'),
  fixed=document.querySelector('#fixed'),
  out=document.querySelector('#sizeOut'),
  percent=document.querySelector('#percent'),
  result=document.querySelector('#result');
function update() {
child.style.fontSize=size.value+'px';
fixed.style.fontSize=size.value+'px';
parent.style.lineHeight=percent.checked?'150%':'1.5';
out.value=size.value+'px';
result.textContent='子级计算行高：'+getComputedStyle(child).lineHeight+'；固定行高：'+getComputedStyle(fixed).lineHeight}size.oninput=update;
percent.onchange=update;
update();
```

:::

## font 缩写的顺序

```css
.note {
  font: italic 600 18px/1.6 "PingFang SC", sans-serif;
}
```

字号与字体族是常见缩写中的必要部分，`/1.6` 指定行高。缩写会重置所包含但未写出的子属性，不能把它理解成只改变自己写出的那几个字段。

## 选择器怎样匹配元素

```css
* { box-sizing: border-box; }
p { color: #333333; }
.note { font-size: 18px; }
#page-title { color: #176b5b; }
input[type="email"] { border-color: #176b5b; }
```

通配、元素、类、ID、属性选择器分别按不同条件匹配。属性选择器还有 `^=`、`$=`、`*=` 等前缀、后缀和包含匹配，不能把它们混同为完全相等。

## 后代、子代与兄弟

```css
.note p { color: #333333; }      /* 任意层级的后代p */
.note > p { font-size: 18px; }   /* 直接子代p */
h2 + p { text-indent: 0; }      /* 紧随h2的相邻兄弟p */
h2 ~ p { line-height: 1.6; }    /* 后面所有匹配的兄弟p */
```

关系由 DOM 决定，不由源码是否换行决定。`+` 与 `~` 都要求同一个父节点，而且只匹配目标元素之后的兄弟。

### 实验：选择器关系由 DOM 决定

::: sandpack#static 切换选择器观察命中元素

@file /index.html [active]

```html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>关系选择器实验</title>
<link rel="stylesheet" href="/style.css">
<label>选择器 <select id="selector">
<option value=".list p">.list p（所有后代）</option>
<option value=".list > p">.list &gt; p（直接子代）</option>
<option value="h2 + p">h2 + p（紧邻兄弟）</option>
<option value="h2 ~ p">h2 ~ p（后续兄弟）</option>
</select>
</label>　<label>
<input id="nest" type="checkbox">把一段移入 section</label>
<div class="list">
<h2>今日笔记</h2>
<p>标题后面的第一段</p>
<div id="wrap">
<p>普通段落</p>
<section class="nested">
<p>嵌套在 section 里的段落</p>
</section>
</div>
<p>列表末尾</p>
</div>
<p id="explain">
</p>
<script src="/script.js">
</script>
</html>
```

@file /style.css

```css
body {
  font:16px/1.6 system-ui,sans-serif;
  padding:20px;
  color:#26332f
}
.list {
  max-width:520px;
  padding:16px;
  border:1px solid #b7c8bf
}
.list p {
  padding:8px;
  margin:8px 0;
  background:#f1f4f2
}
.hit {
  background:#d7efe3!important;
  color:#145b42;
  font-weight:700;
  outline:2px solid #51a77e
}
.nested {
  margin:8px;
  padding:8px;
  border-left:3px solid #9ab7a8
}
```

@file /script.js

```js
const root=document.querySelector('.list'),
  select=document.querySelector('#selector'),
  wrap=document.querySelector('#wrap'),
  nest=document.querySelector('#nest'),
  explain=document.querySelector('#explain');
function update() {
root.querySelectorAll('.hit').forEach(el=>el.classList.remove('hit'));
root.querySelectorAll(select.value).forEach(el=>el.classList.add('hit'));
explain.textContent='当前命中 '+root.querySelectorAll(select.value).length+' 个元素。'}select.onchange=update;
nest.onchange=()=>{const p=wrap.querySelector('p');
if(nest.checked){const section=document.createElement('section');
section.className='nested';
wrap.insertBefore(section,p);
section.append(p)}else{const section=wrap.querySelector('section');
if(section){wrap.insertBefore(p,section);
section.remove()}}update()}
update();
```

:::

## 交集、列表与动态伪类

```css
.note.featured { background-color: #e8f4ef; }
h1, h2 { color: #176b5b; }
a:hover { color: #b42318; }
```

`.note.featured` 要求同时具有两个类；逗号表示分别匹配。`.note .featured` 中的空格则意味着后代关系，是另一个条件。

链接的访问、悬停和按下状态各有用途。练习时逐个触发状态，观察规则的书写顺序怎样影响最终颜色。

### 实验：属性选择器与动态伪类

::: sandpack#static 组合表单选择器与交互状态

@file /index.html [active]

```html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>属性与伪类实验</title>
<link rel="stylesheet" href="/style.css">
<form class="form">
<label>姓名（必填）<input name="name" placeholder="输入姓名" required>
</label>
<label>邮箱<input type="email" placeholder="name@example.com">
</label>
<label>个人主页<input type="url" placeholder="https://example.com">
</label>
<button>提交示例</button>
<p id="message">点击输入框，再用 Tab 切换焦点。</p>
</form>
<script src="/script.js">
</script>
</html>
```

@file /style.css

```css
body {
  font:16px/1.6 system-ui,sans-serif;
  padding:20px;
  color:#26332f
}
.form {
  max-width:500px;
  padding:18px;
  border:1px solid #b7c8bf;
  border-radius:10px
}
.form input {
  display:block;
  width:100%;
  box-sizing:border-box;
  margin:6px 0 14px;
  padding:10px;
  border:1px solid #9aa9a1;
  border-radius:6px
}
.form input[type="email"] {
  background:#f0f7f3
}
.form input[required] {
  border-left:4px solid #287653
}
.form input:focus {
  outline:3px solid #b7dfc9;
  border-color:#287653
}
.form button {
  padding:9px 14px;
  border:0;
  border-radius:6px;
  background:#287653;
  color:white;
  cursor:pointer
}
.form button:hover {
  background:#174d37
}
.form button:active {
  transform:translateY(1px)
}
```

@file /script.js

```js
document.querySelector('form').onsubmit=e=>{e.preventDefault();
document.querySelector('#message').textContent='表单已拦截提交；观察必填与邮箱格式校验。'}
```

:::

## 练习与观察

为前面的文章片段依次设置标题字重、段落缩进、正文行高和链接状态。再把 `.note p` 改成 `.note > p`，嵌套一层 `section`，观察哪些段落不再匹配。

打开 Styles 和 Computed，对照“匹配了哪些规则”与“最终得到了什么值”，不要靠肉眼猜继承或覆盖。
