---
title: JavaScript的this与对象创建
icon: code
---

# JavaScript的this与对象创建

同一个函数放到两个对象上调用，可以操作不同对象的数据。这是 this 的价值；但将方法单独传给别人后，原接收者可能丢失，行为也会改变。

## this 为什么存在

如果每个方法都写死 user.name，就无法自然复用同一个行为。普通函数的 this 允许根据调用方式确定当前接收者，把行为与具体对象名称分开。

```js
function describe() { return this.name; }
const first = { name: '林', describe };
const second = { name: '周', describe };
console.log(first.describe(), second.describe()); // 林 周
```

不是函数定义在谁旁边，this 就永久是谁。先看调用表达式，再判断接收者。

## 方法提取后为什么失去原对象

```js
const user = { name: '林', describe() { return this.name; } };
const read = user.describe;
// read(); // 严格模式普通调用时this为undefined，访问name会报错
```

user.describe() 有接收者 user；read() 是另一种调用方式。浏览器非严格经典脚本中的普通函数默认调用，可能使用全局对象；严格模式和模块中的普通调用不应套用“this永远是window”。

回调需要保持对象关系时，可以明确通过 user.describe() 包装调用。事件监听中普通函数的 this 由监听调用约定决定，通常对应 currentTarget，不应当成业务对象。

## 箭头函数不是缩短版普通函数

箭头函数使用外层相关 this，不创建普通函数那样的 this 绑定。把对象方法随意改成箭头，可能无法再按 receiver.method() 的方式获得该对象。

选择函数形式要考虑调用语义，不能只根据哪种写法更短。

## 工厂函数与构造函数解决批量创建

```js
function createUser(name) { return { name }; }
function User(name) { this.name = name; }
const first = createUser('林');
const second = new User('周');
```

工厂明确创建并返回对象。构造调用则按 new 的规则创建实例、关联原型、用新实例作为 this 执行函数，并按返回值规则决定结果。

构造函数返回对象时可能替代新实例；返回普通原始值通常不会替代。不是任何函数名前加 new 都只是换一种普通调用写法，箭头函数也不能直接作为构造器。

## 为什么忘记 new 有风险

User('林') 不再按构造规则提供新实例。严格模式下 this 可能为 undefined，属性赋值报错；非严格场景还可能意外改全局对象。

构造函数名称常以大写开头表达意图，但命名不是运行时保护。已有 class 语法有自己的调用与继承规则，也不要简单概括成“完全一样”。

## 方法、静态能力与数据责任

某个实例的行为与构造器本身提供的工具是两个观察方向。不要把类方法、实例方法与所有函数都混成“反正能调用”。也不能只因 typeof 都是 object，就认为不同实例属于同一个对象。

### 实验：同一个函数的不同调用方式

::: sandpack#static 调用方式决定this的接收者

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>this调用实验</title><style>body{margin:16px;font:16px/1.6 sans-serif}select{max-width:100%;font:inherit}output{display:block;margin-top:12px}</style>
<label>调用 <select id="mode"><option value="first">first.describe()</option><option value="second">second.describe()</option><option value="detached">提取后单独调用</option></select></label><output id="result"></output>
<script type="module">
function describe() { return this.name; }
const first = { name: '林', describe };
const second = { name: '周', describe };
const mode = document.querySelector('#mode');
function update() {
  let result;
  try {
    if (mode.value === 'first') result = first.describe();
    else if (mode.value === 'second') result = second.describe();
    else { const detached = first.describe; result = detached(); }
  } catch (error) { result = `${error.name}：普通调用丢失接收者`; }
  document.querySelector('#result').textContent = result;
}
mode.addEventListener('change', update);
update();
</script></html>
```

:::

模块默认严格，提取调用会进入明确的错误分支。再把它改成包装函数 () => first.describe()，观察包装保留的是明确调用关系，而不是复制了函数内容。

## 实际开发的判断顺序

先区分普通函数与箭头，再看普通调用、方法调用、构造调用或环境提供的调用约定。回调若依赖业务对象，明确保持接收者；纯计算不需要对象状态时，直接用参数往往更容易测试。
