---
title: JavaScript数组与高阶函数
icon: code
---

# JavaScript数组与高阶函数

数组不只是把多个变量放进方括号。列表的顺序、元素身份、修改方式和回调规则，会直接影响商品展示、删除与筛选。

## length 不总是有效元素个数

```js
const values = new Array(3);
console.log(values.length); // 3
console.log(0 in values);   // false
```

单个数字参数创建的是指定长度的稀疏数组，不是一个包含数字 3 的数组。数组空位与显式存入 undefined 也不是完全相同的状态，一些遍历方法会区别处理。

明确列出元素时，字面量 [3] 更容易表达意图。直接缩短 length 可以删除后面的元素，不适合将它当成只读统计字段。

## 修改与派生的边界

push/pop 在末尾添加或删除，shift/unshift 操作头部，splice 可以删除、插入或替换。slice 返回一个片段，不修改原数组；concat 创建组合结果；join 产生字符串。

```js
const items = ['a', 'b', 'c'];
const part = items.slice(0, 2);
items.splice(1, 1);
console.log(part, items); // [a,b] 与 [a,c]
```

片段数组是新的，元素如果是对象，引用仍可能共享。数组变新与内部对象变独立是不同问题。

## 查找时区分位置与元素

indexOf/findIndex 得到位置，失败常为 -1；find 得到第一个符合条件的元素，失败为 undefined。删除前要判断位置是否有效，否则 splice(-1, 1) 会删掉最后一个。

```js
const index = items.indexOf('missing');
if (index !== -1) items.splice(index, 1);
```

对象查找通常应依据业务 id，而不是新建一个内容相同的对象去 indexOf，后者涉及引用身份。

## 高阶函数为什么有用

遍历过程可以稳定复用，而每项怎么处理、怎样算匹配，由回调指定。forEach 用于逐项执行行为，find 在发现首个匹配后就可以停止，不必总扫描完整列表。

```js
function findDense(items, predicate) {
  for (let index = 0; index < items.length; index += 1) {
    if (predicate(items[index], index, items)) return items[index];
  }
  return undefined;
}
```

这是针对普通密集数组的教学实现，不是完整复制所有原生边界行为。自己实现方法时，要区分“理解核心流程”和“实现完整规范”。

## 为什么 forEach 不能直接 break

回调内部 return 结束的是当前回调调用，不会像 for 循环的 break 那样结束整个遍历。需要提前停止时，用适合的查找方法或普通循环，不要把两个返回层级混淆。

回调可以同步执行。一个方法接受回调，不意味着它自动变成异步任务。

## sort 为什么数字排序可能不对

```js
const values = [2, 10, 1];
values.sort((a, b) => a - b);
console.log(values); // [1,2,10]
```

默认排序涉及字符串比较，不是自动识别“看起来都是数字”。比较函数用负、零、正表达相对顺序，不应只返回 true/false。sort/reverse 会修改原数组，需要保留原顺序时先做合适的复制。

### 实验：排序是否影响原列表

::: sandpack#static 原地排序与复制后排序

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>数组修改实验</title><style>body{margin:16px;font:16px/1.6 sans-serif}select{max-width:100%;font:inherit}output{display:block;white-space:pre-wrap;margin-top:12px}</style>
<label>排序方式 <select id="mode"><option value="default">原地默认排序</option><option value="numeric">原地数值排序</option><option value="copy">复制后数值排序</option></select></label><output id="result"></output>
<script type="module">
const mode = document.querySelector('#mode');
function update() {
  const original = [2, 10, 1];
  const target = mode.value === 'copy' ? original.slice() : original;
  if (mode.value === 'default') target.sort();
  else target.sort((a, b) => a - b);
  document.querySelector('#result').textContent = `结果：${target.join(', ')}\n原数组：${original.join(', ')}\n同一数组：${target === original}`;
}
mode.addEventListener('change', update);
update();
</script></html>
```

:::

默认结果是 1,10,2；数值比较结果是 1,2,10；复制方案保留原数组 2,10,1。三种方式分别改变了比较规则或修改对象，不能只看结果列表。

## 实际开发的列表约定

明确哪份数组是原始数据、哪份是展示结果，操作依据稳定 id，派生列表不意外破坏源顺序。长列表还要关注扫描次数，不用“高阶函数”这个名字代替性能判断。
