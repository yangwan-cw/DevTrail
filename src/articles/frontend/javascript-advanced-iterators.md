---
title: 迭代协议与生成器
icon: code
---

# 迭代协议与生成器

数组、集合和自定义对象的数据结构各不相同，遍历代码却不应该为每一种容器重写。迭代协议将“内部怎么存”与“外部怎么逐项读取”分开，让 for...of、展开语法与解构使用同一套入口。

## 迭代器与可迭代对象是两个角色

迭代器提供 next()，每次返回一个对象，包含 value 与 done。可迭代对象提供 `[Symbol.iterator]()`，调用后得到迭代器。仅有 next 不一定能直接放进 for...of。

```js
const range = {
  from: 2,
  to: 5,
  [Symbol.iterator]() {
    let current = this.from;
    const end = this.to;
    return {
      next() {
        return current < end
          ? { value: current++, done: false }
          : { value: undefined, done: true };
      },
    };
  },
};
console.log([...range]); // [2, 3, 4]
```

每次调用 Symbol.iterator 都创建独立 current，才能让两次遍历互不干扰。将 current 放在容器外层，会使两个消费者争用同一个游标。done:true 的 value 是终结结果，不是 for...of 中额外的一项。

普通对象默认不实现这个协议。`{ ...object }` 是对象属性复制，不代表这个对象能够使用 `[...object]`。数组展开与对象展开虽然都写三个点，走的规则并不相同。

## 生成器替你保存暂停位置

```js
function* steps() {
  const answer = yield '请提供数量';
  yield answer * 2;
  return '结束';
}
const iterator = steps(); // 此时没有执行函数体
console.log(iterator.next()); // {value:'请提供数量', done:false}
console.log(iterator.next(3)); // {value:6, done:false}
console.log(iterator.next()); // {value:'结束', done:true}
```

第一次 next 开始执行，停在第一个 yield；第二次 next(3) 的 3 成为上一次 yield 表达式的结果。不是“给本次即将遇到的 yield 传参”。第一次 next 的参数没有对应的暂停表达式可接收，通常不会用于传入初始业务参数，初始值应通过 steps(args) 传。

生成器对象既是迭代器，也是可迭代对象，但通常是一次性的：遍历已经耗尽后再次展开，不会重新生成数据。需要重复遍历时，应重新调用生成器函数。

## yield星号委托的是遍历

```js
function* labels() {
  yield '开始';
  yield* ['A', 'B'];
  yield '结束';
}
console.log([...labels()]); // ['开始', 'A', 'B', '结束']
```

yield 数组会产出一个数组值；yield* 数组会把迭代委托给它，逐项产出。自定义类可用 `*[Symbol.iterator]()` 表达遍历规则，比手动维护 next 更简洁。

## 提前退出也需要收尾

```js
function* readRows() {
  try { yield 1; yield 2; }
  finally { console.log('收尾'); }
}
for (const row of readRows()) {
  console.log(row);
  break; // 触发迭代关闭，执行 finally
}
```

for...of 提前 break 会尝试关闭迭代器，调用其 return（如果有）。手动调用 next 一次后将迭代器遗忘，不等于主动关闭。对持有资源的迭代器，应明确谁负责结束。生成器的 throw 会在暂停点注入异常，return 请求结束；若 finally 中还有 yield，结束过程仍可能再次暂停，不应一概理解为立刻彻底完成。

## 它解决的是惰性生产，不是自动异步

生成器按需执行，可以避免事先创建大数组；但 next 内运行重计算仍会占用当前线程，yield 也不会自动等待 Promise。把生成器用于异步流程时，还需要驱动器处理 next、throw 和 Promise 的结果。一般业务异步优先使用 async/await，不必自己维护执行器。

## 实验：逐步执行与重新创建

::: sandpack#static 生成器的暂停和恢复

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>生成器</title><style>body{margin:16px;font:16px/1.6 sans-serif}button{font:inherit}output{display:block;white-space:pre-wrap}</style>
<button id="next" type="button">下一步</button><button id="reset" type="button">重新创建</button><output id="result"></output>
<script type="module">
function* values() { yield 2; yield 4; return '完成'; }
let iterator;
const output = document.querySelector('#result');
function reset() { iterator = values(); output.textContent = '尚未执行'; }
document.querySelector('#next').addEventListener('click', () => { output.textContent = JSON.stringify(iterator.next()); });
document.querySelector('#reset').addEventListener('click', reset);
reset();
</script></html>
```

:::
