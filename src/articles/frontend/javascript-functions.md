---
title: JavaScript函数参数递归与回调
icon: code
---

# JavaScript函数参数递归与回调

函数不是为了少写几行而存在。它把一个行为的输入、输出和内部过程集中起来，使调用者可以依赖稳定的约定，而不必了解全部细节。

## 参数和返回值建立使用约定

```js
function calculateTotal(priceCents, quantity) {
  return priceCents * quantity;
}
const total = calculateTotal(9900, 2); // 19800
```

形参是函数内部的名字，实参是调用时提供的值。缺少实参时对应参数可能为 undefined；多传参数也不意味着自动报错。输入有效性仍需根据业务检查。

没有执行带值的 return，函数通常返回 undefined。console.log 只是输出，不会自动让调用者得到你打印的值。

## 对象参数为什么会被改动

```js
function increase(item) { item.quantity += 1; }
const item = { quantity: 1 };
increase(item);
console.log(item.quantity); // 2
```

参数传入的是值；当这个值是对象引用时，双方可以访问同一个对象。重新给参数赋一个新对象，和修改原对象属性，不是同一个操作，详见 [对象引用](./javascript-objects.md)。

先约定函数是否允许修改输入，避免名称看起来是查询，实际却把调用方状态改掉。

## 声明与表达式的时机不同

函数声明与把函数值赋给变量，是不同创建方式。函数表达式依赖赋值完成后才能按预期调用，不要把各种“提升”概括成源码被整体搬到最上面。

```js
const formatPrice = function(priceCents) {
  return `${(priceCents / 100).toFixed(2)}元`;
};
```

格式化返回的是字符串，适合展示；不要再拿它参与数值累计。

## arguments 为什么不是普通数组

普通函数可以通过 arguments 访问实际传入参数。它是类数组对象，不能只因为有索引和 length 就认定它支持所有数组方法。

新代码可按需要使用剩余参数，将变长输入明确收集为数组。箭头函数也没有自己的 arguments；不要在更换函数写法时忘记这一行为差异。

## 递归解决什么问题

当问题能拆成“当前这一层 + 同类的更小问题”，递归可以直接表达结构，例如计算阶乘或遍历树。

```js
function factorial(n) {
  if (n === 0) return 1;
  return n * factorial(n - 1);
}
```

这里有两个不可缺少的条件：终止条件明确，下一次调用更接近终止条件。n=3 时先形成 3×2×1×1 的依赖链，再逐层返回结果。

负值、小数或很大的输入都需要限制。递归深度受运行环境影响，不能认为“形式正确”就能处理任意深度的数据。

朴素斐波那契递归会重复计算许多相同子问题。它适合理解递归，不应因为写法短就当成大规模计算的高效实现；循环或避免重复工作的方案可能更合适。

## 回调不是自动异步

函数可以作为值传入另一个函数，让后者在合适位置调用它。回调解决的是“把部分行为交给调用方指定”，不是自动延迟执行。

```js
function select(items, predicate) {
  const result = [];
  for (const item of items) {
    if (predicate(item)) result.push(item);
  }
  return result;
}
console.log(select([1, 2, 3], value => value > 1)); // [2, 3]
```

此回调是同步调用。事件回调通常由环境在事件发生时调用，时机不同。传入 handler 与 handler() 也不同：前者传函数，后者先调用并传返回值。

### 实验：观察递归调用与返回的两个方向

::: sandpack#static 递归先深入再返回

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>递归调用实验</title><style>body{margin:16px;font:16px/1.6 sans-serif}input{max-width:100%;font:inherit}output{display:block;white-space:pre-wrap;margin-top:12px}</style>
<label>阶乘输入 <input id="value" type="number" min="0" max="10" value="3"></label><output id="result"></output>
<script type="module">
const input = document.querySelector('#value');
function update() {
  const n = Number(input.value);
  if (input.value === '' || !Number.isInteger(n) || n < 0 || n > 10) {
    document.querySelector('#result').textContent = '请输入0到10的整数'; return;
  }
  const trace = [];
  function factorial(value) {
    trace.push(`调用 ${value}`);
    const answer = value === 0 ? 1 : value * factorial(value - 1);
    trace.push(`返回 ${value} → ${answer}`);
    return answer;
  }
  const result = factorial(n);
  document.querySelector('#result').textContent = `结果：${result}\n${trace.join('\n')}`;
}
input.addEventListener('input', update);
update();
</script></html>
```

:::

观察调用从 3 到 0，返回从 0 到 3。每次调用有自己的参数与局部状态，不是同一个 value 在一个循环里反复被覆盖。

## 高质量函数的检查点

名字表达行为，参数有约定，返回值稳定，副作用明确。把验证、计算与展示分开，测试就能围绕输入输出进行，而不是必须打开整页才能判断正确与否。
