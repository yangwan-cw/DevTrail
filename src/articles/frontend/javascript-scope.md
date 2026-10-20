---
title: JavaScript作用域闭包与循环绑定
icon: code
---

# JavaScript作用域闭包与循环绑定

循环创建了三个监听函数，后来点击却都读到 3。问题不是点击太慢，而是三个函数读的是同一份绑定。理解作用域与闭包，才能解释它为什么发生。

## 作用域解决名字在什么范围有效

如果所有函数都只能使用同一组全局名字，count、index、user 很快互相冲突。作用域让每段代码有可管理的命名范围，同时允许内部按规则访问外部绑定。

函数的名字查询沿定义时形成的词法关系向外查找，不是沿“谁调用了我”的函数临时查找。同名局部绑定会遮蔽外层，遮蔽不代表外层值被删除。

```js
const name = '外部';
function read() { return name; }
function call() {
  const name = '调用方';
  return read();
}
console.log(call()); // 外部
```

read 定义在外部，它不会因为由 call 调用就读取 call 的局部 name。

## var 与块级声明为什么有差别

var 的常见作用范围是函数或相关脚本范围，普通 if/for 的花括号不为它创建同样的块级绑定。let/const 则提供块级作用域。

块级声明存在初始化时机约束，不应把“名字提前存在”理解成可以在声明前随意访问。未声明、已经声明但值为 undefined、尚未初始化的绑定，也是不同状态。

浏览器经典脚本顶层 var 与模块顶层绑定又不同。不是所有看起来写在文件最外层的变量，都会成为 window 属性。

## 闭包为什么能保留局部状态

```js
function createCounter() {
  let count = 0;
  return function() {
    count += 1;
    return count;
  };
}
const first = createCounter();
const second = createCounter();
console.log(first(), first(), second()); // 1, 2, 1
```

返回的函数仍能访问定义时的 count。不同 createCounter 调用产生不同环境，所以两个计数器独立；同一个返回函数重复调用，则共享那次调用留下的状态。

**闭包保留的是访问绑定的能力，不是把每个值拍成永远不变的快照。** 如果绑定之后被修改，函数下一次读取可以看到新值。

![共享循环绑定与独立调用环境的对照，多个函数可以访问同一绑定，也可以各自访问不同绑定](./assets/javascript/scope-bindings.png)

## 循环监听为什么读到最终值

```js
const handlers = [];
for (var index = 0; index < 3; index += 1) {
  handlers.push(function() { return index; });
}
console.log(handlers.map(handler => handler())); // [3, 3, 3]
```

循环期间保存的是函数，未执行这些读取。循环结束后，共享 index 已变为 3，三个函数调用时都查到它。

let 的循环可以提供每轮独立绑定。另一种做法是用函数参数为每轮建立新的局部环境，即使外层仍用 var，也让回调访问不同的 savedIndex。

## IIFE 为什么被用于隔离

立即调用的函数表达式创建函数作用域，然后马上执行。它可隔离临时变量，也能将当前值作为参数交给一个新环境。

```js
const read = (function(saved) {
  return function() { return saved; };
})(2);
console.log(read()); // 2
```

关键不是括号有“冻结魔法”，而是这次函数调用建立了自己的 saved 绑定。现代块级作用域和模块能解决部分相同问题，不必为了隔离每个临时变量都套 IIFE。

### 实验：调用同一批保存的函数

::: sandpack#static 共享绑定与每轮绑定

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>循环绑定实验</title><style>body{margin:16px;font:16px/1.6 sans-serif}button{font:inherit}output{display:block;white-space:pre-wrap;margin-top:12px}</style>
<button id="run" type="button">调用三个函数</button><output id="result"></output>
<script type="module">
function buildShared() {
  const list = [];
  for (var i = 0; i < 3; i += 1) list.push(() => i);
  return list;
}
function buildSeparate() {
  const list = [];
  for (let i = 0; i < 3; i += 1) list.push(() => i);
  return list;
}
function render() {
  document.querySelector('#result').textContent = `var：${buildShared().map(fn => fn()).join(', ')}\nlet：${buildSeparate().map(fn => fn()).join(', ')}`;
}
document.querySelector('#run').addEventListener('click', render);
render();
</script></html>
```

:::

输出为 3,3,3 与 0,1,2。不需要异步才能产生这种差异，保存函数后再调用就足够；异步点击只是让这个读取时机更容易被误解。

## 实际开发中怎样用，怎样收尾

计数器、组件内部状态和事件回调都可以利用闭包。但长时间保留的回调也可能让相关状态持续可达。移除不用的监听器、清理定时器，并减少不必要的大对象捕获，比简单说“闭包会泄漏”更准确。
