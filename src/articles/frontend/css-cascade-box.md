---
title: CSS层叠、优先级与继承
icon: code
---

# CSS层叠、优先级与继承

写了规则却没有得到预期结果，通常需要依次检查继承、覆盖关系、显示类型和盒模型。理解这几条规则，比反复追加样式更容易定位问题。

## 为什么需要层叠与继承两套规则

同一个元素可能同时匹配标签、类名、ID 和内联样式，需要一套规则解决“多个值选哪个”，这就是层叠。另一方面，给文章设置正文颜色后，不应该每个段落都重写一次，因此还需要继承，把某些父级计算结果传给子级。

两者不是一场混合比赛。浏览器先为**当前元素的当前属性**寻找有效声明；没有相应层叠结果时，才按属性的继承性或初始值补齐。父元素上的 ID 权重不会附着在继承值上，继续与子元素选择器比大小。

```html
<article id="article"><p>这段文字是什么颜色？</p></article>
```

```css
#article { color: #176b5b !important; }
p { color: #b42318; }
```

段落是红色。第一条声明命中的是 article，第二条命中 p；父元素的重要声明决定父元素的颜色，不会把孩子自己的声明一起覆盖。把 p 的规则删除后，段落才继承绿色。

## 判断一条声明的完整路径

1. 先看样式表是否加载、条件是否成立、选择器是否匹配、语法是否有效。
2. 再看来源和重要性等层叠条件，而不是立刻算选择器权重。
3. 在可比较的声明之间比较优先级，相同时再看书写顺序。
4. 当前属性没有层叠结果时，才使用继承值或初始值。
5. 得到值之后，还要看属性是否适用于当前布局，例如普通行内 span 的 width。

本文数值实验限定在同一来源、未使用层叠层、没有动画与过渡干预的普通作者样式中。实际项目存在这些机制时，应先查看它们的排序条件，不能把这里的选择器比较当成完整层叠算法。

### 选择器优先级：逐列比较，不做加法

当两条声明已经进入同一层叠条件的比较，并且都作用于**同一个元素、同一个属性**时，才比较选择器优先级。可以把选择器记成三个计数：

| 选择器部分 | 计数内容 | 例子 |
| --- | --- | --- |
| 第一列：ID | ID 选择器 | `#article` |
| 第二列：类 | 类、属性、伪类选择器 | `.note`、`[open]`、`:hover` |
| 第三列：类型 | 元素、伪元素选择器 | `p`、`::before` |

把三列写成 `(ID, 类, 类型)`，从左到右比较；第一处不同就分出胜负。**它不是十进制分数，不能把各列相加。**

```css
.note.warning p { color: seagreen; } /* (0, 2, 1) */
#article p      { color: tomato; }   /* (1, 0, 1) */
```

两条规则都选中同一个段落时，第二条胜出：第一列 `1 > 0`，后面的列不再参与比较。即使第一条再加很多类，也不能“凑够一个 ID”：`(0, 20, 1)` 仍小于 `(1, 0, 1)`。

组合符和通配符不计数：`.card > p` 与 `.card p` 的优先级相同；`* p` 中只有 `p` 计入类型列。

几个容易漏掉的伪类规则：`:hover` 这类普通伪类计入第二列；伪元素 `::before` 计入第三列。`:is()`、`:not()`、`:has()` 本身不增加计数，它们采用参数列表中优先级最高的选择器；`:where()` 连同参数的优先级始终为零。

内联样式单独处理，不要把它硬塞成“第四列加 1000”。在普通作者声明之间比较时，元素上的内联普通声明高于样式表中的普通声明；样式表中的作者 `!important` 则高于内联普通声明。若双方都是重要声明，仍需先按层叠规则比较，再比较适用的优先级。

### 实验：逐列算一次，观察最终颜色

::: sandpack#static 选择器优先级不是数字相加

@file /index.html [active]

```html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>选择器优先级实验</title>
<link rel="stylesheet" href="/style.css">
<main class="demo id-case">
  <h2>同一个段落，哪条规则胜出？</h2>
  <p id="article" class="note warning">检查我的文字颜色</p>
  <label>场景
    <select id="case">
      <option value="id">一个 ID 对两个类</option>
      <option value="tie">优先级相同，看书写顺序</option>
      <option value="where">:where() 的优先级为零</option>
    </select>
  </label>
  <output id="result" aria-live="polite"></output>
</main>
<script src="/script.js"></script>
</html>
```

