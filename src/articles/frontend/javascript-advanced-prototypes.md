---
title: 原型查找与继承设计
icon: code
---

# 原型查找与继承设计

一百个用户实例都有同样的 greet 方法，没有必要创建一百份相同函数。原型机制让多个对象共享行为，并在读取属性时沿关联对象继续查找。继承是查找关系，不是把父对象所有字段自动复制一份。

## 两种经常混淆的prototype

普通对象的内部 `[[Prototype]]` 表示它向谁继续查找属性，可用 Object.getPrototypeOf 观察。普通可构造函数的 .prototype 属性，则通常提供给 new 创建的实例作为原型。函数本身也是对象，它自己的内部原型与 .prototype 指向的对象是两条不同关系。

```js
function Person(name) { this.name = name; }
Person.prototype.greet = function() { return this.name; };
const user = new Person('林');
console.log(Object.getPrototypeOf(user) === Person.prototype); // true
console.log(Object.getPrototypeOf(Person) === Function.prototype); // true
```

不要说“所有函数都有 prototype”，箭头函数和普通方法等就不具有同样的构造能力。也不要依赖历史 `__proto__` 属性处理一般原型关系，优先使用标准对象方法。

![实例查找链与构造函数对象查找链彼此分开；prototype属性把构造器连接到实例共享的方法对象](./assets/javascript-advanced/prototype-chains.png)

## 读取沿链，写入不一定沿链修改

```js
const base = { level: 1 };
const child = Object.create(base);
console.log(child.level); // 1
child.level = 2;
console.log(child.level, base.level); // 2 1
delete child.level;
console.log(child.level); // 1，继承属性重新显现
```

对普通可写数据属性的赋值，常在接收者上创建自有属性，形成遮蔽。但继承属性若是 setter，赋值可能调用它；若不可写，则可能阻止写入。因此“读找父亲、写永远只写自己”也只是有条件的简化。

`'level' in child` 可包含继承属性；Object.hasOwn(child,'level') 只检查自有属性。原型为 null 的对象没有 Object.prototype 上的方法，不能假定每个对象都可直接调用 hasOwnProperty。

## 原型上放可变实例数据，会发生共享

```js
function Team() {}
Team.prototype.members = [];
const a = new Team(), b = new Team();
a.members.push('林');
console.log(b.members); // ['林']
```

a 没有替换 members，而是修改共同读取到的数组。应将每个实例独有的数据放构造函数，共享方法放原型。这也是早期简单原型链继承容易出问题的原因之一。

## 继承需要同时考虑数据与方法

```js
function Person(name) { this.name = name; this.tags = []; }
Person.prototype.greet = function() { return this.name; };
function Student(name, grade) {
  Person.call(this, name);
  this.grade = grade;
}
Student.prototype = Object.create(Person.prototype);
Object.defineProperty(Student.prototype, 'constructor', {
  value: Student, writable: true, configurable: true, enumerable: false,
});
Student.prototype.study = function() { return this.grade; };
```

借用构造函数为每个实例初始化独有数据，Object.create 建立方法查找链，不必为了建链再执行一次 Person。直接 `Student.prototype=Person.prototype` 会共享同一个方法对象，修改子类方法也会污染父类。

constructor 只是通常存在的普通属性，不是 new 的唯一依据，也不能可靠证明对象来自哪个构造函数。重设 prototype 不会追溯修改旧实例的内部原型；旧实例和新实例可能走不同查找链。

## instanceof回答的是链关系，不是完整类型定义

常规 instanceof 检查构造器 prototype 是否出现在对象链上；跨 realm、定制 Symbol.hasInstance 和原型变更都可能影响结果。数组判断用 Array.isArray 更直接。继承层次不是越多越专业，如果只是复用一个小能力，组合对象或函数通常比强行建立父子类型更清楚。

## 用一张表分清class、prototype与双下划线原型

| 名称 | 它是什么 | 不是什么 |
| --- | --- | --- |
| class | 定义类及其构造、方法与继承规则的语法 | 一份自动复制给每个实例的普通对象 |
| Constructor.prototype | 常见可构造函数/类上的属性，参与实例原型设置 | Constructor自身的内部原型 |
| 对象的`[[Prototype]]` | 属性查找继续前进的内部关联 | 对象自己的所有属性集合 |
| `__proto__` | 部分对象通过历史访问器暴露的原型操作入口 | 每个对象必有的自有数据属性 |
| constructor | 原型上常见的普通属性 | 不可修改的真实出生证明 |

null原型对象可以没有继承来的`__proto__`访问器；对象也能有自己的同名属性。因此理解内部关系用Object.getPrototypeOf，不通过某个普通属性名字猜全部对象模型。

## 读取一个属性，实际查找了哪些位置

```js
const base = { status: '默认', get label() { return this.name; } };
const child = Object.create(base);
child.name = '林';
console.log(child.label); // 林
```

读child.label时，先检查child自身，再在base找到访问器。调用getter时this仍是最初接收者child，所以它能读到child.name。**沿原型找到了方法，不代表方法就以那个原型对象作为this。**

常见读取路径可概括为：先查自有属性；找到数据属性就取值，找到访问器就按接收者调用getter；没找到则继续向内部原型；到null仍没有则得到undefined。Proxy等特殊对象还会参与相应拦截，不应把这段概括当成所有内部方法的完整实现。

这与词法作用域链不同。obj.name查对象属性链，函数体中的裸标识符name查词法环境；函数恰好作为对象方法，也不把两条链合并。

