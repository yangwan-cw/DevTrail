---
title: 变量提升与暂时性死区：声明初始化和赋值
icon: code
---

# 变量提升与暂时性死区：声明初始化和赋值

为什么声明前读取var得到undefined，读取let却报错？不是引擎“先把var整行搬到最上面，完全不认识let”，而是两类绑定在进入相应作用域时的准备与初始化规则不同。

理解这个主题的关键，是分开三件事：**声明名字、初始化绑定、执行赋值。** 源码看起来是一行，运行规则却不一定只有一个时刻。

## 一、先建立声明与执行的两个阶段

```js
function inspect() {
  console.log(count); // undefined
  var count = 3;
  console.log(count); // 3
}
inspect();
```

在本例的函数环境中，var绑定在函数体语句逐条执行前已经创建并初始化为undefined。之后执行到赋值位置，才写入3。

“相当于先声明再赋值”的改写可以帮助理解简单情况，但不应把它当作真正的源码重排算法。函数声明、默认参数、块级作用域、模块等有更细的规则，随意搬代码可能改变语义。

| 声明形式 | 进入相关作用域后的常见状态 | 声明执行前读取 |
| --- | --- | --- |
| var | 已初始化为undefined | 可以读到undefined |
| let | 已有绑定但尚未初始化 | ReferenceError |
| const | 已有绑定但尚未初始化 | ReferenceError |
| 函数声明 | 通常已初始化为函数对象 | 在适用作用域内可调用 |
| class声明 | 绑定尚未初始化 | ReferenceError |

这张表用于常见函数、块和模块场景；不要用非严格模式下历史的块级函数声明兼容行为解释现代模块代码。

![var在语句执行前已有undefined值，let与const在初始化前不可读，执行到声明后才进入可用状态](./assets/javascript-advanced/binding-timeline.png)

## 二、TDZ不是“找不到名字”

```js
let size = 10;
{
  // console.log(size); // ReferenceError，不会返回外层10
  let size = 2;
}
```

内部size从该块开始就参与名字解析，因此遮蔽外层；只是执行到let声明初始化前还不能访问。暂时性死区描述的是这段时间约束，不是某块特殊物理内存。

如果let在作用域开始前完全不存在，前面的读取就应该继续找外层10；实际没有这样做。这也是“let完全不提升”这个简化说法不够准确的地方。更准确的工程理解是：绑定已属于当前作用域，但声明前不可用。

## 三、undefined与ReferenceError表达不同事实

```js
let ready;
console.log(ready); // undefined，声明已执行并完成初始化
console.log(typeof neverDeclared); // 'undefined'
{
  // console.log(typeof pending); // ReferenceError
  let pending = 1;
}
```

ready已经存在且值为undefined；neverDeclared在当前解析路径上没有声明，typeof有特殊处理；pending处于TDZ，typeof也不能绕过初始化约束。

因此看到undefined不能反推“变量没有声明”；看到ReferenceError也要继续区分未声明和未初始化。日志中的错误类型只是第一步，还要看具体名字和调用时机。

## 四、函数声明与函数表达式为什么不同

```js
console.log(declared()); // 1
function declared() { return 1; }

// expressed(); // TypeError，var绑定值目前是undefined
var expressed = function() { return 2; };
console.log(expressed()); // 2

// lexical(); // ReferenceError，const绑定尚未初始化
const lexical = () => 3;
```

expressed是一个var绑定，函数表达式在赋值语句执行时才创建并写入。不能因为右侧也写了function，就把整个表达式当成函数声明提前可用。错误可能不同，但根源都是“此刻这个绑定究竟是什么状态”。

同一作用域里重复var不会为同名变量建立两份独立数据，也不会因一次没有赋值的var声明把原值清成undefined。重复let/const等非法重声明通常是语法层面的错误，可能让整段代码根本不开始执行。

## 五、初始化表达式自己也在规则里面

```js
let outer = 5;
{
  // let outer = outer + 1; // ReferenceError
}
```

右侧outer也解析到当前块的outer，而该绑定正在初始化前，还不能读取。若希望基于外层值，应换一个名字，或在进入遮蔽范围前明确保存外部数据。

const必须在声明时提供初始化值，之后不能重新赋值；但对象内容仍可修改。这两条规则分别约束绑定与对象，不是“const的数据永远不能变”。

## 六、默认参数为什么也可能触发TDZ

```js
function valid(a = 1, b = a) { return [a, b]; }
console.log(valid()); // [1,1]
function invalid(a = b, b = 1) { return [a, b]; }
// invalid(); // ReferenceError
```

参数按规则建立并初始化，默认表达式可以使用前面已经初始化的参数，不能随意读取后面尚未初始化的参数。带默认表达式的参数环境也不是函数体中所有var声明都已可见的同一个平面。

默认值只在实参为undefined时启用，null不会触发同样默认。排查默认参数时，要同时看输入值和初始化顺序。

## 七、for-let的独立绑定不是const对象冻结

```js
const readers = [];
for (let index = 0; index < 3; index++) readers.push(() => index);
console.log(readers.map(read => read())); // [0,1,2]
```

循环绑定的分配规则让不同轮次可以被各自回调访问。这与将一个const对象放进循环外完全不同：后者仍可能被所有回调共享。变量声明形式与对象是否共享，要分开判断。

## 八、顶层绑定要说明执行环境

浏览器经典脚本顶层var通常与全局对象属性存在对应关系，let/const不以相同方式变成window属性。模块顶层声明则属于模块作用域，不是window上的公共字段。Node的CommonJS文件又有自己的包装环境。

因此一段在控制台、经典script、模块或Node中执行，顶层观察结果可能不同。文章中的交互示例使用模块脚本，不能把其中顶层this或变量暴露情况推断成经典script的通用结论。

## 九、TDZ也会出现在循环依赖中

两个模块相互导入时，绑定可能已经链接，但某个导出let/const尚未执行初始化。此时顶层立即读取就会遇到TDZ。改成var使它暂时变成undefined，并不真正修复依赖顺序，反而可能把明确异常变成更晚的数据错误。

应调整初始化职责，或将读取推迟到双方完成初始化后的显式调用。完整例子见[模块机制与实时绑定](./javascript-advanced-modules.md)。

## 十、实验：三个时刻，三个不同结果

::: sandpack#static 区分undefined与未初始化

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>绑定初始化</title><style>body{margin:16px;font:16px/1.6 sans-serif}button{font:inherit}output{display:block;white-space:pre-wrap}</style>
<button id="run" type="button">执行三个场景</button><output id="result"></output>
<script type="module">
function run() {
  const lines = [];
  function varCase() { lines.push('var声明前：' + count); var count = 3; lines.push('var赋值后：' + count); }
  function letCase() { try { lines.push(count); } catch (error) { lines.push('let声明前：' + error.name); } let count = 3; lines.push('let初始化后：' + count); }
  function emptyCase() { let count; lines.push('let已初始化但未赋新值：' + count); }
  varCase(); letCase(); emptyCase(); document.querySelector('#result').textContent = lines.join('\n');
}
document.querySelector('#run').addEventListener('click', run); run();
</script></html>
```

:::

## 开发中应该怎么做

默认优先const，需要重新赋值时使用let；保留var主要用于理解和维护存量代码。声明尽量靠近首次使用，让依赖关系可见；不依赖提升去制造难读的执行顺序。

调试时不要问“这个变量提升了吗”就结束，而要逐项确认：当前是什么作用域、名字解析到哪份绑定、绑定是否初始化、赋值语句是否执行、函数是否真的在此刻调用。这样才能解释为什么相似源码会得到undefined、ReferenceError或TypeError三种不同现象。
