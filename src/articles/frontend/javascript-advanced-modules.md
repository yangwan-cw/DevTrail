---
title: 模块机制与实时绑定：导入不是简单复制
icon: code
---

# 模块机制与实时绑定：导入不是简单复制

导入的变量是副本吗？对原生ES模块的命名导入，答案是：**它连接到导出方的绑定，不是在import语句执行时复制一份固定值。** 但从模块命名空间对象解构出一个普通局部变量，又是另一种行为。

要讲清这个问题，还要区分模块作用域、链接与求值、默认导出、循环依赖，以及CommonJS的导出对象。不能把所有模块系统都概括成“导入对象的浅拷贝”。

## 一、模块为什么不是简单地把文件拆开

多个经典script共享全局名字时，依赖顺序隐含在HTML排列中。把一个大文件切成五个小文件，只改善文件长度，不自动解决名字冲突和依赖约束。

ES模块为文件建立自己的顶层作用域，并通过import/export显式连接。未导出的局部变量不会因为另一个模块知道名字就被访问；多个模块都可有自己的count，而不互相覆盖。

```js
// counter.js
let count = 0;
export function increase() { count += 1; }
export function read() { return count; }
```

调用方获得的是开放的能力，而不是直接接管所有内部状态。模块化首先是依赖和接口设计，打包成几个产物则是构建阶段的另一件事。

## 二、从依赖图理解加载、链接与求值

可以将普通使用过程概念性拆成：

1. 根据入口与静态导入发现依赖，加载并解析相关模块。
2. 建立模块之间导入和导出名字的连接，检查导入名称是否存在等约束。
3. 按依赖关系及相应规则执行模块顶层代码。

这是帮助理解的阶段模型，宿主可以交错、缓存或并行获取资源，不是承诺所有文件严格按这三个物理步骤逐个完成。重要的是：**绑定连接和代码执行不是同一件事。** 连接存在时，某个let导出仍可能尚未初始化。

同一个宿主模块身份对应的模块，通常会复用其模块实例和求值结果，不会每次import都重新执行顶层代码。不同URL、查询参数、加载器或隔离环境可能形成不同身份，不能只凭文件内容相同就断言一定共享。

## 三、命名导入为什么能看见新值

```js
// counter.js
export let count = 0;
export function increase() { count += 1; }
```

```js
// main.js
import { count, increase } from './counter.js';
console.log(count); // 0
increase();
console.log(count); // 1
// count = 99; // 导入方不能重新赋值这个导入绑定
```

increase修改导出方自己的count；main再次读取导入名字，就观察到1。所谓实时绑定不是定时同步、不是订阅回调，更不意味着导出变量每次变化会自动刷新DOM。页面更新仍要由应用自己的响应式或渲染逻辑完成。

导入方不能重新赋值，不等于导出的对象深度只读：

```js
// state.js
export const settings = { theme: 'light' };
```

```js
// main.js
import { settings } from './state.js';
settings.theme = 'dark'; // 修改共享对象内容，不是重新赋值导入绑定
```

如果不希望消费者修改内部状态，应封装写入方法或返回合适的数据副本。仅将export let改成export const，不能让整个对象图不可变。

## 四、命名空间读取与解构快照不同

```js
import * as counter from './counter.js';
const { count: saved } = counter;
counter.increase();
console.log(counter.count); // 新值
console.log(saved); // 解构时取得的旧数值
```

counter.count通过模块命名空间观察导出绑定；saved是普通const局部绑定，解构时取了一次值。模块命名空间不是可随意增删字段的普通对象，也不能对counter.count赋值来修改导出方。

![命名导入和命名空间读取连接同一导出状态，普通解构局部变量只保存取值时的数字](./assets/javascript-advanced/module-bindings.png)

动态import返回Promise，成功值也是模块命名空间对象。`const { count } = await import(...)` 这样的普通解构，并不会把局部count变成静态import声明的实时绑定。

## 五、默认导出也要看具体写法

```js
// snapshot.js
let count = 0;
export default count;
count = 1;
```

这里默认导出表达式在执行时取值，之后count重新赋值不让默认结果自动变成1。

```js
// live.js
let count = 0;
export { count as default };
count = 1;
```

这里将count绑定作为default导出，关联方式不同。不能简单地说“所有默认导出都是副本”或“所有默认导出都追踪表达式里出现的变量”。具名/匿名默认函数和类声明也有相应声明规则，实际调试应查看具体语法。

## 六、循环依赖为什么有时能运行，有时TDZ

```js
// a.js
import { b } from './b.js';
export const a = 'A';
console.log(b);
```

```js
// b.js
import { a } from './a.js';
export const b = a + 'B';
```

