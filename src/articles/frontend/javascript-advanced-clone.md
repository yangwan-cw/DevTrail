---
title: 深拷贝与对象图
icon: code
---

# 深拷贝与对象图

编辑表单时希望“取消”后不改变原始数据，直接赋值却发现原对象也变了。问题在于复制了引用，而没有建立新的数据边界。深拷贝需要复制的不只是几层花括号，而是对象之间的连接关系。

## 引用赋值、浅拷贝与深拷贝

```js
const original = { profile: { name: '林' } };
const same = original;
const shallow = { ...original };
console.log(same === original); // true
console.log(shallow === original); // false
console.log(shallow.profile === original.profile); // true
```

浅拷贝新建了外层，却继续共享嵌套对象。深拷贝要为约定范围内的可变子对象建立副本。但它不等于“复制所有能触及的东西”：函数、DOM、资源句柄、原型与描述符都需要单独定义策略。

![共享引用和循环引用组成对象图，克隆时需要用同一份映射保留连接关系](./assets/javascript-advanced/clone-graph.png)

## 为什么单纯递归会失败

```js
const user = { name: '林' };
user.self = user;
// 无记忆递归访问 self，会再次进入 user，永远没有结束边界。
```

还有一种更隐蔽的情况：两个属性指向同一个子对象。分别递归复制会生成两个不同副本，虽然字段相同，身份关系却改变了。正确的记忆表既解决环，也保留共享子结构。

## 先登记副本，再递归子项

下面只支持普通对象、null 原型对象和数组，保留自有可枚举字符串及 Symbol 键；不保留属性描述符，也不支持类实例、Date、Map、Set 等特殊对象。限制写清楚，才能判断能否用于业务数据。

```js
function cloneData(value, seen = new WeakMap()) {
  if (value === null || typeof value !== 'object') {
    if (typeof value === 'function') throw new TypeError('不支持函数');
    return value;
  }
  if (seen.has(value)) return seen.get(value);
  const prototype = Object.getPrototypeOf(value);
  if (!Array.isArray(value) && prototype !== Object.prototype && prototype !== null) {
    throw new TypeError('只支持普通数据对象与数组');
  }
  const copy = Array.isArray(value) ? new Array(value.length) : Object.create(prototype);
  seen.set(value, copy);
  for (const key of Reflect.ownKeys(value)) {
    if (!Object.prototype.propertyIsEnumerable.call(value, key)) continue;
    Object.defineProperty(copy, key, {
      value: cloneData(value[key], seen),
      writable: true, enumerable: true, configurable: true,
    });
  }
  return copy;
}
```

seen 必须在一次完整克隆中共享，并在进入子项前登记。如果每次递归都创建新的 WeakMap，环仍无法打断。使用 defineProperty 创建数据属性，也避免将特殊键误当原型设置入口。

这个实现读取 getter 时仍会执行 getter，因此不应用于不受控对象。对同一数组先设置长度，再只复制存在的键，才能保留稀疏位置，而不是把空位变成显式 undefined。

## JSON不是通用深拷贝器

```js
const result = JSON.parse(JSON.stringify({
  missing: undefined,
  when: new Date('2024-01-01T00:00:00Z'),
}));
console.log(result); // missing消失，when成为字符串
```

JSON 不能表达循环关系，BigInt 默认也不能直接序列化；函数、Symbol 等会被省略或转换，原型和共享身份不会保留。它适合交换约定好的 JSON 数据，不适合“复制任何对象”。

需要复制更丰富类型时，可评估环境支持的 structuredClone，但它也不支持任意函数、DOM 等对象，不是原型与行为的完整复刻。选方法之前先列清楚数据类型，通常比不断补手写分支更可靠。

## 不需要总是深拷贝整棵树

如果只是修改 profile.name，可以只复制这条修改路径。未修改分支继续共享，在明确不可变更新约定下通常更省成本。深拷贝是隔离策略之一，不应成为每次渲染前的默认操作。

## 为什么函数参数改了对象，外面的值也变了

```js
function edit(user) { user.name = '周'; }
const original = { name: '林' };
edit(original);
console.log(original.name); // 周
function replace(user) { user = { name: '替换' }; }
replace(original);
console.log(original.name); // 周
```

调用时参数绑定接收到同一个对象值，因此修改属性会观察到共享对象变化；但给局部参数重新赋值，只改变局部绑定，不会把调用方original自动重新赋值。

这里应理解为对象身份被共享，不是JavaScript把调用方变量本身按另一套“引用传参”机制交给函数随意替换。变量、参数绑定与对象是三层不同概念。

## 为什么展开了，副本还会改到原对象

```js
const source = { name: '林', profile: { city: '杭州' }, tags: ['前端'] };
const draft = { ...source };
draft.name = '周';
draft.profile.city = '上海';
draft.tags.push('CSS');
console.log(source.name); // 林
console.log(source.profile.city); // 上海
console.log(source.tags); // ['前端','CSS']
```

外层属性值逐项复制：name是字符串值；profile和tags是对象值，复制后仍指向同一身份。一个操作没有污染source，不能证明所有层级都隔离，要看本次修改走到哪一层。

Object.assign同样不提供递归隔离，并且与对象展开在写入目标访问器等细节上还有差别。把两者都叫浅拷贝有助分类，但不能由此认定所有可观察行为完全一致。

## 什么叫足够深，需要从修改范围定义

```js
const source = { profile: { name: '林' }, preferences: { compact: true } };
const next = { ...source, profile: { ...source.profile, name: '周' } };
console.log(next.profile === source.profile); // false
console.log(next.preferences === source.preferences); // true
```

