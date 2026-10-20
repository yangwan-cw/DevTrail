---
title: 作用域与闭包：从名字查找到状态存活
icon: code
---

# 作用域与闭包：从名字查找到状态存活

函数执行完了，为什么它里面的变量还在？回答之前，要先拆掉一个误解：**函数调用结束，只表示这段执行离开调用栈，不表示所有与它有关的数据都立即失效。** 外面保存的函数如果还需要访问那份局部状态，这种访问关系就可以继续存在。

闭包不是专门用来出题的语法。计数器、防抖、事件监听器、模块私有状态和组件回调，都在使用它。难点在于分清楚：函数保存的是访问哪一份绑定的能力，这份绑定之后有没有变化，又被谁长期持有。

## 一、作用域先解决名字冲突

假设每个函数中的index、user和count都写到同一个全局空间，不同模块很快互相覆盖。作用域为名字划定范围：内部可以声明自己的绑定，也可以按词法关系查找外部绑定。

```js
const name = '全局';
function createLabel() {
  const name = '局部';
  return name;
}
console.log(createLabel(), name); // 局部 全局
```

这里有两份同名绑定，不是同一个变量临时改了值。内部的name遮蔽外部name，但没有删除外部数据。

需要区分四个词：**名字**是代码中的标识符；**绑定**是某个环境中名字与值的关联；**值**可能是数字、字符串或对象等；**对象身份**用来判断是否同一个对象。闭包保留绑定，不等于对某个对象自动深拷贝。

## 二、词法查找不沿调用者往上找

```js
const region = '定义处';
function readRegion() { return region; }
function caller() {
  const region = '调用处';
  return readRegion();
}
console.log(caller()); // 定义处
```

逐步看这次调用：

1. readRegion被定义时，它位于外层词法范围。
2. caller执行，建立自己的局部region。
3. caller调用readRegion，只改变执行顺序，不改readRegion定义时的外部关系。
4. readRegion没有自己的region，继续在其词法外层找到“定义处”。

调用栈回答“谁正在等待谁返回”，作用域链回答“这个名字应该去哪找”。将这两条关系画成同一条链，就会把结果推错。

对象字面量通常不创建新的词法作用域。把函数放进obj属性，也不让obj的其他属性自动成为它的局部变量；访问对象成员应明确写obj.x或使用合适的this。

## 三、闭包是函数与词法环境的关联

```js
function createCounter() {
  let count = 0;
  return function increase() {
    count += 1;
    return count;
  };
}
const first = createCounter();
const second = createCounter();
console.log(first(), first(), second()); // 1 2 1
```

可以按时间分成五步：

| 时刻 | 发生什么 | 不能误解为什么 |
| --- | --- | --- |
| 第一次调用createCounter | 建立一份局部count并初始化为0 | 不是从全局找一个共享count |
| 创建increase | 形成访问这份count的词法关系 | 不是先调用increase |
| 返回increase | 外部first保存这个函数 | 不是把count复制成常量1 |
| 调用first两次 | 读写同一份count，依次得到1和2 | 不是每次重建createCounter的环境 |
| 第二次调用createCounter | 产生另一份独立count | 不是接着first从2开始 |

“函数加上其外部词法环境的关联”是理解闭包的核心。是否返回函数不是形成闭包的唯一条件；返回只是让这个关联容易在外部观察到。内部事件回调被宿主保存，也能延续对外部状态的访问。

## 四、保留绑定，为什么不同于保留快照

```js
function createState() {
  let value = 1;
  const read = () => value;
  value = 2;
  return read;
}
console.log(createState()()); // 2
```

read读取的是value绑定的当前值，而不是创建函数那一刻的1。外部值会变化时，闭包就可能看见变化。

若确实要快照，应明确保存当时需要的数据：

```js
function createReaders() {
  let count = 1;
  const snapshot = count;
  const live = () => count;
  const saved = () => snapshot;
  count = 3;
  return { live, saved };
}
const readers = createReaders();
console.log(readers.live(), readers.saved()); // 3 1
```

snapshot只是另一份绑定。如果它保存的是对象引用，仍不是深层快照；后来修改该对象的字段，saved读取相关字段时仍可能看到变化。快照需要冻结哪一层、复制哪些数据，应由业务定义。

## 五、循环里的var为何全是最终值

```js
const callbacks = [];
for (var index = 0; index < 3; index += 1) {
  callbacks.push(() => index);
}
console.log(callbacks.map(callback => callback())); // [3,3,3]
```

循环期间保存三个函数，函数体还没读取index。这个循环的var使用同一份绑定，循环结束时为3；后来三个函数再执行，都访问这份已变成3的绑定。

不是因为“点击慢了”才导致错误：即使完全没有异步，只要先保存、后调用，也会得到同样结果。

```js
const callbacks = [];
for (let index = 0; index < 3; index += 1) {
  callbacks.push(() => index);
}
console.log(callbacks.map(callback => callback())); // [0,1,2]
```

