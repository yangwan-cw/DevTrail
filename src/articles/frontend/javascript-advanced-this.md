---
title: this绑定与调用适配
icon: code
---

# this绑定与调用适配

同一个函数赋给两个对象，为什么访问到不同的 name？因为普通函数的 this 通常由调用方式决定，而不是由定义时“属于哪个对象”决定。先找到真正的调用点，比背一张优先级表更可靠。

## 方法只是属性中的函数值

```js
function read() { 'use strict'; return this?.name; }
const first = { name: '林', read };
const second = { name: '周', read };
console.log(first.read(), second.read()); // 林 周
const detached = first.read;
console.log(detached()); // undefined
```

first.read() 保留了属性引用的接收者；赋值给 detached 后，只剩函数值。将 obj.method 作为回调交给其他 API，也可能丢失接收者。不是“函数跑到别处了”，而是调用表达式已经不同。

严格模式普通调用时 this 为 undefined；非严格模式普通函数会做 this 替换/装箱。模块默认严格，但函数自己的 this 模式由其定义环境决定，不是调用方开严格模式就改造所有被调用函数。浏览器经典脚本顶层与模块顶层的 this 也不同。

## call、apply与bind解决适配问题

```js
function label(prefix, suffix) { return prefix + this.name + suffix; }
const user = { name: '林' };
console.log(label.call(user, '[', ']')); // [林]
console.log(label.apply(user, ['[', ']'])); // [林]
const format = label.bind(user, '[');
console.log(format(']')); // [林]
```

call/apply 现在调用，bind 创建一个稍后调用的新函数。bind 还可以预置参数，并不只是修改 this。已经绑定的普通函数，再用 call 不能换掉其绑定接收者；但以 new 调用可构造的绑定函数时，会走构造流程，不使用之前绑定的 this 对象，预置参数仍保留。

new 只适用于可构造函数。箭头函数不可构造，也不能因为 bind 后就支持 new。不要把所有函数的行为都套进“new大于显式大于隐式”的口号。

## 箭头函数沿词法环境查找this

```js
const owner = {
  name: '林',
  createReader() { return () => this.name; },
};
const reader = owner.createReader();
console.log(reader.call({ name: '周' })); // 林
```

箭头函数没有自己的 this 绑定，call 不会为它建立新的 this。这里它读取 createReader 调用时形成的 this；对象字面量本身不会创建新的 this 作用域，所以直接把对象方法写成箭头，通常不能表达“读取当前对象”。

普通事件监听器的调用接收者与 DOM API 约定相关；需要触发源或注册节点时，event.target/currentTarget 通常比混用 this 更清楚。异步回调要保留实例接收者时，箭头函数或提前 bind 都可用。

## 手写call需要认识实现边界

```js
function invoke(fn, receiver, args) {
  return Reflect.apply(fn, receiver, args);
}
```

将 fn 临时挂到 receiver 的 Symbol 属性，再用 receiver[key]() 调用，可以演示接收者来自属性引用，但不等价原生 call：冻结对象不能加属性，原始值与 null 需要处理，getter/proxy 可能产生副作用，异常时还要 finally 删除临时属性。通用工具应直接使用语言提供的调用能力。

简化 bind 也常漏掉 new.target、构造返回值、原型关系与 name/length 等行为。可以用它理解“返回闭包并保存参数”，不能把一个箭头包装当作原生 bind 的完整替代。

## 函数身份也会影响解绑

```js
const handler = owner.createReader.bind(owner);
// element.addEventListener('click', handler);
// element.removeEventListener('click', handler);
```

每次 bind 都产生新函数。注册时 bind 一次、注销时再 bind 一次，两个函数不相同，原监听器不会因此被移除。保存适配后的函数，是调用适配与生命周期管理的交点。

## 从调用表达式逐项判断，而不是从函数名字判断

先区分词法this与普通函数this，再观察有没有构造调用、绑定函数或显式接收者。

| 调用形态 | 普通函数的关键依据 | 易错点 |
| --- | --- | --- |
| obj.read() | 属性引用的接收者是obj | 不是函数定义在哪就属于哪 |
| read() | 没有属性接收者，结合函数自身严格性 | 模块普通函数通常得到undefined |
| read.call(other) | 显式提供other，再按函数自身规则处理 | 箭头不会因此建立新的this |
| bound() | 已绑定的接收者 | 后续call通常不能覆盖 |
| new Constructor() | 构造过程中的接收者 | 目标首先必须可构造 |
| arrow() | 词法外层的this | “外层”不是最近一个对象字面量 |

这是一套判断顺序，不是所有函数都按同一张优先级表执行。绑定函数被new调用时要走构造语义，箭头函数本来就不参与动态接收者竞争。

## 属性链最终是哪一个对象在调用

```js
const outer = {
  name: '外层',
  inner: { name: '内层', read() { return this.name; } },
};
console.log(outer.inner.read()); // 内层
const moved = { name: '新接收者', read: outer.inner.read };
console.log(moved.read()); // 新接收者
```

outer.inner.read()不是因为整条表达式最左边是outer，就把this设为outer。直接承担read属性引用的对象是outer.inner。将同一个函数值赋到moved之后，又形成新的属性引用，接收者随之变化。

```js
const user = { name: '林', read() { return this?.name; } };
console.log((user.read)()); // 林，单纯括号保留相关引用
console.log((0, user.read)()); // undefined，在模块严格语义下按普通调用
```

