---
title: JavaScript对象引用与数据建模
icon: code
---

# JavaScript对象引用与数据建模

复制一份商品数据，改副本却影响原数据，往往不是赋值失效，而是两个名字仍访问同一个对象。对象的身份与对象的内容必须分开理解。

## 对象为什么比一组散乱变量更合适

商品的编号、名称、价格与数量描述同一个实体。放在对象里，可以一起传递、验证和更新；只用 productName1、price1、count1 这类名字，数据一多就难以保持对应关系。

```js
const item = { id: 'book-1', title: 'JavaScript笔记', priceCents: 5900, quantity: 1 };
console.log(item.title);
const key = 'quantity';
console.log(item[key]); // 1
```

点语法使用明确的属性名，方括号可以按运行时的 key 取值。item.key 读取的是名为 key 的属性，不是变量 key 所指的字段。

## 赋值复制引用，不复制全部对象

```js
const first = { quantity: 1 };
const second = first;
second.quantity = 2;
console.log(first.quantity); // 2
console.log(first === second); // true
```

两个绑定保存可访问同一对象的引用。改变 second 指向的新对象，与修改共享对象上的属性，产生不同影响。

![两个名字可以引用同一个对象，复制外层后嵌套对象也可能继续共享](./assets/javascript/object-references.png)

示意图用于解释对象身份，不是对引擎物理内存分配的精确承诺。不要把“原始值一定在栈、对象一定在堆”当成语言所有实现的固定布局规定。

## 参数重新赋值为什么不改调用方绑定

```js
function replace(item) { item = { quantity: 99 }; }
const original = { quantity: 1 };
replace(original);
console.log(original.quantity); // 1
```

参数是一个新的局部绑定。重新赋它只改局部引用；通过原引用修改属性才会影响共享对象。这个区别解释了大量“函数传对象后到底会不会改”的疑问。

## 浅复制为什么不够

```js
const original = { profile: { name: '林' } };
const copy = Object.assign({}, original);
copy.profile.name = '周';
console.log(original.profile.name); // 周
```

对这个普通数据记录而言，外层是新对象，但 profile 属性仍保存相同嵌套引用。浅复制不递归复制后代。需要独立编辑资料时，应明确哪些层需要复制，而不是看到外层 !== 就认定所有数据独立。

```js
const isolated = Object.assign({}, original, {
  profile: Object.assign({}, original.profile)
});
```

这只隔离例子中的两层结构。更复杂图结构、特殊对象与循环引用需要对应方案；JSON 往返也不是通用深复制，详见 [BOM与JSON](./javascript-bom-json.md)。

## 属性遍历与实体身份

for...in 可以遍历可枚举字符串属性，可能包含继承来的属性。只处理记录自身字段时，应使用合适的自身属性检查或 Object.keys 等方法。

删除列表元素用稳定 id，不要用当时的位置充当永久身份。列表排序、过滤或删除后，索引可能改变，实体编号不应跟着改变。

const 对象允许属性更新，因为绑定未被重新赋值；它不保证嵌套数据不可变。

### 实验：三种复制方式分别共享哪一层

::: sandpack#static 引用赋值浅复制与嵌套复制

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>对象引用实验</title><style>body{margin:16px;font:16px/1.6 sans-serif}select{max-width:100%;font:inherit}output{display:block;white-space:pre-wrap;margin-top:12px}</style>
<label>复制方式 <select id="mode"><option value="alias">直接赋值</option><option value="shallow">只复制外层</option><option value="nested">复制外层和profile</option></select></label><output id="result"></output>
<script type="module">
const mode = document.querySelector('#mode');
function update() {
  const original = { quantity: 1, profile: { name: '林' } };
  const copy = mode.value === 'alias' ? original : Object.assign({}, original);
  if (mode.value === 'nested') copy.profile = Object.assign({}, original.profile);
  copy.quantity = 2;
  copy.profile.name = '周';
  document.querySelector('#result').textContent = `原对象：${JSON.stringify(original)}\n外层相同：${copy === original}\n嵌套相同：${copy.profile === original.profile}`;
}
mode.addEventListener('change', update);
update();
</script></html>
```

:::

直接赋值影响原对象两处字段；浅复制只隔离 quantity；复制 profile 后，原对象的两处字段都保持不变。问题不是“有没有复制”，而是“复制到了哪一层”。

## 实际开发如何避免隐蔽联动

在函数约定中明确输入是否会被修改，编辑草稿按需要隔离对应结构，列表操作使用稳定身份。先画清引用关系，再选择复制策略，不要仅凭 JSON 展示内容相同推断对象相同。