@file /style.css

```css
body {
  margin: 0;
  padding: 24px;
  color: #26332f;
  font: 16px/1.6 system-ui, sans-serif;
}

.demo {
  max-width: 560px;
  padding: 20px;
  border: 1px solid #b7c8bf;
  border-radius: 12px;
  background: #f5f8f6;
}

.demo p {
  padding: 12px;
  border-radius: 6px;
  background: white;
}

.demo.id-case #article {
  color: tomato;
}

.demo.id-case .note.warning {
  color: seagreen;
}

.demo.tie #article.note {
  color: tomato;
}

.demo.tie #article.warning {
  color: seagreen;
}

.demo.where #article {
  color: tomato;
}

.demo.where :where(#article) {
  color: seagreen;
}

output {
  display: block;
  margin-top: 16px;
  font-weight: 600;
}
```

@file /script.js

```js
const demo = document.querySelector('.demo');
const example = document.querySelector('#article');
const picker = document.querySelector('#case');
const result = document.querySelector('#result');

function update() {
  demo.classList.remove('id-case', 'tie', 'where');
  demo.classList.add(picker.value === 'id' ? 'id-case' : picker.value);

  const color = getComputedStyle(example).color;
  const decoration = getComputedStyle(example).textDecorationLine;
  result.textContent = `计算颜色：${color}；文字装饰：${decoration}`;
}

picker.addEventListener('change', update);
update();
```

:::

### 为什么最后一条不一定赢

```css
.note.warning { color: #b42318; }
.note { color: #176b5b; }
```

后面的规则匹配范围更广，但优先级更低，不会仅凭位置靠后就覆盖前者。书写顺序是前面条件打平后的决胜因素，不是第一判断条件。

### 为什么重要声明仍要比较

两个声明都带 `!important` 时，并不会互相抵消，再回到“普通规则”；它们仍在重要声明之间继续比较。日常排查应先找到实际赢家，而不是再添加第三条 important。

## 继承的是计算结果，不总是原始字符串

```css
.parent { font-size: 20px; line-height: 1.5; }
.child { font-size: 30px; }
```

无单位行高 1.5 可以被继承，子元素按自己的 30px 字号得到 45px 行高。若父元素改成 `line-height: 150%`，它先按父级字号算为 30px，子元素继承这个长度，即便自己的字号已变为 30px。

这是无单位行高在嵌套排版中的重要价值：比例能够跟随子元素字号，而不是把父元素计算出的固定行高传遍后代。

`font-size: 1.2em` 自身则按父级字号计算。父级已经算成 24px，子元素没有字号声明时继承 24px，不会每嵌套一层自动再乘一次 1.2。

## 缩写也会参与覆盖

```css
.banner { background-image: url("./cover.jpg"); }
.banner { background: #e8f4ef; }
```

后面的 background 不只设置背景颜色，它还会把所包含但没有写出的子属性重置，包括背景图片。遇到“图片突然消失”，要检查缩写产生的覆盖，而不是只搜索 background-image。

### 实验：当前声明与继承值的边界

::: sandpack#static 优先级与继承的对照

@file /index.html [active]

```html
<!DOCTYPE html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>层叠与继承实验</title>
<style>
body { margin: 16px; font: 16px/1.6 sans-serif; }
#parent { color: #176b5b !important; font-size: 20px; line-height: 1.5; }
#parent p { margin: 12px 0; padding: 12px; background: #eef2f1; font-size: 30px; }
p.direct { color: #b42318; }
p { color: #333; }
</style>
<label><input id="own" type="checkbox" checked>子元素有自己的颜色声明</label><br>
<label><input id="percent" type="checkbox">父元素行高改为150%</label>
<div id="parent"><p class="direct">父元素 important 不会覆盖我的直接声明。</p></div>
<output id="result"></output>
<script type="module">
const own = document.querySelector('#own');
const percent = document.querySelector('#percent');
const parent = document.querySelector('#parent');
const text = parent.querySelector('p');
function update() {
  text.style.color = own.checked ? '' : 'inherit';
  parent.style.lineHeight = percent.checked ? '150%' : '1.5';
  const style = getComputedStyle(text);
  document.querySelector('#result').textContent = `颜色：${style.color}；行高：${style.lineHeight}`;
}
own.addEventListener('change', update);
percent.addEventListener('change', update);
update();
</script></html>
```

