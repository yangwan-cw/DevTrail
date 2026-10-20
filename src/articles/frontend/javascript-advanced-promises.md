---
title: Promise状态与链式传播
icon: code
---

# Promise状态与链式传播

获取用户后获取订单，再根据订单加载详情。困难不是“晚一点执行”，而是把依赖顺序、返回结果与失败路径组织在一起。多层回调把这些规则分散在嵌套中，Promise 将一次最终结果变成可组合的对象。

## Promise承诺的是结果，不是创建线程

Promise 有 pending、fulfilled、rejected 三种状态。pending 可以走向成功或失败，终态不会再次改变。它描述一次操作的结果，不是持续推送多次值的事件流，也不会把耗时计算自动搬到其他线程。

```js
const task = new Promise((resolve, reject) => {
  console.log('立即执行');
  resolve(1);
  reject(new Error('这次已不起作用'));
});
task.then(value => console.log(value));
console.log('同步结束');
// 立即执行 → 同步结束 → 1
```

构造函数的 executor 同步执行，then 的回调异步调度。不要将“Promise 回调异步”简化成“new Promise 内的代码异步”。构造器中同步 throw 会转成拒绝；稍后定时器中抛出的异常不在这次同步调用的捕获范围内，应在异步回调中主动 reject。

## resolve与fulfilled不是同一个概念

resolve 普通值，可以将其作为成功结果；resolve 另一个 Promise，则跟随它的最终结果；resolve 带有可调用 then 的对象，也会按 thenable 协议处理。

```js
let finish;
const inner = new Promise(resolve => { finish = resolve; });
const outer = new Promise((resolve, reject) => {
  resolve(inner);
  reject(new Error('不会覆盖已确定的跟随关系'));
});
outer.then(console.log);
finish('订单就绪');
```

outer 调用 resolve(inner) 后，结果来源已经锁定，但 inner 未完成时 outer 仍可能处于 pending。“已决议”不能一律等同“已经 fulfilled”。这能解释为什么 resolve 调用了，后面的 then 却还没有执行。

## 每次then都创建新的结果通道

```js
const first = Promise.resolve(2);
const second = first.then(value => value * 3);
console.log(first === second); // false
second.then(console.log); // 6
first.then(console.log); // 2，原来的结果没被改写
```

then 返回的新 Promise，取决于本次处理函数的执行结果：

| 处理函数的行为 | 下一段接收到什么 |
| --- | --- |
| return 普通值 | 以这个值成功 |
| 没有 return | 以 undefined 成功 |
| return Promise / thenable | 跟随其结果 |
| throw 错误 | 以该错误失败 |
| 对应处理函数缺失 | 沿用上一段的成功值或失败原因 |

链式调用不意味着“每个 then 都拿到最初结果”。它拿到前一段产生的结果。最常见的问题是启动了异步操作，却没有把它返回给链。

```js
function loadOrders(userId) { return Promise.resolve([userId]); }
Promise.resolve({ id: 7 })
  .then(user => {
    return loadOrders(user.id); // 删除 return，下一段会提前拿到 undefined
  })
  .then(orders => console.log(orders));
```

## catch恢复的是后面的链

catch(handler) 可以理解为 then(undefined, handler)。处理函数正常 return，就把拒绝转换成后续的成功；需要继续失败，就再次 throw。记录一条日志但不重新抛出，也是在做“错误恢复”，即使这不是本意。

```js
Promise.reject(new Error('主数据源失败'))
  .catch(error => {
    console.log(error.message);
    return []; // 明确提供降级结果
  })
  .then(rows => console.log(rows.length)); // 0
```

`then(success, failure)` 的 failure 处理的是输入 Promise 的拒绝，不能捕获同一次 success 中抛出的异常。将 catch 接在后面，才能观察 success 产生的新拒绝。

## finally适合收尾，不适合改业务结果

finally 不接收成功值或错误原因。通常在清理完成后保留原结果；如果 finally 抛错或返回拒绝的 Promise，才会用这个新失败覆盖原结果。异步清理还会让后续链等待。

```js
Promise.resolve('数据')
  .finally(() => '不会替换数据')
  .then(console.log); // 数据
```

实际开发中，用 finally 恢复 loading、释放资源，用 then 转换数据，用 catch 做明确的降级或错误传播。三个位置的责任分开，比将所有逻辑塞进一个回调更容易维护。

## 为什么需要一份可传递的完成契约

传统回调中的成功、失败和下一步可能分别散落在参数和嵌套函数中。Promise把“一次操作最终如何结束”变成可传递的对象：调用方不必知道内部用了XHR、定时器还是缓存，只需遵循同一结果通道。

但是Promise不自动拥有函数中所有副作用。一个函数启动三条异步操作，却只返回第一条的Promise，调用方最多等待它公开的那条完成契约，不会扫描源码把其他任务也等上。

```js
function brokenSave(saveRecord, writeAudit) {
  return saveRecord().then(record => {
    writeAudit(record); // 没有返回，链不等待它；拒绝也不由当前链接管
    return record;
  });
}
function completeSave(saveRecord, writeAudit) {
  return saveRecord().then(record => {
    return writeAudit(record).then(() => record);
  });
}
```

若审计必须成功才算保存流程完成，应像第二种那样接入链；若审计是独立后台工作，也要明确失败交给谁处理。缺少return不一定在语法上报错，但会改变整个API的完成含义。

## executor的return与then的return不是一回事

```js
const task = new Promise(resolve => {
  return 3; // 不会让task成功为3
});
// task仍为pending，直到executor中某条实际路径调用resolve/reject
```

构造器不使用executor的普通返回值作为结果；then会使用处理函数的返回值生成下一段结果。这是两个不同接口，不应把“在回调里return就行”当成统一规则。

