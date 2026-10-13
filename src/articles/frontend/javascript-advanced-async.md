---
title: async与await的控制流
icon: code
---

# async与await的控制流

Promise 链把嵌套展开了，但条件、循环与清理逻辑仍可能被多个回调切碎。async/await 让依赖关系重新按顺序表达，同时保留异步结果与错误传播。它改变的是写法和暂停方式，不是把异步请求变成阻塞请求。

## async函数总是返回Promise

```js
async function read() { return 3; }
const value = read();
console.log(value instanceof Promise); // true
console.log(await value); // 3
```

函数体在首次暂停前同步执行。return 普通值会成为成功结果，throw 会使返回的 Promise 拒绝。返回另一个 Promise 会跟随其结果，但返回对象的身份不一定相同，不能用 `async function(){return p}` 推断结果 `=== p`。

## await暂停当前函数，不暂停整个页面

```js
async function run() {
  console.log('内部开始');
  await 1;
  console.log('内部继续');
}
console.log('外部开始');
run();
console.log('外部结束');
// 外部开始 → 内部开始 → 外部结束 → 内部继续
```

await 先计算右侧表达式，再按 Promise 结果恢复后续代码。即使右侧已经成功或只是普通值，后续语句也不会在原来的同步位置直接接着执行。若右侧函数本身有同步副作用，那些副作用会先发生，不能全部划到“await 后面”。

## 顺序写法可能无意中丢掉并发

```js
async function serial(loadA, loadB) {
  const a = await loadA();
  const b = await loadB();
  return [a, b];
}
async function concurrent(loadA, loadB) {
  return await Promise.all([loadA(), loadB()]);
}
```

两个独立耗时操作，串行约为两段耗时相加，并发等待约取决于较慢的一段。这里比较的是等待关系，不保证真实网络耗时精确相等。更重要的是：如果 B 的参数依赖 A 的结果，就不能直接改成并发。

不要先创建两个可能拒绝的 Promise，却很久以后才逐个 await；后者可能在处理器接上前就拒绝。独立任务用聚合方法及时建立观察关系更清楚。

## forEach不会等待异步回调

```js
async function saveInOrder(rows, save) {
  for (const row of rows) {
    await save(row);
  }
}
async function saveTogether(rows, save) {
  await Promise.all(rows.map(row => save(row)));
}
```

forEach 忽略回调返回的 Promise，外层函数不会因此等待，外层 try/catch 也不能自动收集它们的失败。先判断需要串行、全并发还是限流，再选循环结构，而不是看到数组就使用 forEach。

## try/catch必须覆盖真正的等待

```js
async function load(read) {
  try {
    return await read();
  } catch (error) {
    throw new Error('加载失败：' + error.message);
  } finally {
    console.log('结束等待');
  }
}
```

在这个位置，删除 await 直接 return read()，局部 catch 就不能捕获其稍后的拒绝，finally 也会先于异步完成执行。因此 return await 并非永远多余，要看当前函数是否承担错误转换与资源收尾。

catch 后返回空值会将错误转成成功。是否降级应由业务决定，不能为了不显示错误而返回一个不符合约定的假数据。finally 中不要随意 return，否则可能覆盖 try/catch 中原有的返回或错误。

## 为什么await了，任务还是没等完

await只能等待右侧表达式给出的结果，不能等待函数里没有归还的所有任务。把await当作“暂停直到这个函数及其任意后台工作全部结束”，会高估语言提供的完成契约。

```js
function brokenSave(save) {
  save(); // 启动操作但没有return
}
async function submit(save) {
  await brokenSave(save); // 实际上等待undefined，不能等待save的结果
  return '提交函数继续';
}
```

修复需要从brokenSave的接口开始：返回save()，让调用方拿到真正结果。仅把brokenSave声明为async却仍不return/await内部save，也不能自动把后台任务接进返回Promise。

可以按六类情况定位：

| 表面现象 | 真正没有被等待的东西 | 修复方向 |
| --- | --- | --- |
| await普通包装函数后仍提前 | 包装函数没返回内部Promise | 补return，明确完成契约 |
| await async函数后内部工作还在 | async函数启动了未return/await的任务 | 让必要子任务进入控制流 |
| await forEach后仍提前 | forEach返回undefined | for...of串行或map加all聚合 |
| await map后拿到Promise数组 | 数组本身不是自动聚合Promise | Promise.all等显式聚合 |
| await fetch后数据还在读 | 等到Response，不是内容消费完成 | 继续await json/text等读取 |
| await后DOM状态更新但没画面 | 微任务恢复不等于浏览器已经绘制 | 区分逻辑完成与渲染时机 |

## await数组，不会自动递归等待成员

```js
async function saveAll(rows, save) {
  const pending = rows.map(row => save(row));
  const values = await Promise.all(pending);
  return values;
}
```

`await pending` 只会得到这个数组，不会隐式遍历成员。Promise.all得到的是按输入顺序组织的结果，不代表操作也按这个顺序完成。

同样，map(async...)返回Promise数组；filter(async...)也不是异步筛选器，回调返回的Promise是对象真值，可能让所有元素都保留。先等待异步判断结果，再同步组织筛选，才是可解释的流程。

## forEach为什么是最容易误用的地方

```js
async function broken(rows, save) {
  rows.forEach(async row => {
    await save(row);
  });
  return '全部完成'; // 实际没有等待这些回调完成
}
```

