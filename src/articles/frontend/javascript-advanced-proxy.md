---
title: ProxyReflect与接收者语义
icon: code
---

# ProxyReflect与接收者语义

想在对象读取时记录依赖、写入时校验，逐个 defineProperty 可以拦截已有属性，却需要为每个字段配置访问器。Proxy 将拦截放到对象访问入口，能够处理读取、赋值、删除、枚举等不同操作。

## 代理不是原对象本身

```js
const target = { count: 1 };
const proxy = new Proxy(target, {
  get(target, key, receiver) {
    console.log('读取', key);
    return Reflect.get(target, key, receiver);
  },
});
console.log(proxy === target); // false
console.log(proxy.count); // 经过拦截
console.log(target.count); // 绕过代理入口
```

Proxy 不是改写所有持有 target 的变量，直接访问原对象不会自动经过代理。代理也是浅层入口，返回的嵌套对象若仍是原对象，内部字段变化不一定被外层捕获。

## 捕获器必须对应实际操作

get 处理读取，set 处理赋值，has 处理 in，deleteProperty 处理 delete，ownKeys 处理自有键请求。Object.keys 等操作还会涉及其他内部步骤，不能只看到一个 get 就认为拦截了“所有操作”。

```js
const state = new Proxy({ count: 0 }, {
  set(target, key, value, receiver) {
    if (key === 'count' && (!Number.isInteger(value) || value < 0)) {
      throw new RangeError('count必须是非负整数');
    }
    return Reflect.set(target, key, value, receiver);
  },
});
state.count = 2;
```

set 要返回成功标记。忘记 return 在严格模式下可能触发 TypeError，即使目标值已经变化。Reflect.set 的布尔结果应按约定返回，而不是无条件说成功。

## receiver决定访问器中的this

```js
const target = {
  first: '林',
  get label() { return this.first; },
};
const proxy = new Proxy(target, {
  get(target, key, receiver) { return Reflect.get(target, key, receiver); },
});
console.log(proxy.label); // getter内部的this是proxy
```

若 get 内写 target[key]，getter 通常以 target 为 this，内部 this.first 就绕开代理读取。Reflect.get 保留 receiver，访问器内部读取 first 可以再次走代理，这对依赖追踪尤其重要。

![读取label触发代理，再以receiver调用getter；getter内部读取first仍可经过代理](./assets/javascript-advanced/proxy-receiver.png)

receiver 也不总等于当前 proxy：代理在原型链上、通过派生对象访问时，它可能是最初接收属性访问的对象。Reflect 的价值是按对象操作语义转发，而不是简单替所有 Object 方法换个名字。

## 不变量限制代理能够撒多大的谎

对不可配置、不可写的自有数据属性，get 不能随意返回不同值；对不可扩展目标，ownKeys 也不能任意伪造键集合。违反相关不变量会 TypeError。代理可以拦截，但不能绕过目标对象全部约束。

在捕获器里对 receiver 再执行相同操作，可能递归进入自己，通常应通过 Reflect 操作 target，同时按需要传 receiver。私有字段与某些内置对象依赖特定接收者，简单透明代理不一定能直接使用它们的方法，也不能机械地为所有函数 bind(target)，否则会改变身份和访问语义。

## 代理不等于完整响应式系统

响应式还需要依赖收集、更新通知、代理缓存、嵌套对象处理、清理旧依赖以及调度。把每次 set 都直接重绘，可能重复计算，也可能将无关变更通知给所有组件。先理解代理提供的观察入口，再讨论框架如何组织依赖关系。

## 实验：保留receiver会多观察到什么

::: sandpack#static 对比直接取值与语义转发

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>代理接收者</title><style>body{margin:16px;font:16px/1.6 sans-serif}select{font:inherit;max-width:100%}output{display:block;white-space:pre-wrap}</style>
<select id="mode" aria-label="转发方式"><option value="reflect">Reflect.get保留receiver</option><option value="direct">target[key]直接读取</option></select><output id="result"></output>
<script type="module">
function run() {
  const lines = [];
  const target = { first: '林', get label() { return this.first; } };
  const proxy = new Proxy(target, { get(target, key, receiver) {
    lines.push('get：' + String(key));
    return document.querySelector('#mode').value === 'reflect' ? Reflect.get(target, key, receiver) : target[key];
  } });
  const value = proxy.label;
  document.querySelector('#result').textContent = lines.join('\n') + '\n结果：' + value;
}
document.querySelector('#mode').addEventListener('change', run); run();
</script></html>
```

:::
