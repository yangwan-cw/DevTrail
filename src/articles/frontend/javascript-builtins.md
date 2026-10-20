---
title: JavaScript包装类型字符串与数字工具
icon: code
---

# JavaScript包装类型字符串与数字工具

字符串是原始值，为什么能调用方法？toFixed 得到的“数字”为什么加法又拼接？内置工具的价值，需要结合结果类型和数据边界理解。

## 包装机制解决原始值的方法访问

```js
const title = '  JavaScript  ';
const trimmed = title.trim();
console.log(trimmed); // JavaScript
console.log(title);   // 原始字符串没有因此改变
```

访问相应原始值的属性或方法时，语言提供包装相关机制，让它可以使用对应能力。它不意味着变量已经永久变成对象，也不适合给原始字符串随意保存自定义状态。

显式 new String、new Number 创建包装对象又是另一回事。new Boolean(false) 本身是对象，在条件中为真，不能把它与原始布尔 false 当成相同东西。

## 字符串方法为什么返回新结果

字符串值不可变。替换、截取、大小写转换等方法通常返回新字符串，不会自动改变原绑定。

```js
const source = 'hello world';
const next = source.replace('world', 'JavaScript');
console.log(source, next);
```

需要更新状态时，应把返回值赋给合适的绑定。不要调用完方法就假定 source 已变化。

## 查找和截取要明确边界

indexOf 返回位置，找不到为 -1。不能直接写 if (indexOf(...))：位置 0 是假值，而 -1 又是真值。

```js
console.log('JavaScript'.indexOf('Java')); // 0
console.log('JavaScript'.slice(0, 4));     // Java
```

slice 的结束位置不包含在结果中。不同截取 API 对负数与参数的解释可能不同，不能只是改函数名就期待相同结果。

字符串 length 按 UTF-16 代码单元计数，不保证等于用户看到的字符数。涉及昵称长度、emoji 或复杂文字，先定义业务所说的“字符”再选计数方式。

## 数字格式化与数字运算分开

```js
const amount = 12.3;
const label = amount.toFixed(2);
console.log(label, typeof label); // "12.30" string
```

保留小数位是展示格式，不是给浮点运算增加精度。先进行合理的数值计算，最后格式化；不要把格式化文本直接放回计算链。

## Math 的取整方式并不等价

floor 向下取整，ceil 向上取整，round 按对应规则舍入。负数时差异尤其明显，例如 floor(-1.2) 为 -2，不是简单删除小数部分。

Math.random 用于一般随机交互；价格分组、分页、倒计时等场景选择哪个取整方法，应由边界要求决定，而不是随便找到一个返回整数的函数。

### 实验：清理、查找与格式化的返回值

::: sandpack#static 内置方法的结果类型

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>内置方法实验</title><style>body{margin:16px;font:16px/1.6 sans-serif}input{max-width:100%;font:inherit}output{display:block;white-space:pre-wrap;overflow-wrap:anywhere;margin-top:12px}</style>
<label>文本 <input id="text" value="  JavaScript  "></label><output id="result"></output>
<script type="module">
const input = document.querySelector('#text');
function update() {
  const source = input.value;
  const clean = source.trim();
  const formatted = (12.3).toFixed(2);
  document.querySelector('#result').textContent = `原始：${JSON.stringify(source)}\n清理后：${JSON.stringify(clean)}\nJava位置：${clean.indexOf('Java')}\n格式化：${formatted}，类型：${typeof formatted}`;
}
input.addEventListener('input', update);
update();
</script></html>
```

:::

清理后 Java 位于 0，不代表不存在；换成其他文本得到 -1。原始输入仍保留空白，因为 trim 返回新值，而不是修改输入框。

## 实际使用前的三个问题

它是否修改输入，返回什么类型，找不到或非法输入时返回什么？这三条比背完所有字符串方法更能减少业务错误。
