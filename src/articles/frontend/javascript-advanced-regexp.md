---
title: 正则匹配与结构提取
icon: code
---

# 正则匹配与结构提取

当规则只是“包含某个词”，includes 通常更清楚；当规则是“时间标签后跟正文”或“整段内容必须符合指定格式”，正则才开始发挥作用。它将字符位置、重复次数和结构组合成一种可执行的模式。

## 先分清查找、校验与提取

```js
console.log(/\d+/.test('第12章')); // 查找：包含数字即可
console.log(/^\d+$/.test('第12章')); // 校验：false，整段必须是数字
console.log(/第(\d+)章/.exec('第12章')[1]); // 提取：12
```

锚点 ^ 与 $ 约束位置，不消费一个字符；在多行模式 m 下，它们还可匹配行边界。字符类 `[0-9]` 表达一个字符的候选范围，`{2}` 才表示重复两次，`[12]` 不等于“数字十二”。

\d 表达数字字符，\s 表达空白，\w 不应直接当成所有语言的“单词字符”。中文分词也不能简单依赖 \b。字符类别、文本语言和业务规则必须对应。

## 正则字面量和字符串有两层转义差别

```js
const first = /\d+\.\d+/;
const second = new RegExp('\\d+\\.\\d+');
console.log(first.test('3.14'), second.test('3.14')); // true true
```

字面量直接写正则模式；构造器先经过 JavaScript 字符串解析，再进入正则解析。将动态用户文本拼进正则之前，还要处理其中的模式字符。普通关键词查找优先使用字符串 API，不必为了“统一”而引入不必要的动态模式。

## 贪婪与惰性决定尝试顺序

```js
const text = '<b>A</b><b>B</b>';
console.log(text.match(/<b>.*<\/b>/g)); // 一整段
console.log(text.match(/<b>.*?<\/b>/g)); // 两段
```

默认量词倾向先多取再回退，后加 ? 的惰性量词倾向先少取再尝试满足后续规则。惰性不代表正确，也不代表更快。这个例子只是简单文本模式，不是通用 HTML 解析器；嵌套标签、属性与特殊内容应交给真正的解析器。

## 捕获组保留结构，非捕获组只参与组合

```js
const pattern = /^\[(\d{2}):(\d{2})\.(\d{2})\](.*)$/;
const match = pattern.exec('[01:23.45]第一行');
if (match) {
  const [, minute, second, fraction, text] = match;
  const seconds = Number(minute) * 60 + Number(second) + Number(fraction) / 100;
  console.log(seconds, text); // 83.45 第一行
}
```

捕获组依次放入结果，`(?:...)` 可以分组却不额外占据捕获编号。`a|b` 表达选择，常需用组控制选择范围。先取出字段，再做秒数小于 60 等语义检查，避免让一条过长正则承担所有业务规则。

## 带g的test可能有状态

```js
const pattern = /a/g;
console.log(pattern.test('a')); // true
console.log(pattern.test('a')); // false
pattern.lastIndex = 0;
console.log(pattern.test('a')); // true
```

g 和 y 会让匹配使用并更新 lastIndex。复用有状态正则进行独立表单校验，可能出现同样输入时真时假的现象。独立校验一般不需要 g；批量提取可用 matchAll，它要求传入的 RegExp 带 g，并保留每次匹配的捕获组。

## 正则不是越短越专业

嵌套重复、复杂分支和大量回溯可能让不匹配的输入耗时很大。外部文本要限制长度，模式应尽量明确字符范围和边界；复杂格式拆成几步通常比一条“万能正则”好维护。

## 实验：解析时间标签

::: sandpack#static 格式通过不等于字段有效

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>正则提取</title><style>body{margin:16px;font:16px/1.6 sans-serif}input{font:inherit;box-sizing:border-box;max-width:100%}output{display:block;white-space:pre-wrap}</style>
<label>内容 <input id="value" value="[01:23.45]第一行"></label><output id="result"></output>
<script type="module">
function parse() {
  const match = /^\[(\d{2}):(\d{2})\.(\d{2})\](.*)$/.exec(document.querySelector('#value').value);
  const output = document.querySelector('#result');
  if (!match) { output.textContent = '格式不匹配'; return; }
  const [, minute, second, fraction, text] = match;
  if (Number(second) > 59) { output.textContent = '秒数超出范围'; return; }
  output.textContent = '时间：' + (Number(minute) * 60 + Number(second) + Number(fraction) / 100) + '秒\n正文：' + text;
}
document.querySelector('#value').addEventListener('input', parse); parse();
</script></html>
```

:::