forEach调用回调，但不使用回调返回值建立一份聚合结果。每个async回调产生自己的Promise，broken没有接管它们。`await rows.forEach(...)`也没有修复，因为它等待的仍是forEach的undefined。

这不仅影响顺序，还影响错误：外层try/catch无法因此自动捕获稍后异步回调的拒绝。失败的Promise可能失去处理者。

## 串行、并发和限流，是三种业务选择

for...of加await使下一项在前一项成功后启动，适合顺序依赖或限量访问；all加map在创建操作时并发启动，适合独立任务；大批量任务还需要限制在途数量，避免一次启动过多请求。

下面用固定批次展示一个简单上限，不宣称是吞吐最优的通用任务池：

```js
async function saveBatches(rows, save, size = 3) {
  if (!Number.isInteger(size) || size < 1) throw new RangeError('批次大小需为正整数');
  const results = [];
  for (let offset = 0; offset < rows.length; offset += size) {
    const batch = rows.slice(offset, offset + size);
    results.push(...await Promise.all(batch.map(row => save(row))));
  }
  return results;
}
```

同一批内快任务结束后，仍要等慢任务完成才启动下一批；全局任务池则可填补空位。当前实现一项失败就拒绝并停止启动后续批次，已经启动的同批任务仍可能继续。是否逐项收集失败、重试或取消，应按业务补充，而不是隐含在工具名字里。

## await暂停的边界，决定错误能否被局部处理

```js
async function direct(read) {
  try { return read(); }
  catch (error) { return '同步调用失败'; }
}
async function observed(read) {
  try { return await read(); }
  catch (error) { return '等待结果失败'; }
}
```

read同步抛错，两者都能进入catch；read返回稍后拒绝的Promise，direct的局部catch通常不处理它，observed则在await恢复为抛出时进入catch。这是返回结果与局部控制流的差别，不是return await无条件更好或无条件冗余。

finally同理：直接return一个尚未完成的Promise，局部finally会在离开函数时运行；如果需要清理动作确实发生在内容读取后，应等待那一步。反过来，finally中的return也可能覆盖原本错误，应避免无意吞错。

## 防止旧结果覆盖新状态，await本身不够

```js
function createLoader(request, render) {
  let version = 0;
  return async keyword => {
    const current = ++version;
    const result = await request(keyword);
    if (current === version) render(result);
  };
}
```

两个调用都正确await，但A晚于B完成时仍可能出现旧结果覆盖。版本只允许最新调用提交结果；取消和组件卸载还需另外设计。顺序写法保证的是单次函数内部依赖，不保证不同调用之间自动串行。

## 实验一：比较依赖顺序

::: sandpack#static 串行和并发的启动记录

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>异步控制流</title><style>body{margin:16px;font:16px/1.6 sans-serif}select,button{font:inherit}output{display:block;white-space:pre-wrap}</style>
<select id="mode" aria-label="执行方式"><option value="serial">串行</option><option value="concurrent">并发</option></select><button id="run" type="button">执行</button><output id="result"></output>
<script type="module">
const output = document.querySelector('#result');
const button = document.querySelector('#run');
async function run() {
  button.disabled = true;
  const lines = [];
  const task = name => { lines.push('启动' + name); return new Promise(resolve => setTimeout(() => { lines.push('结束' + name); resolve(name); }, 80)); };
  if (document.querySelector('#mode').value === 'serial') { await task('A'); await task('B'); }
  else { await Promise.all([task('A'), task('B')]); }
  output.textContent = lines.join('\n');
  button.disabled = false;
}
button.addEventListener('click', run);
run();
</script></html>
```

:::

## 实验二：外层完成与子任务完成

::: sandpack#static forEach与真正等待的区别

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>完成边界</title><style>body{margin:16px;font:16px/1.6 sans-serif}select,button{font:inherit}output{display:block;white-space:pre-wrap}</style>
<select id="mode" aria-label="遍历策略"><option value="foreach">forEach异步回调</option><option value="all">map与Promise.all</option><option value="serial">for...of与await</option></select><button id="run" type="button">执行</button><output id="result"></output>
<script type="module">
const button = document.querySelector('#run');
async function run() {
  button.disabled = true;
  const lines = [], observed = [];
  const log = text => { lines.push(text); document.querySelector('#result').textContent = lines.join('\n'); };
  function save(id) {
    log('启动' + id);
    const promise = new Promise(resolve => setTimeout(() => { log('完成' + id); resolve(id); }, 60));
    observed.push(promise); return promise;
  }
  async function execute() {
    const mode = document.querySelector('#mode').value;
    if (mode === 'foreach') [1,2].forEach(async id => { await save(id); });
    else if (mode === 'all') await Promise.all([1,2].map(save));
    else for (const id of [1,2]) await save(id);
  }
  await execute(); log('外层函数结束');
  await Promise.all(observed); button.disabled = false;
}
button.addEventListener('click', run); run();
</script></html>
```

:::

forEach模式中“外层函数结束”先于完成1和完成2；另外两种模式在必要子任务完成后才结束。实验最后对observed等待，只为了记录完整日志和恢复按钮，不改变被观察的execute函数已经提前结束的事实。

## 最后检查的是完成定义，不是await数量

一个函数写十个await也可能漏掉关键子任务；一个函数只return Promise.all也可能完整表达所有必要工作。评审时应从返回值一路追踪依赖与错误，确认“什么时候对调用方宣布完成”与业务含义一致。
