---
title: ES模块工程实践：语法、入口与运行边界
icon: code
---

# ES模块工程实践：语法、入口与运行边界

模块规范回答“如何导入导出”，运行环境还要回答“这个文件按哪种规范执行、这个路径指向谁”。很多模块错误其实发生在第二层。

## 一、先把基本语法用完整

```js
// math.mjs
export const unit = '元';
export function total(price, count) {
  return price * count;
}
export default function format(value) {
  return `${value.toFixed(2)}元`;
}
```

```js
// main.mjs；执行 node main.mjs
import format, { total as calculate, unit } from './math.mjs';
import * as math from './math.mjs';

console.log(format(calculate(12, 3))); // 36.00元
console.log(unit, math.unit);         // 元 元
```

命名导入需要匹配导出名，可以通过 `as` 起本地别名；默认导入的本地名字可以自定。`import * as math` 得到模块命名空间，不是把内部所有局部变量都暴露出来。

::: sandpack#static 命名导入、默认导出与动态加载

@file /index.html

```html
<!DOCTYPE html>
<html lang="zh-CN">
<meta charset="UTF-8">
<title>模块计算</title>
<label>单价 <input id="price" type="number" value="12" step="0.01"></label>
<label>数量 <input id="count" type="number" value="3" min="0" step="1"></label>
<button id="calculate" type="button">计算</button>
<pre id="result" aria-live="polite"></pre>
<script type="module" src="./main.js"></script>
</html>
```

@file /math.js

```js
export function total(price, count) {
  return price * count;
}
export default function format(value) {
  return `${value.toFixed(2)}元`;
}
```

@file /main.js [active]

```js
import format, { total as calculate } from './math.js';

const result = document.querySelector('#result');
async function render() {
  const rawPrice = document.querySelector('#price').value;
  const rawCount = document.querySelector('#count').value;
  const price = Number(rawPrice);
  const count = Number(rawCount);
  if (!rawPrice.trim() || !rawCount.trim() || !Number.isFinite(price)
      || !Number.isInteger(count) || price < 0 || count < 0) {
    result.textContent = '请输入非负单价与非负整数数量';
    return;
  }
  const module = await import('./math.js');
  result.textContent = `总价：${format(calculate(price, count))}\n动态导入得到同一函数：${module.total === calculate}`;
}
document.querySelector('#calculate').addEventListener('click', render);
render();
```

:::

静态命名导入与动态导入的模块命名空间，在这里访问同一模块的导出函数。示例只演示模块与输入校验；真实财务结算还要另行设计精度与舍入规则。

## 二、静态导入不是普通函数调用

```js
// 不合法：静态导入声明不能写在 if 语句内部
// if (enabled) { import { total } from './math.mjs'; }

const enabled = true;
if (enabled) {
  const math = await import('./math.mjs');
  console.log(math.total(2, 3));
}
```

静态导入帮助运行时预先建立依赖及绑定关系；动态 `import()` 是表达式，返回 Promise，适合条件加载。它并不承诺每次调用重新执行模块。

浏览器按 URL 获取动态导入的资源，Webpack 可能把它转成分块加载。两者语法相同，但资源定位、产物与网络行为由宿主或构建工具决定。

## 三、集中导出要成为边界，而不是杂物间

```js
// utils/index.mjs
export { total, unit } from './math.mjs';
export { default as formatMoney } from './math.mjs';
```

```js
// app.mjs
import { total, formatMoney } from './utils/index.mjs';
console.log(formatMoney(total(3, 4)));
```

再导出适合形成稳定公共入口。`export *` 不会自动转发默认导出，多个来源还可能发生同名歧义。把所有业务模块汇进一个总入口，也会扩大依赖范围，让循环依赖更难发现。

## 四、Node怎样确定模块类型

明确使用 `.mjs` 表示 ESM、`.cjs` 表示 CommonJS，最容易建立可预测的小实验。普通 `.js` 还受最近的 `package.json` 中 `type` 等规则影响，不要在迁移时依赖含混的自动判断。

```json
{
  "name": "module-demo",
  "private": true,
  "type": "module",
  "scripts": { "start": "node src/main.js" }
}
```

此包范围内的普通 `.js` 按 ESM 解释；仍需保留 CommonJS 的配置可以命名为 `webpack.config.cjs`。把整个项目加上 `type: module`，不等于所有旧配置都自动完成语法迁移。

Node 原生 ESM 的相对导入应写完整文件后缀，不要把 Webpack 的 `resolve.extensions` 当成 Node 的承诺：

```js
import { total } from './math.js';
// 不以 import './math' 依赖某个打包器的补全规则
```

## 五、浏览器为什么双击HTML可能失败

```html
<!DOCTYPE html>
<html lang="zh-CN">
  <meta charset="UTF-8">
  <title>模块示例</title>
  <script type="module" src="./main.js"></script>
</html>
```

模块脚本使用模块加载规则和跨源安全检查。`file://` 不是本地 HTTP 服务的等价替代，双击 HTML 出现加载错误，并不能说明导入语法一定错了。

通过项目开发服务器访问，再查看 Network 中模块请求的 URL、状态码与 MIME 类型。返回了 HTML 的 200 响应，也可能是路由回退，未必加载到了 JavaScript 文件。

## 六、CommonJS互操作不要凭直觉猜

从 ESM 访问传统 CommonJS 包时，默认导入通常对应它的 `module.exports`；某些命名导出依赖运行时静态分析，不应假定任意动态属性都能可靠命名导入。

```js
// legacy.cjs
module.exports = { greet: name => `你好，${name}` };
```

```js
// consume.mjs
import legacy from './legacy.cjs';
console.log(legacy.greet('前端工程师'));
```

反方向可以在 CommonJS 中使用动态 `import()`。不要断言“require 永远不能加载 ESM”：部分 Node 版本支持加载满足条件的同步 ESM，但顶层 await、版本与包入口仍会约束行为。跨版本公共代码应明确支持范围，不靠本机碰巧可用。

## 七、理解绑定以后，再谈打包优化

模块解析、连接和求值不是同一步。命名导入连接导出绑定，但默认导出表达式、普通解构、循环依赖初始化又各有边界，见 [模块机制与实时绑定](./javascript-advanced-modules.md)。

Tree shaking 则是构建优化，不是“用了 import 就一定删干净”。是否能静态分析、模块是否有副作用、生产优化配置如何，都会影响结果。模块接口越明确，运行和构建越容易判断。
