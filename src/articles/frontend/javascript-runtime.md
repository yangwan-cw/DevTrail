---
title: JavaScript基础语法与运行环境
icon: code
---

# JavaScript基础语法与运行环境

HTML 提供结构，CSS 控制呈现，JavaScript 负责根据数据和用户操作改变行为。学习的起点不是记一串 API，而是分清：语言怎样执行、数据怎样保存、浏览器提供了什么能力。

## 为什么需要引擎与运行环境

CPU 不直接理解 JavaScript 源码。引擎负责解析和执行语言；浏览器还提供 document、事件、计时与窗口等能力。因此 JavaScript、JavaScript 引擎和浏览器并不是同一个概念。

ECMAScript 规定语言核心，包括变量、运算、函数和对象。DOM 用对象表示文档及节点操作；BOM 是对窗口、地址、历史等浏览器能力的常用概括。语言相同，运行环境不同，可用能力就可能不同。

```js
const count = 2 + 3;       // 语言运算
console.log(count);       // 运行环境提供的输出能力
// document.querySelector('h1'); // 浏览器文档能力，不是所有环境都有
```

不要因为一段代码在浏览器里能运行，就认定它在任何 JavaScript 环境都能找到 document。

## 最小语法先写正确

```js
let quantity = 1;
const unitPrice = 9900;
quantity = quantity + 1;
const total = unitPrice * quantity;
console.log(total); // 19800
```

声明建立名字与值的绑定，赋值修改已有绑定，表达式产生结果，语句安排执行。const 表示绑定不能重新赋值，不表示对象内部永远不能变化；let 用于确实需要改变的绑定。

变量名区分大小写，不能以数字开头，不能随意使用保留字。命名应体现数据意义，如 unitPrice 与 quantity；不要将表示金额的变量先保存数字，随后又改成带货币符号的展示字符串。

var 在已有代码中仍很常见，它的函数作用域行为与 let/const 不同，详见 [作用域与闭包](./javascript-scope.md)。

## 三种引入方式与执行位置

可以在 HTML 的 script 中写代码，通过 src 引入文件，或使用 HTML 事件属性。实际维护通常将行为放入独立脚本，通过监听器连接交互，避免将复杂逻辑堆进属性字符串。

```html
<button id="add" type="button">增加</button>
<output id="count">0</output>
<script type="module" src="./main.js"></script>
```

```js
const button = document.querySelector('#add');
const output = document.querySelector('#count');
let count = 0;
button.addEventListener('click', () => {
  count += 1;
  output.textContent = String(count);
});
```

脚本查询节点时，节点必须已经存在。普通经典脚本与模块脚本的加载执行规则不同，不能只把标签从底部移到 head 而忽略时机。模块还会隔离顶层绑定，避免不同脚本随意污染同一全局名字。

noscript 适合提供脚本不可用时的替代内容，不是“有异常时自动执行”的错误处理机制。

## 分号与注释为什么也影响行为

JavaScript 有自动分号插入规则，但不是“每次换行都等于分号”。例如 return 后立即换行可能提前结束返回语句。

```js
function createUser() {
  return { name: '林' };
}
```

将对象写在 return 的同一行，可以避免误解。注释用 // 或 /* ... */，解释约束和意图即可，不需要逐行翻译赋值语句。

## 调试要先区分错误类型

语法错误可能让脚本无法正常解析；运行时异常发生在执行过程中；逻辑错误则可能不报错，却产生错误结果。先看 Console 的错误位置，再用 Sources 断点检查实际数据、调用栈与分支。

写入页面与 console.log 不是同一件事。alert/prompt 方便小练习，但会打断页面操作；真实界面更适合输入控件、按钮和清晰的状态展示。

### 实验：让数据驱动一次最小交互

::: sandpack#static 变量与页面状态

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>页面状态实验</title>
<style>body{margin:16px;font:16px/1.6 sans-serif}button{font:inherit}output{display:block;margin-top:12px}</style>
<button id="add" type="button">增加数量</button><button id="reset" type="button">重置</button><output id="result"></output>
<script type="module">
let quantity = 0;
const price = 9900;
const result = document.querySelector('#result');
function render() {
  result.textContent = `数量：${quantity}；总价：${(quantity * price / 100).toFixed(2)}元`;
}
document.querySelector('#add').addEventListener('click', () => { quantity += 1; render(); });
document.querySelector('#reset').addEventListener('click', () => { quantity = 0; render(); });
render();
</script></html>
```

:::

价格以整数分保存，展示时再转换成元。点击只修改 quantity，render 根据数据刷新输出。没有从显示文本反向猜测当前数量，这种分离会贯穿购物车与筛选页面。

## 实际开发的第一条边界

让输入、计算与呈现各自明确：控件接收数据，函数处理业务，DOM 显示结果。出了问题才能知道该检查数据格式、运算规则还是节点状态。