逗号表达式先求值并返回函数值，和单纯加括号不同。赋值表达式、解构和回调传递也常让调用不再保留原属性接收者。排查时应看最终调用产生的引用，而不是只看源码里有没有出现user。

## 箭头函数的外层this，来自哪次调用

```js
const owner = {
  name: '林',
  make() {
    return {
      ordinary() { return this?.name; },
      arrow: () => this.name,
    };
  },
};
const pair = owner.make();
const other = { name: '周' };
console.log(pair.ordinary.call(other)); // 周
console.log(pair.arrow.call(other)); // 林
```

ordinary建立自己的this，arrow则使用make那次执行的this。返回的对象字面量没有建立一个新的this环境，所以arrow并不是“返回对象的方法，就自动指向返回对象”。

若换成 `owner.make.call(other)` 创建pair，新箭头便使用other。决定点是**箭头在哪个this环境中被创建**，不是以后把它放进哪个属性。

类中的箭头字段也遵循相应词法环境，但每个实例获得自己的函数；原型上的普通方法通常共享函数值。不要为了彻底避开this，把所有方法都换成箭头，再忽略函数身份、内存和继承覆盖方式的变化。

## new与bind放在一起，发生的不是强行改写对象

```js
function Person(name) { this.name = name; }
const target = { name: '原对象' };
const BoundPerson = Person.bind(target, '新实例');
const person = new BoundPerson();
console.log(person.name, target.name); // 新实例 原对象
console.log(person instanceof Person); // true
```

构造调用没有把数据写进先前绑定的target，而是通过目标构造器的构造能力创建实例；预置参数“新实例”仍传给Person。这与 `BoundPerson()` 的普通绑定调用不同。

构造函数显式返回对象时，最终结果还可能是那个返回对象；返回普通原始值时，普通基类构造通常仍返回新建实例。因此“this一定就是最后拿到的返回值”也不是所有构造函数的绝对规律。

## 严格性属于被调用函数，不属于调用者的愿望

```js
function strictRead() { 'use strict'; return this; }
console.log(strictRead.call(null)); // null
console.log(strictRead.call(3)); // 3，不在这里自动装箱成Number对象
```

普通非严格函数可能把null/undefined替换成其所在realm的全局this，并将部分原始值装箱；严格函数保留显式传入值。不要用一个经典script里的结果去解释所有模块代码，更不要把浏览器window与Node全局环境混成同一个对象。

箭头函数不接受动态this，不代表call/apply完全没用：参数仍可传入，只是它不会按普通函数方式接受新的this。bind也能预置箭头函数参数，但不能给它补上构造能力。

## 实际开发：三种回调适配方式如何选

```js
class Panel {
  constructor(button) {
    this.button = button;
    this.count = 0;
    this.onClick = this.onClick.bind(this);
    button.addEventListener('click', this.onClick);
  }
  onClick(event) {
    this.count += 1;
    event.currentTarget.textContent = String(this.count);
  }
  destroy() {
    this.button.removeEventListener('click', this.onClick);
  }
}
```

这里绑定一次并保存，确保注册与移除使用同一函数。另一种是保存箭头包装 `event => this.onClick(event)`；它在执行时读取当前onClick属性，和预先bind某一个方法值还有差别。若方法之后会被替换，包装和绑定可能调用不同版本。

第三种是不依赖实例this，将需要的状态和动作作为显式参数传给回调。没有“所有场合都应优先箭头”的规则：需要词法接收者用箭头，需要保留固定函数/接收者组合可用bind，需要通用计算则减少隐式上下文。

## 常见疑问：定时器和Promise会替我保留方法接收者吗

`setTimeout(user.read, 0)`传入的是函数值，不会自动记住表达式来自user。Promise.then同样不因回调原来放在对象上就还原这个对象。宿主API可能有自己的回调调用约定，不能统一说“所有回调this都是window”。

解决问题应显式表达需求：`() => user.read()`在执行时进行对象方法调用；`user.read.bind(user)`固定当前方法值与接收者。需要解除监听时，两者都应保存包装后的函数身份。

## 实验：同一个函数的三种调用

::: sandpack#static 接收者来自哪里

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>this调用</title><style>body{margin:16px;font:16px/1.6 sans-serif}select{font:inherit}output{display:block;white-space:pre-wrap}</style>
<select id="mode" aria-label="调用方式"><option value="method">对象方法</option><option value="call">call换接收者</option><option value="bound">绑定后再call</option><option value="arrow">箭头再call</option></select><output id="result"></output>
<script type="module">
const owner = { name: '林', read() { return this.name; }, create() { return () => this.name; } };
const other = { name: '周' };
const bound = owner.read.bind(owner), arrow = owner.create();
function run() {
  const mode = document.querySelector('#mode').value;
  const value = mode === 'method' ? owner.read() : mode === 'call' ? owner.read.call(other) : mode === 'bound' ? bound.call(other) : arrow.call(other);
  document.querySelector('#result').textContent = value;
}
document.querySelector('#mode').addEventListener('change', run); run();
</script></html>
```

:::

## 推演练习：别先运行，先写接收者

面对 `factory.call(a).reader.call(b)`，先求factory.call(a)返回什么；若返回普通函数，后一个call可以为它提供b；若返回箭头，读取的this可能仍来自factory执行时的a。表达式长不改变规则，只是增加了中间值。

调试时记录函数种类、创建位置、最终调用表达式、严格性和实际接收者。this是调用契约的一部分，不是会随机漂移的全局变量。