构造器还会捕获executor同步执行中的异常。定时器稍后执行时已是另一段调用，里面的throw不会穿回先前构造器。包装回调API时，应在实际异步回调内检查错误并reject。

```js
function parseLater(text) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try { resolve(JSON.parse(text)); }
      catch (error) { reject(error); }
    }, 0);
  });
}
```

## 为什么不该给Promise构造器随手加async

```js
async function loadData(read) {
  const value = await read();
  return value;
}
```

如果read本来已经返回Promise，通常直接用async函数或返回它即可。`new Promise(async (resolve, reject) => {...})` 会同时产生构造器管理的Promise和async executor自己的Promise；executor异步拒绝不等于自动调用外层reject，容易留下悬而未决的外层和未处理拒绝。

new Promise适合将特定回调式完成协议适配进Promise，不是每次使用异步都必须再套的一层容器。

## 分支与链的区别决定谁接住错误

```js
const source = Promise.resolve(2);
const left = source.then(value => value + 1);
const right = source.then(value => value * 10);
const values = await Promise.all([left, right]);
console.log(values); // [3,20]
```

两个then各自产生分支，互相不修改结果。给source加catch，不等于处理所有后续分支新抛出的错误；每个派生Promise都有自己的结果和拒绝责任。

```js
await Promise.resolve()
  .then(() => { throw new Error('转换失败'); }, () => '不会接住左边的异常')
  .catch(error => console.log(error.message)); // 转换失败
```

同一个then的第二个参数只处理输入Promise的拒绝，左边成功回调抛出的错误进入then返回的新Promise。因此后置catch能覆盖前面转换，而不是因为“catch关键词更强”。

## catch的位置也代表恢复策略

```js
async function loadPage(loadUser, loadTips) {
  const user = await loadUser();
  const tips = await loadTips().catch(() => []);
  return { user, tips };
}
```

只有tips允许失败时为空，user失败仍应向上传播。把整个函数.catch(() => ({}))会抹掉这项区分，让后续代码以为拿到了完整页面数据。

catch里记录日志后不throw，会将失败转为成功undefined；确实降级时返回符合契约的数据，无法处理时保留错误。日志工具本身也可能失败，错误边界不应依赖另一个未经保护的异步通道。

## finally返回Promise，后续要等清理结束

```js
const lines = [];
const value = await Promise.resolve('结果')
  .finally(() => Promise.resolve().then(() => lines.push('清理完成')))
  .then(value => { lines.push('读取结果'); return value; });
console.log(value, lines); // 结果 ['清理完成','读取结果']
```

finally通常透明地保留原结果，但它返回的Promise如果拒绝，会使后续转为新的失败。收尾逻辑并非绝对不会改变结果，必须决定清理失败是阻断流程还是另行报告。

## fulfilled、rejected与resolved要分层理解

fulfilled/rejected是终态；resolved描述结果决定方式已经固定，可能固定为跟随另一个尚未完成的Promise。执行器调用resolve(thenable)后，thenable自己的行为仍需按协议处理，不可拿“resolve调用次数”直接当“所有回调已经完成次数”。

每个then都返回新Promise，也不意味着必须准确背出所有引擎优化后的内部微任务数量。先画清结果依赖，再到[事件循环](./javascript-advanced-event-loop.md)中推演回调何时进入队列。

## 并发等待不是创建并发，也不是撤销副作用

请求调用通常在传入all前已启动；all协调结果，不能限制在途数量。all一项失败后其他操作可能继续；race超时也不自动取消底层请求。若API有取消能力，应单独传递signal或取消函数，并明确服务端已执行的操作不能靠前端abort回滚。

更完整的聚合策略见[Promise并发聚合与失败策略](./javascript-advanced-promise-composition.md)。选择all、allSettled、any或race，实际上是在定义“什么结果足够让当前业务继续”，不是挑一个看起来高级的函数名。

## API评审时应检查什么

1. 返回Promise代表哪一层完成：请求已发出、响应头可用、内容读取完毕，还是业务提交成功？
2. 所有必须等待的子操作是否return或await？
3. 所有失败路径是否落到明确处理者，是否意外被catch变为成功？
4. 取消、超时和清理是否属于同一生命周期，还是只有表面等待结束？
5. 是否存在永远不resolve/reject的分支或多次并发启动造成的状态覆盖？

这些问题比“用不用Promise”更能决定请求工具、保存流程和加载状态是否可靠。

## 实验：成功、降级与继续失败

::: sandpack#static 观察Promise链的结果

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Promise链</title><style>body{margin:16px;font:16px/1.6 sans-serif}select,button{font:inherit}output{display:block;white-space:pre-wrap;margin-top:12px}</style>
<label>路径 <select id="mode"><option value="ok">成功转换</option><option value="recover">失败后降级</option><option value="throw">失败继续传播</option></select></label>
<button id="run" type="button">执行</button><output id="result"></output>
<script type="module">
const mode = document.querySelector('#mode');
const output = document.querySelector('#result');
async function run() {
  const lines = [];
  const selected = mode.value;
  await Promise.resolve(2).then(value => {
    if (selected !== 'ok') throw new Error('读取失败');
    return value * 3;
  }).catch(error => {
    lines.push('catch：' + error.message);
    if (selected === 'throw') throw error;
    return 0;
  }).finally(() => lines.push('finally：收尾'))
    .then(value => lines.push('成功：' + value), error => lines.push('失败：' + error.message));
  output.textContent = lines.join('\n');
}
document.querySelector('#run').addEventListener('click', run);
run();
</script></html>
```

:::

切换路径时，finally 都会运行，但它不决定业务上是否成功。真正决定下一段走向的，是前面处理函数的 return、throw 与返回的 Promise。
