---
title: 执行上下文与词法环境
icon: code
---

# 执行上下文与词法环境

函数已经返回，内部函数却还能读到局部变量；变量写在后面，前面有的能读出 undefined，有的直接报错。这些差别需要分清三个模型：调用栈管理执行顺序，词法环境管理名字，声明初始化决定绑定何时可用。

## 调用栈回答现在执行到哪里

```js
function total(a, b) { return a + b; }
function render() { return total(2, 3); }
console.log(render());
```

调用 render 时建立相应执行上下文，调用 total 时进入新的执行，返回后恢复 render。它们沿调用关系进入和离开执行栈。执行上下文是规范中的抽象，不必理解成开发者可以直接拿到的普通 JavaScript 对象。

栈深度也有成本，没有终止条件的递归可能溢出。将递归包装进 Promise executor 不会改变它同步递归的事实。

## 词法环境回答名字去哪里找

```js
const value = '定义处';
function read() { return value; }
function caller() {
  const value = '调用处';
  return read();
}
console.log(caller()); // 定义处
```

read 的外部名字关系由定义位置决定，不沿调用栈去 caller 找 value。执行上下文和外部词法关系不是同一条链。教学中常出现 GO/AO/VO 等旧术语，可用于理解声明准备与函数局部数据，但不能据此推断现代引擎必然创建同样的可见对象。

![调用栈描述当前调用顺序，词法环境描述函数定义时连接的外部名字范围，两条关系不可互换](./assets/javascript-advanced/execution-environment.png)

## 提升不是把代码文本搬到顶部

```js
console.log(count); // undefined
var count = 2;
// console.log(size); // ReferenceError
let size = 3;
```

var 绑定在相关声明初始化阶段通常初始化为 undefined，赋值仍在原位置执行。let/const 的绑定已经属于该作用域，但到声明执行前尚未初始化，访问触发暂时性死区。不是“上面找不到就继续去外层找”。

```js
let size = 10;
{
  // console.log(size); // 不会读取外层10，而是碰到内部尚未初始化的绑定
  let size = 2;
}
```

typeof 未声明标识符可以得到 'undefined'，typeof 暂时性死区里的绑定仍会抛错。所以 typeof 不是任何位置都安全的探测器。const 限制重新赋值，不会递归冻结对象。

## 全局名字不都在window上

浏览器经典脚本顶层 var 与顶层 let/const 的全局绑定行为不同；模块有自己的顶层作用域，默认严格模式。不要通过 window[name] 枚举推断所有顶层声明，也不要把浏览器与 Node 的顶层环境混为一谈。

## 脚本加载决定何时开始执行

```html
<script defer src="./vendor.js"></script>
<script defer src="./page.js"></script>
<script async src="./independent.js"></script>
<script type="module" src="./main.js"></script>
```

外部经典 defer 脚本可与解析并行获取，解析结束后按文档顺序执行，DOMContentLoaded 会等待它们。async 脚本获取完成后尽快执行，不保证文档顺序，适合独立工作。并行获取不表示执行完全不占主线程，不能概括为“async永不阻塞页面”。

普通模块脚本有延后执行的加载语义，依赖关系由模块系统组织；不要将经典脚本的每条属性规则原样套给模块。脚本所在位置、是否外部脚本、是否动态插入也会影响行为。

## 规范规则与引擎优化分开理解

引擎会解析代码，并结合解释执行与分层编译优化等手段运行。具体内部层级会演进，不是所有函数都必然先以同一种固定方式执行。应用层判断作用域和初始化，要以语言可观察规则为准；不能以某张引擎流程图推断“函数可以访问调用方局部变量”。

## 实验：调用位置改变，查找位置不变

::: sandpack#static 词法查找与遮蔽

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>词法环境</title><style>body{margin:16px;font:16px/1.6 sans-serif}input{font:inherit;max-width:100%;box-sizing:border-box}output{display:block;white-space:pre-wrap}</style>
<label>调用方局部值 <input id="value" value="调用处"></label><output id="result"></output>
<script type="module">
const name = '定义处';
function read() { return name; }
function call(name) { return { local: name, found: read() }; }
function render() {
  const data = call(document.querySelector('#value').value);
  document.querySelector('#result').textContent = '调用方：' + data.local + '\nread查到：' + data.found;
}
document.querySelector('#value').addEventListener('input', render); render();
</script></html>
```

:::