这种for-let写法提供每轮的独立绑定。注意，这不代表所有使用let的循环体都自动复制任意外层变量：如果let声明在循环外，多个回调仍可能共享外面的同一份绑定。

也可以用函数参数建立独立环境：

```js
function keep(value) { return () => value; }
const callbacks = [];
for (var index = 0; index < 3; index += 1) callbacks.push(keep(index));
console.log(callbacks.map(callback => callback())); // [0,1,2]
```

keep每次调用建立新的参数绑定。它不是将外层index冻结，而是建立了另一条查找路径。

## 六、实际场景：把稳定上下文留给后续调用

```js
function createPriceCalculator(discount) {
  return priceInCents => Math.round(priceInCents * discount);
}
const memberPrice = createPriceCalculator(0.8);
console.log(memberPrice(1000)); // 800
```

闭包将稳定折扣与多次价格计算分开。但如果业务要求用户等级变化后折扣也变化，就必须明确：重建计算器，还是让它读取可更新的状态？不能一边保存旧值，一边期待它自动变成新配置。

回调捕获旧配置是一类常见问题。每次调用工厂都会创建新环境，旧回调不会自动切换到新调用的环境。排查时先问“这个回调在哪次创建、读哪份绑定”，而不是只看变量名是否一样。

## 七、异步场景：可访问不代表结果仍有效

```js
function createSearch(request, render) {
  let version = 0;
  let disposed = false;
  return {
    async run(keyword) {
      const current = ++version;
      const rows = await request(keyword);
      if (!disposed && current === version) render(rows);
    },
    dispose() { disposed = true; version += 1; },
  };
}
```

version和disposed由同一组方法共享。请求回来时，闭包仍能访问它们，因此可以判断结果是否过期。这里解决的是提交资格，不会取消已发出的请求，也不负责吞掉请求错误；调用方仍要处理返回Promise的拒绝。

闭包让状态活得足够久，版本检查让晚到结果不再误写页面，两者是互补的。不能把“闭包能读取状态”当成“这个状态仍对应当前页面”。

## 八、封装私有状态，不等于不可修改

工厂函数可以只返回必要方法，不直接暴露内部数组：

```js
function createHistory() {
  const entries = [];
  return {
    add(text) { entries.push(String(text)); },
    read() { return [...entries]; },
  };
}
```

read返回新数组，外部push不会直接修改内部数组。但如果条目是对象，浅复制仍共享条目。接口是否暴露可变引用，是封装是否成立的重要部分，与有没有写private关键字不是同一个问题。

## 九、闭包什么时候才成为泄漏风险

有意保存一个计数器状态，是正常功能；组件卸载后，全局总线仍保存它的回调和大量旧数据，是生命周期失配。闭包不是天然泄漏，长期持有不再需要的数据才是问题。

![函数离开调用栈后仍可由外部回调访问词法状态；执行结束与状态不可达不是同一时刻](./assets/javascript-advanced/execution-environment.png)

取消计时器、移除监听器、注销订阅与清理缓存，都是切断访问路径。将某个局部变量设为null只移除一条关系，不能替代完整的资源清理。更具体的定位过程见[闭包可达性与资源释放](./javascript-advanced-memory.md)。

## 十、实验：实时绑定与快照并排观察

::: sandpack#static 绑定并不会自动变成快照

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>闭包绑定</title><style>body{margin:16px;font:16px/1.6 sans-serif}button{font:inherit;margin:4px}output{display:block;white-space:pre-wrap}</style>
<button id="increase" type="button">增加当前值</button><button id="rebuild" type="button">重新创建快照</button><output id="result"></output>
<script type="module">
function createState() {
  let count = 0;
  return { increase() { count++; }, read() { return count; }, snapshot() { const saved = count; return () => saved; } };
}
const state = createState();
let saved = state.snapshot();
function render() { document.querySelector('#result').textContent = '实时值：' + state.read() + '\n快照值：' + saved(); }
document.querySelector('#increase').addEventListener('click', () => { state.increase(); render(); });
document.querySelector('#rebuild').addEventListener('click', () => { saved = state.snapshot(); render(); }); render();
</script></html>
```

:::

先增加两次，实时值为2，旧快照仍为0；重新创建快照后才变为2。不是闭包有时实时、有时静态，而是两个函数从一开始就访问不同的绑定。

## 排查时固定问五个问题

1. 这个函数在哪定义，词法外层是什么？
2. 它读取哪一次调用产生的绑定？
3. 绑定后来被修改了吗，值是否又指向可变对象？
4. 谁保存这个函数，它还对应当前业务吗？
5. 什么时候解除订阅或取消资源，让不再需要的状态失去访问路径？

这五个问题能同时解释循环回调、旧配置、异步竞态与内存滞留，比只背“函数套函数”更接近真实开发。