沿修改路径复制可以隔离profile修改，未变的preferences继续共享。它依赖“不再修改共享分支”的约定，不是无条件允许两边随意变化。

在不可变状态更新中，结构共享还能让相等比较识别哪些分支改变。深拷贝全部数据反而让所有身份变化，增加遍历、分配和无意义更新成本。

## 从编辑草稿看真正需要的契约

用户点取消时，希望未提交修改不影响已保存内容。可选方案不止“整个对象深拷贝”：

| 方案 | 实际隔离范围 | 适用条件 |
| --- | --- | --- |
| 直接引用 | 无隔离 | 双向编辑就是业务期望 |
| 外层浅拷贝 | 只隔离外层属性替换 | 可编辑字段都在外层，或嵌套结构不被修改 |
| 修改路径复制 | 隔离明确会写的分支 | 遵循不可变更新约定 |
| 深克隆约定数据 | 复制支持范围内的对象图 | 草稿需要独立修改多个深层分支 |
| 只提取编辑字段 | 转为轻量表单数据 | 常见业务表单，提交时再映射接口协议 |

最后一种常被忽视：原模型里可能有缓存、方法、DOM引用和服务句柄，表单根本不需要复制。明确提取name、address等字段，往往比写万能克隆更安全。

## 深克隆要同时保留环和共享关系

```js
const shared = { city: '杭州' };
const source = { home: shared, invoice: shared };
// 使用前面定义的cloneData
const copy = cloneData(source);
console.log(copy.home !== source.home); // true
console.log(copy.home === copy.invoice); // true
```

两个断言一样重要：副本与原对象隔离，同时副本内部仍知道两条路径指向同一份地址。若没有记忆表分别复制home和invoice，语义就可能从“一份共同地址”变成“两份独立地址”。

所以深拷贝不是“所有嵌套对象都必须互不相同”，而是建立一张新对象图，并保留必要连接关系。

## 特殊类型为什么不能只递归Object.keys

Date的数据不只是可枚举字段，Map/Set有自己的内部结构，RegExp有模式与标记，类实例可能依赖私有状态。用空对象接收它们的可枚举属性，即使没有报错，也可能丢掉主要含义。

| 类型或特征 | 需要决定的策略 |
| --- | --- |
| Date、RegExp | 复制相应数据，是否保留lastIndex等状态 |
| Map、Set | 递归处理哪些键和值，如何保留内部共享身份 |
| Symbol键、不可枚举属性 | 是否在复制范围内 |
| getter/setter | 复制描述符还是读取值，读取会不会执行副作用 |
| 原型、类实例、私有字段 | 是否需要行为和品牌，而不只是数据 |
| 函数、DOM、资源句柄 | 共享、拒绝还是专门重建，不能假装都能复制 |
| 稀疏数组 | 保留空位还是填undefined，两者语义不同 |

这也是前面的cloneData明确拒绝特殊类型的原因。限制不是缺点，隐瞒限制才会让调用方误用。

## structuredClone解决什么，不解决什么

```js
const source = { date: new Date('2024-01-01T00:00:00Z'), map: new Map() };
source.self = source;
const copy = structuredClone(source);
console.log(copy.self === copy); // true
console.log(copy.date instanceof Date); // true
console.log(copy.map instanceof Map); // true
```

它支持一定范围的数据类型和循环关系，适合许多数据克隆场景。但不能克隆任意函数或DOM，也不完整保留普通对象的访问器、描述符和自定义类行为。自定义类实例克隆后的原型与私有状态，不能按原对象理所当然地假设。

可转移对象的transfer还属于另一种契约：某些底层资源被转移后，原端可能失去访问能力，不是“多留一份独立副本”。如果后续仍要使用原ArrayBuffer，就不应随手加入transfer列表。

使用前要检查目标环境与具体数据类型，不要仅凭函数名称就宣布它是任何对象的完美复制。

## 深比较、序列化与克隆不要互相代替

深比较回答是否按某套规则内容相等，序列化回答如何编码，克隆回答如何建立新身份。JSON.stringify结果相同不证明对象在所有语义上等价；两个clone结果内容相同也不代表===为true。

判断表单是否修改，更适合比较规范化后的可编辑数据；不要把完整组件实例JSON化后比较。处理循环、键顺序、特殊数值和缺失字段的策略，都应是明确的数据协议。

## 实验：副本还认识自己吗

::: sandpack#static 克隆循环与共享子对象

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>对象图克隆</title><style>body{margin:16px;font:16px/1.6 sans-serif}button{font:inherit}output{display:block;white-space:pre-wrap}</style>
<button id="run" type="button">复制对象图</button><output id="result"></output>
<script type="module">
function clone(value, seen = new WeakMap()) {
  if (value === null || typeof value !== 'object') return value;
  if (seen.has(value)) return seen.get(value);
  const copy = Array.isArray(value) ? [] : {};
  seen.set(value, copy);
  for (const key of Object.keys(value)) copy[key] = clone(value[key], seen);
  return copy;
}
function run() {
  const child = { count: 1 };
  const source = { a: child, b: child }; source.self = source;
  const copy = clone(source); copy.a.count = 2;
  document.querySelector('#result').textContent = '外层独立：' + (copy !== source) + '\n副本自指：' + (copy.self === copy) + '\n共享结构保留：' + (copy.a === copy.b) + '\n原值：' + source.a.count + '\n副本值：' + copy.b.count;
}
document.querySelector('#run').addEventListener('click', run); run();
</script></html>
```

:::

实验缩小到固定的普通数据对象，专门观察 seen 的作用；不能将其中简化实现直接当作任意输入的克隆工具。
