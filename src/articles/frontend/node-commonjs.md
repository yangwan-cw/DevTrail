---
title: CommonJS：导出对象、查找规则与加载缓存
icon: code
---

# CommonJS：导出对象、查找规则与加载缓存

模块化首先解决名字隔离和依赖关系，不是把大文件机械切小。一个文件内部可以有大量实现细节，调用者只依赖它明确导出的能力。

## 一、从隐含顺序到明确依赖

经典脚本依次共享全局名字，容易出现重名覆盖、加载顺序错误。IIFE 可以把变量藏起来，却仍可能靠某个全局对象连接模块。

AMD、CMD 曾围绕浏览器异步加载形成不同组织方式；CommonJS 在 Node 中则让模块以 `require` 和导出对象协作。认识这些历史方案，是为了读懂已有工程，而不是在新项目里同时混搭所有规范。

```js
// price.cjs
function total(price, count) {
  return price * count;
}
module.exports = { total };
```

```js
// main.cjs
const { total } = require('./price.cjs');
console.log(total(12, 3)); // 36
```

文件中的局部变量不因为调用者 `require` 了模块就全部开放。模块接口可以很小，内部实现可以独立演进。

## 二、包装作用域解释了这些特殊变量

可以把 CommonJS 文件理解为处在这样的函数环境中，以下只是帮助理解的模型：

```js
(function (exports, require, module, __filename, __dirname) {
  // 当前文件的代码
});
```

`require()` 加载模块后，返回的是相应模块的 `module.exports`。初始时 `exports` 与 `module.exports` 指向同一个对象，所以以下两句都能添加导出属性：

```js
exports.name = 'tool';
module.exports.version = '1.0.0';
```

## 三、为什么exports等于一个新对象却没有导出

```js
// broken.cjs
exports = { name: 'new' };
```

这只让局部参数 `exports` 指向了另一个对象，没有修改 `module.exports`。`require('./broken.cjs')` 仍拿到原来的空对象。

```js
// correct.cjs
module.exports = { name: 'new' };
```

替换 `module.exports` 后，原来的 `exports` 也不会自动跟随：

```js
// detached.cjs
module.exports = { value: 1 };
exports.extra = 2;
// 调用者得到 { value: 1 }，没有 extra
```

核心不是背“两个写法不一样”，而是区分：**修改同一个对象的属性，与让变量指向新对象，是两件事。**

## 四、共享对象不等于所有值都实时绑定

```js
// counter.cjs
module.exports = {
  count: 0,
  increase() { this.count += 1; },
};
```

```js
// consumer.cjs
const counter = require('./counter.cjs');
const { count } = counter;
counter.increase();
console.log(counter.count); // 1
console.log(count);         // 0
```

`counter` 保存导出对象的引用，`count` 是解构当时取出的数字。CommonJS 既不是“把所有东西深拷贝一份”，也不是 ESM 的命名绑定机制。

模块返回之后，再把 `module.exports` 改指向另一个对象，也不会把已交给消费者的旧引用全部替换。不要把导出接口初始化藏进定时器。

## 五、require从哪里找模块

先把参数分类：

| 请求 | 主要含义 |
| --- | --- |
| `require('node:path')` | 明确访问 Node 内置模块 |
| `require('./util.cjs')` | 相对当前模块文件，不是相对 cwd |
| `require('/absolute/util.cjs')` | 绝对路径 |
| `require('some-package')` | 按包解析规则查找 |

裸包名会沿当前模块所在位置对应的 `node_modules` 层级查找，并受包入口、`exports` 等配置影响。不是“始终从终端所在目录查找”，也不是“本地没找到就自动下载”。下载是包管理器的职责。

```js
console.log(require.resolve('./price.cjs'));
console.log(require.resolve.paths('some-package'));
```

排错先看解析到了哪个文件，再看文件导出了什么。省略后缀、目录入口等便利规则也不能不加区分地移植到 Node 原生 ESM。

## 六、缓存为什么既省事又可能藏状态

```js
// state.cjs
console.log('初始化一次');
module.exports = { items: [] };
```

```js
const first = require('./state.cjs');
const second = require('./state.cjs');
first.items.push('A');
console.log(first === second); // true
console.log(second.items);     // ['A']
```

通常按解析后的文件身份复用缓存，所以顶层副作用不会每次调用 `require` 都重新执行。同一模块级对象被多个消费者共享，也意味着请求之间可能意外共用可变数据。

需要独立状态，就导出工厂函数，而不是删缓存碰运气：

```js
module.exports = function createStore() {
  return { items: [] };
};
```

## 七、循环依赖为什么会拿到“半成品”

加载 A 时进入 B，B 又请求尚未完成的 A，CommonJS 可能把 A 当前已有的导出对象交出去，以避免无限递归。B 不能假定 A 的全部初始化已经执行完。

修复优先考虑抽出共同依赖、延迟到函数调用时读取，或重新划分模块职责。把 `require()` 到处挪动，可能只是隐藏初始化顺序问题。ESM 的连接机制及暂时性死区则需要用另一套模型理解，见 [模块机制与实时绑定](./javascript-advanced-modules.md)。