## 写入继承属性，为什么有时不是遮蔽

```js
const base = {
  set score(value) { this.savedScore = value; },
};
const child = Object.create(base);
child.score = 10;
console.log(child.savedScore); // 10
console.log(Object.hasOwn(child, 'score')); // false
```

继承setter处理了赋值，并在接收者上写入savedScore，child并没有因此多出一个自有score数据属性。继承来的不可写数据属性则可能阻止赋值，在严格模式下触发错误。

因此排查“赋值没生效”时，要看属性描述符和原型，不只看当前对象有没有这个键。更多属性规则见[属性描述符与对象约束](./javascript-advanced-descriptors.md)。

## new的教学模型与返回值例外

对常见普通构造函数，可以按以下过程理解：建立新对象、按构造器相关prototype设置其内部原型、以这个对象为this执行构造逻辑，再根据构造结果规则返回。

```js
function First() { this.name = '实例'; return 3; }
function Second() { this.name = '被替代'; return { name: '显式对象' }; }
console.log(new First().name); // 实例
console.log(new Second().name); // 显式对象
```

这个模型有边界：并非所有可调用函数都可构造；派生类、内置构造器与Reflect.construct还有额外规则。不要将一个只支持普通函数的手写new当作语言完整实现。

原型决定共享查找，不替你执行初始化。例如 `Object.create(Person.prototype)` 可以建立查找关系，却不会自动运行Person构造函数。

## 修改原型对象与替换prototype是两回事

```js
function User() {}
const oldUser = new User();
const originalPrototype = User.prototype;
originalPrototype.read = function() { return '旧链新增'; };
console.log(oldUser.read()); // 旧链新增
User.prototype = { read() { return '新链'; } };
const newUser = new User();
console.log(oldUser.read(), newUser.read()); // 旧链新增 新链
console.log(oldUser instanceof User); // false，在这个普通instanceof场景下
```

旧实例仍指向originalPrototype；替换构造器的prototype属性，不会让旧实例自动换链。普通instanceof现在使用新的User.prototype检查，结果也可能随之改变。这是为什么不能把instanceof结果等同永远不变的“创建历史”。

在运行中频繁修改对象原型也会增加理解成本，并可能影响引擎优化。通常在对象创建或类定义时建立稳定关系，而不是靠动态换链修补业务状态。

## 实例链与静态链不能画成同一条

```js
class Parent {
  read() { return '实例能力'; }
  static create() { return new this(); }
}
class Child extends Parent {}
const child = Child.create();
console.log(Object.getPrototypeOf(child) === Child.prototype); // true
console.log(Object.getPrototypeOf(Child.prototype) === Parent.prototype); // true
console.log(Object.getPrototypeOf(Child) === Parent); // true
```

Child.create沿构造器对象链找到Parent.create，调用this仍为Child，所以new this创建Child实例；child.read则沿实例原型链寻找。静态成员不在child上自动出现，实例方法也不直接成为Child.read。

这能解释class与prototype的关系，但class还有严格模式、不可普通调用、字段初始化和私有成员等规则，不能把它仅称作文本替换的语法糖。

## 原型共享哪些内容，实例拥有哪部分状态

共享方法能减少重复函数对象，但共享数组会让不同实例互相影响。常见安排是实例拥有可变数据，原型拥有稳定行为。若方法创建闭包，内部还可能有每实例独立状态，需要同时看词法关系和原型关系。

不要直接给Object.prototype添加业务字段。for...in、属性探测和不严谨的合并代码可能受到影响；外部数据中的特殊键也不能不加约束地写入任意对象。把“练习原型”扩散成全局内置对象修改，会让问题跨模块传播。

字典数据可评估Map或Object.create(null)，读自有字段用Object.hasOwn。它们不是唯一安全措施，但比依赖对象碰巧没有同名继承字段更明确。

## 继承与组合在实际项目中怎么选

稳定的类型特化，例如一类处理器在共同契约上增加行为，可以采用继承。仅为了“两个功能都能记录日志”而创建深层父类，则容易把无关能力绑在一起。用参数、函数或独立服务组合能力，通常更容易替换和测试。

选择继承后，应让子类型满足调用方对基础契约的预期，不能只是借到几个方法，却改变返回类型、异常约定与资源生命周期。原型链解决查找复用，无法自动证明业务抽象合理。

## 实验：自有属性遮蔽与删除

::: sandpack#static 追踪属性从哪里来

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>原型查找</title><style>body{margin:16px;font:16px/1.6 sans-serif}button{font:inherit}output{display:block;white-space:pre-wrap}</style>
<button id="own" type="button">设置自有值</button><button id="remove" type="button">删除自有值</button><output id="result"></output>
<script type="module">
const base = { level: 1 }, child = Object.create(base);
function render() { document.querySelector('#result').textContent = '读取：' + child.level + '\n自有：' + Object.hasOwn(child, 'level') + '\n原型值：' + base.level; }
document.querySelector('#own').addEventListener('click', () => { child.level = 2; render(); });
document.querySelector('#remove').addEventListener('click', () => { delete child.level; render(); }); render();
</script></html>
```

:::

## 排查原型问题的顺序

先确认Object.hasOwn，再查看描述符；需要时逐层Object.getPrototypeOf观察查找链；单独记录函数实际调用接收者；最后再判断构造路径和prototype是否被替换。不要靠constructor字段或控制台一次展开结果推断全部关系。