以a为入口时，执行依赖b需要立即读取a，但a的const初始化还没发生，于是出现ReferenceError。导入名字已经链接，并不代表其值已经可读。

若改成在函数调用时才读取，顶层阶段只建立函数而不立即执行，可能避免这次过早读取：

```js
// b.js的一种调整思路
import { a } from './a.js';
export function readB() { return a + 'B'; }
```

前提是readB真正调用时a已初始化。只是把const改成var，让错误变成undefined，不是可靠修复。更好的设计往往是抽取双方共享的底层模块、将初始化入口放到第三方协调层，或通过参数注入依赖。

## 七、静态导入与动态导入如何分工

静态import声明位于模块顶层，表达可分析的依赖；不能放进if块里当普通函数语句。动态import()是表达式，可在需要时调用，适合按需能力与延迟加载。

```js
async function openChart() {
  const module = await import('./chart.js');
  module.mount();
}
```

动态导入可能加载失败，调用方仍需处理拒绝。重复导入同一身份的模块通常不意味着重复顶层求值，也不意味着mount只执行一次；**模块只求值一次与导出函数调用次数是两回事。**

顶层await会延后依赖模块的求值完成，可能把初始化等待传播给导入方，不是所有模块都必须全局停住。不要滥用顶层网络等待来隐藏应用启动流程，尤其存在循环依赖时，应重新审视初始化设计。

## 八、浏览器原生模块与构建工具的边界

```html
<script type="module" src="./main.js"></script>
```

模块默认严格，顶层this为undefined，顶层声明不自动成为window属性。相对导入按当前模块URL解析，不是按调用函数的位置解析。浏览器通常还需要正确的JavaScript MIME类型以及符合跨源规则的资源响应。

裸包名如'import vue'能在工程里工作，通常有构建工具解析或import map等机制参与，不是浏览器天然理解node_modules。直接file://打开也不等于通过HTTP服务加载的模块环境。

构建工具可以分析依赖、拆包与消除可确定的未使用代码，但副作用和动态用法会限制优化。只要写了export，就保证所有未调用代码都从产物消失，这种说法不成立。

## 九、CommonJS不是ESM的另一种拼写

以下片段用于Node CommonJS环境，以.cjs明确标识：

```js
// counter.cjs
let count = 0;
module.exports = {
  get count() { return count; },
  increase() { count += 1; },
};
```

```js
// main.cjs
const counter = require('./counter.cjs');
const { count: saved } = counter;
counter.increase();
console.log(counter.count, saved); // 1 0
```

CommonJS调用者拿到导出值，若导出对象可变，双方可以观察同一对象的变化；解构读取一个原始值后则保存当时值。因此“CommonJS永远深拷贝导出，ESM永远引用对象”是错误对比。

exports通常起初是module.exports的别名。`exports.x=1` 修改同一个导出对象；直接 `exports={x:1}` 只改本地别名，不会自动替换module.exports。循环require可能拿到尚未执行完的导出对象，也需要分析初始化顺序。

现代Node对ESM/CommonJS互操作的能力与约束会随版本变化，不能将“require绝对不能加载ESM”当成永远成立的结论。项目应明确运行时版本、文件扩展名和package.json的type，不依赖模糊猜测。

## 十、实验：导入绑定、命名空间与快照

::: sandpack#static 跨模块读取真实绑定

@file /index.html

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>模块绑定</title><style>body{margin:16px;font:16px/1.6 sans-serif}button{font:inherit}output{display:block;white-space:pre-wrap}</style>
<button id="increase" type="button">通过导出函数增加</button><output id="result"></output>
<script type="module" src="./main.js"></script></html>
```

@file /counter.js

```js
export let count = 0;
export function increase() { count += 1; }
```

@file /main.js [active]

```js
import { count, increase } from './counter.js';
import * as counter from './counter.js';
const { count: saved } = counter;
function render() {
  document.querySelector('#result').textContent = '命名导入：' + count + '\n命名空间：' + counter.count + '\n解构快照：' + saved;
}
document.querySelector('#increase').addEventListener('click', () => { increase(); render(); });
render();
```

:::

这三个文件使用真正的模块边界。点击后前两项一起增加，第三项不变，说明导入声明和普通对象解构不能混为一谈。

## 模块设计的实际判断

把模块接口设计成少量稳定能力，而不是导出所有可变全局状态；避免模块一导入就启动无法清理的计时器；初始化、挂载与释放最好有明确入口。循环依赖出现时先检查职责是否互相倒置，而不是仅靠调整import顺序碰运气。

模块作用域让名字隔离，实时绑定让依赖之间看到一致的导出状态，初始化规则则约束什么时候可以读取。这三层合在一起，才能解释“导入的到底是不是副本”。
