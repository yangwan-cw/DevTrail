---
title: 属性描述符与对象约束
icon: code
---

# 属性描述符与对象约束

对象并不是只有“键和值”。同一个字段能否写入、删除、枚举，以及读取时是否执行函数，都是属性自己的规则。描述符让这些行为成为可配置的接口，而不是靠使用者自觉遵守。

## 数据属性的四项规则

```js
const item = {};
Object.defineProperty(item, 'id', {
  value: 'p-1', writable: false, enumerable: true, configurable: false,
});
console.log(Object.getOwnPropertyDescriptor(item, 'id'));
```

value 是值，writable 控制重新写值，enumerable 影响常见枚举，configurable 控制删除与重新配置的范围。新建属性时，被省略的布尔项默认 false；对象字面量常见属性则通常可写、可枚举、可配置。两种创建方式的默认值不能混为一谈。

修改既有属性且未指定某项时，通常保留已有配置，不是重新套一遍新属性默认值。不可配置也不等于“任何修改都不可能”，例如可写的数据属性仍可更新值，并可将 writable 从 true 收紧到 false。

## 只读是属性规则，不是深层冻结

```js
const settings = {};
Object.defineProperty(settings, 'options', { value: { count: 1 } });
settings.options.count = 2; // 嵌套对象仍可修改
```

writable=false 阻止替换 options 这条属性的值，不禁止访问到的对象内部变化。非严格模式某些失败写入会静默失效，严格模式会抛 TypeError，调试时应确认运行环境。

## 访问器把读写变成显式行为

```js
let amount = 0;
const cart = {};
Object.defineProperty(cart, 'count', {
  enumerable: true,
  configurable: true,
  get() { return amount; },
  set(value) {
    if (!Number.isInteger(value) || value < 0) throw new RangeError('数量必须是非负整数');
    amount = value;
  },
});
cart.count = 3;
console.log(cart.count); // 3
```

访问器使用 get/set，不能在同一描述符里同时写 value/writable。setter 内再写 this.count 会再次触发自身，造成递归；应该使用独立存储。getter 读取也可能产生副作用，因此复制、序列化和调试读取并非永远“只看不执行”。

## 不同枚举方式看到的内容不同

| 方式 | 常见可见范围 |
| --- | --- |
| Object.keys | 自有、可枚举、字符串键 |
| for...in | 可枚举字符串键，可能包含继承属性 |
| Reflect.ownKeys | 全部自有字符串和Symbol键，不限可枚举 |
| Object.getOwnPropertyDescriptors | 全部自有属性的描述符 |

对象展开复制自有可枚举属性的值，不保留原访问器描述符；复制时可能调用 getter。需要保留描述符时，可以配合 Object.create 与 Object.getOwnPropertyDescriptors，但这仍不是嵌套对象的深拷贝。

## preventExtensions、seal与freeze逐步收紧

preventExtensions 禁止增加自有属性；seal 还将自有属性设为不可配置；freeze 进一步将自有数据属性设为不可写。它们都是浅层约束，freeze 不会递归冻结子对象，也不等于让访问器内部不再改变外部状态。

实际开发适合用描述符表达稳定标识、受控字段或库接口。不要将所有业务对象都改造成大量隐式 getter/setter，读取一次就触发请求的接口通常比显式方法更难理解。

## 严格模式把部分静默失败变成错误

模块和 class 的代码默认严格。经典脚本可在适用的指令位置加入 `'use strict'`。严格模式限制意外全局变量、with 等历史行为，但不是安全沙箱。不要用 eval 解析外部配置；JSON 数据应用 JSON.parse，并继续校验结构。

## 实验：枚举与只读互不替代

::: sandpack#static 观察属性的可见性和可写性

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>属性描述符</title><style>body{margin:16px;font:16px/1.6 sans-serif}button{font:inherit}output{display:block;white-space:pre-wrap;overflow-wrap:anywhere}</style>
<button id="run" type="button">尝试改写</button><output id="result"></output>
<script type="module">
function run() {
  const item = { name: '普通属性' };
  Object.defineProperty(item, 'id', { value: 'p-1', enumerable: false });
  let failure = '';
  try { item.id = 'p-2'; } catch (error) { failure = error.name; }
  document.querySelector('#result').textContent = 'Object.keys：' + Object.keys(item).join(', ') + '\n全部自有键：' + Reflect.ownKeys(item).join(', ') + '\nid：' + item.id + '\n写入结果：' + failure;
}
document.querySelector('#run').addEventListener('click', run); run();
</script></html>
```

:::