:::

取消子元素独立颜色后，实验用 inherit 显式取父级颜色。切换行高，观察 45px 与 30px 的差别；它不是子元素字号变化，而是继承值的计算时机不同。

## 伪元素：选择元素呈现的一部分

```html
<p class="summary">这是一段足够长的文字，可以观察首行与首字母效果。</p>
<p class="required">邮箱</p>
```

```css
.summary::first-line { color: #176b5b; }
.summary::first-letter { font-size: 32px; }
.required::before { content: "* "; color: #b42318; }
.required::after { content: "（必填）"; }
```

`::first-line` 取决于实际行布局，不是 HTML 中的第一行源码。`::before` 与 `::after` 创建生成内容，通常需要 `content`。

不能让生成内容成为表单唯一的标签或关键业务信息；这类内容的语义与可访问性需要谨慎处理。

## 继承不是复制所有属性

```html
<article class="note"><p>继承父级的文字设置。</p></article>
```

```css
.note { color: #176b5b; font-size: 18px; border: 1px solid #333333; }
```

段落通常继承文字颜色和字号，不会自动获得同样的边框。子元素有自己的有效声明时，要按它的规则处理，不是始终被父级覆盖。

`inherit` 可以显式取父元素值，例如 `border: inherit`。这与属性默认是否继承是两回事，练习时一次改变一个字段。

## 层叠先决定候选规则，优先级不是唯一条件

```css
p { color: #333333; }
.note p { color: #176b5b; }
```

在普通作者样式中比较相同重要性的声明时，先比较选择器优先级：ID、类/属性/伪类、类型/伪元素依次比较。优先级相同，再看书写顺序。不能把这些类别简单相加成一个十进制数字。

`!important` 会提高声明的重要性，但不适合当成日常覆盖手段。先确认哪条规则生效，再决定是否需要修改选择器或组织顺序。

## display 改变参与布局的方式

```css
.block { display: block; }
.inline { display: inline; }
.inline-box { display: inline-block; width: 160px; }
```

块级、行内级是布局行为，不是 HTML 语义本身。普通非替换行内元素无法像块盒那样直接设置宽高；`inline-block` 可以设置尺寸，同时以行内级盒参与排布。

## 四种常见“隐藏”并不相同

| 写法 | 是否保留布局空间 | 注意点 |
| --- | --- | --- |
| `display: none` | 不保留 | 不生成相应布局盒 |
| `visibility: hidden` | 保留 | 不应当作普通可见控件操作 |
| `opacity: 0` | 保留 | 仍可能接收点击和焦点 |
| 文字或背景颜色 alpha 为 0 | 保留 | 只透明化指定颜色，不会隐藏全部子内容 |

选择隐藏方式时，先问两个问题：元素是否继续占据空间，子内容是否也要一起隐藏。外观看起来相似，不代表布局行为相同。

## 盒模型的四层

完整尺寸推导与可运行计算实验见 [盒模型与尺寸计算](./css-box-sizing.md)。下面保留基本结构，便于理解声明怎样作用于布局盒。

内容、内边距、边框、外边距分别承担不同角色。先用下面的例子观察：

```html
<div class="box">盒模型练习</div>
```

```css
.box {
  width: 240px;
  padding: 16px;
  border: 2px solid #176b5b;
  margin: 24px;
  background-color: #e8f4ef;
}
```

默认 `content-box` 下，边框盒宽度为 `240 + 16 × 2 + 2 × 2 = 276px`。外边距不是边框盒宽度的一部分，还要结合布局分析占据的空间。

`padding: 8px 16px` 表示上下 8、左右 16；四个值依次是上、右、下、左。`border` 可以组合宽度、样式和颜色。

## 样式没生效怎么排查

先检查样式表是否加载、选择器是否匹配、声明是否有效、是否被覆盖，再检查属性是否适用于当前布局类型。不要用随机增加选择器或 `!important` 代替定位。

练习：对子元素设置自己的颜色，再移除；将 `.box` 的 `display` 改成 `inline`；逐个开关 padding 和 border，在开发工具中观察尺寸。
