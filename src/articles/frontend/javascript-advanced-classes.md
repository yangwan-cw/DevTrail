---
title: class继承与super语义
icon: code
---

# class继承与super语义

class 将构造、实例方法、访问器和静态能力集中表达，减少手动拼装原型链的零散代码。它建立在原型机制上，但不等于将 function 换一个关键字，调用限制与继承行为都有自己的规则。

## 实例、原型与构造器各放什么

```js
class User {
  constructor(name) { this.name = name; }
  greet() { return this.name; }
  static create(name) { return new this(name); }
}
const user = User.create('林');
console.log(Object.hasOwn(user, 'name')); // true
console.log(Object.hasOwn(user, 'greet')); // false
console.log(User.prototype.greet === user.greet); // true
```

构造函数赋值的数据是实例自有属性，普通实例方法在 prototype 上，static 方法在类构造器对象上。class 方法默认不可枚举，类体默认严格，类不能直接作为普通函数调用，也不能像函数声明那样在初始化前随意使用。

方法取出后不会自动绑定实例 this。箭头类字段可以保留实例接收者，但每个实例会有独立的函数值，这是便利性与共享方法之间的选择。

## extends建立两条重要关系

```js
class Admin extends User {
  constructor(name, role) {
    super(name);
    this.role = role;
  }
  greet() { return super.greet() + '：' + this.role; }
}
console.log(Object.getPrototypeOf(Admin.prototype) === User.prototype); // true
console.log(Object.getPrototypeOf(Admin) === User); // true
```

实例方法查找沿 Admin.prototype → User.prototype；静态方法查找沿 Admin → User。于是 Admin 可以继承 create，而 create 中的 new this 在由 Admin.create 调用时创建 Admin。静态方法不是自动复制到每个实例上的函数。

## super不是父类实例

派生类构造函数通常要先 super(...) 初始化 this，再使用 this。它不是简单的 `Parent.call(this)` 替换：派生构造与 new.target 等语义有区别，继承内置类型时尤其不能靠普通 call 模拟。

实例方法中的 super.greet 从方法所属对象的父级开始查找，但调用时仍以当前接收者作为 this。因此父类方法可以读取子类实例数据。不能将它解释为“去一个固定父类对象上运行”。

## 私有字段表达访问边界

```js
class Counter {
  #value = 0;
  increase() { return ++this.#value; }
  get value() { return this.#value; }
}
const counter = new Counter();
console.log(counter.increase(), counter.value); // 1 1
```

#value 不是普通字符串键，Reflect.ownKeys 不会把它当成可枚举私有属性列出来。方法需要正确的私有品牌，借给普通对象调用会失败；子类也不能直接用相同拼写访问父类的私有字段。私有字段是封装手段，不是加密存储或网络安全机制。

## 多态依赖行为契约，而不只依赖继承

```js
function renderSummary(model) { return model.summary(); }
const order = { summary() { return '订单'; } };
const report = { summary() { return '报表'; } };
console.log(renderSummary(order), renderSummary(report));
```

调用方依赖 summary 能力，不一定需要它们继承同一个父类。继承适合稳定的“是一种”关系，组合适合组装不同能力。用 mixin 增加方法时，还要注意命名冲突、状态初始化与 super 解析，不是 Object.assign 过去就获得了完整类语义。

## 转译语法与补齐运行时能力不同

转译器可以将部分新语法转换为目标环境可执行的形式，但不能仅靠语法改写创造缺失的全部原生能力。内置 API 可能需要 polyfill，某些特性还存在语义或性能边界。阅读转译产物时，重点看原型链接、方法描述符和构造路径，不必背下版本相关的每个辅助函数名字。

## 实验：实例方法与静态方法走不同路径

::: sandpack#static 观察extends的两条继承链

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>类继承</title><style>body{margin:16px;font:16px/1.6 sans-serif}button{font:inherit}output{display:block;white-space:pre-wrap}</style>
<button id="run" type="button">创建子类实例</button><output id="result"></output>
<script type="module">
class User { constructor(name) { this.name = name; } greet() { return this.name; } static create(name) { return new this(name); } }
class Admin extends User { greet() { return super.greet() + '：管理员'; } }
function run() {
  const user = Admin.create('林');
  document.querySelector('#result').textContent = user.greet() + '\n实例继承：' + (Object.getPrototypeOf(Admin.prototype) === User.prototype) + '\n静态继承：' + (Object.getPrototypeOf(Admin) === User) + '\n子类实例：' + (user instanceof Admin);
}
document.querySelector('#run').addEventListener('click', run); run();
</script></html>
```

:::
