---
title: 纯函数柯里化与函数组合
icon: code
---

# 纯函数柯里化与函数组合

价格计算同时读取全局折扣、修改购物车、更新界面，测试时就必须准备整个页面。函数式思路首先解决的不是语法简短，而是把可计算部分从外部副作用中拆出来。

## 纯函数让输入与结果形成明确关系

```js
function calculateTotal(rows, discount) {
  return rows.reduce((sum, row) => sum + row.price * row.count, 0) * discount;
}
const rows = [{ price: 1000, count: 2 }];
console.log(calculateTotal(rows, 0.8)); // 1600，价格单位为分
```

相同输入得到相同结果，且不改变输入或外部状态，才符合这里的纯函数约定。读取 Date.now、随机数或可变全局配置，会引入隐藏输入；返回值固定但顺手写日志，也仍有可观察副作用。

纯函数不要求返回的是同一对象身份，而是结果符合相同的可观察数据规则。业务系统离不开网络、存储和界面更新；目标是将副作用集中在边界，而不是假装所有代码都必须纯。

## 剩余参数比arguments更适合新工具

```js
function sum(...values) { return values.reduce((a, b) => a + b, 0); }
console.log(sum(1, 2, 3)); // 6
```

arguments 是类数组，rest 是数组且只收集指定位置以后的参数。箭头函数没有自己的 arguments，引用时可能查到外层的。默认参数、rest 和严格模式也会影响历史上 arguments 与形参的映射行为，不应依赖二者互改来传递状态。

函数的 length 不是实际收到的参数个数，而是声明参数的一种计数规则：首个默认参数及其后面不计入，rest 也不计入。使用 length 自动决定业务何时完成，很容易在参数调整后改变行为。

## 柯里化用于分阶段提供上下文

```js
const multiply = rate => value => value * rate;
const applyDiscount = multiply(0.8);
console.log(applyDiscount(100), applyDiscount(200)); // 80 160
```

先提供较稳定的 rate，再对多份数据复用。严格意义的柯里化将多参数函数转成单参数函数序列；bind 预置参数等“部分应用”与之相近，但不是完全相同的概念。不要为了把所有调用写成多个括号而增加理解成本。

```js
function curry(fn, arity) {
  if (!Number.isInteger(arity) || arity < 1) throw new TypeError('需明确正整数参数数量');
  function collect(previous) {
    return (...next) => {
      const args = [...previous, ...next];
      return args.length >= arity ? fn(...args) : collect(args);
    };
  }
  return collect([]);
}
const add = curry((a, b, c) => a + b + c, 3);
console.log(add(1)(2, 3)); // 6
```

这个教学实现明确传 arity，不自动猜 fn.length；它不保留动态 this，不支持占位符，也不提供构造语义。额外参数按 JavaScript 普通调用规则交给 fn。写清楚约束，比把短实现称为万能柯里化更重要。

## 组合要求上一步结果能成为下一步输入

```js
const pipe = (...functions) => input => functions.reduce((value, fn) => fn(value), input);
const normalize = pipe(text => text.trim(), text => text.toLowerCase());
console.log(normalize('  HELLO  ')); // hello
```

这里从左到右执行，所以叫 pipe；常见 compose 从右到左，命名应与实际方向一致。空管道返回原输入，单函数管道只执行一次。普通管道不会等待 Promise，异步组合应使用 Promise 链或 await 明确等待，不能让下一步收到意外的 Promise 对象。

## 实际落地：规则与交互分离

输入处理器负责取值，纯函数负责标准化与计算，提交函数负责网络。这样可以直接给计算函数传固定数据测试，不需要挂载整个页面。若某个工具链比直写两行还难理解，就保留直写；抽象应该帮助读懂规则，而不是展示语法技巧。

## 实验：逐步查看管道结果

::: sandpack#static 数据转换与副作用分开

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>函数组合</title><style>body{margin:16px;font:16px/1.6 sans-serif}input{font:inherit;max-width:100%;box-sizing:border-box}output{display:block;white-space:pre-wrap}</style>
<label>文本 <input id="value" value="  HELLO  "></label><output id="result"></output>
<script type="module">
const trim = value => value.trim(), lower = value => value.toLowerCase();
const pipe = (...fns) => input => fns.reduce((value, fn) => fn(value), input);
const normalize = pipe(trim, lower);
function render() {
  const raw = document.querySelector('#value').value;
  document.querySelector('#result').textContent = '输入：' + JSON.stringify(raw) + '\n去空白：' + JSON.stringify(trim(raw)) + '\n最终：' + JSON.stringify(normalize(raw));
}
document.querySelector('#value').addEventListener('input', render); render();
</script></html>
```

:::
