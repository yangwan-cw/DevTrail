---
title: Promise并发聚合与失败策略
icon: code
---

# Promise并发聚合与失败策略

首页需要用户、权限和通知三组数据。哪些可以同时启动，哪些失败会让整个页面不可用？这是业务依赖设计，不是将三个请求机械地放进 Promise.all。

## 并发从操作启动时开始

```js
function load(name) { return Promise.resolve(name); }
const user = load('用户');
const permission = load('权限');
const results = await Promise.all([user, permission]);
```

调用 load 才启动操作，all 负责观察已经传入的结果。它不会把普通函数自动执行，也不会创建线程。传入 `[load, load]` 得到的是两个函数值，而不是两次调用结果。

串行适合前后存在数据依赖；相互独立的请求才适合先一起启动。不能为了“并发更快”而提前发送需要上一步身份信息的请求。

## 四个聚合方法，对应四种完成条件

| 方法 | 成功条件 | 失败条件 | 典型需求 |
| --- | --- | --- | --- |
| all | 全部成功，按输入顺序返回值 | 观察到任一拒绝 | 必需数据全部就绪 |
| allSettled | 全部结束，返回每项状态 | 单项拒绝不使聚合拒绝 | 批处理结果逐项展示 |
| race | 首个落定者成功 | 首个落定者失败 | 观察最先结束的结果 |
| any | 任一成功 | 全部拒绝，得到 AggregateError | 多个候选源取首个可用结果 |

all 的结果顺序不等于完成顺序。慢的第一项仍在结果数组第一位，不需要按耗时重新对齐。

```js
const values = await Promise.all([
  new Promise(resolve => setTimeout(() => resolve('慢'), 30)),
  Promise.resolve('快'),
]);
console.log(values); // ['慢', '快']
```

空集合也有区别：all([]) 与 allSettled([]) 成功为空数组；any([]) 拒绝；race([]) 持续 pending。不能将“没有任务”统一理解为马上返回空结果。

## 快速失败不等于取消其他任务

all 拒绝后，其他任务可以继续发送、写入或完成。race 超时失败，也不会自动终止请求。

```js
const timeout = new Promise((_, reject) => {
  setTimeout(() => reject(new Error('等待超时')), 1000);
});
// Promise.race([request, timeout]) 只改变等待结果，不负责中止 request。
```

因此“界面不再等待”和“底层工作已停止”是两个状态。请求取消应交给 XHR 的 abort 或 fetch 的 AbortController 等具体机制；超时定时器也应在操作结束后清理。

## 降级应该发生在可以承受失败的位置

```js
async function loadDashboard(loadUser, loadTips) {
  const [user, tips] = await Promise.all([
    loadUser(),
    loadTips().catch(() => []),
  ]);
  return { user, tips };
}
```

用户是必需数据，通知允许为空，所以只给通知降级。给整个 all.catch 返回一个空对象，会掩盖身份读取失败，也破坏后续代码对结果结构的预期。

allSettled 适合保留失败明细，但“没有抛错”不代表每项都成功。读取时必须按 status 分支，fulfilled 才有 value，rejected 才有 reason。

## 不要把无限批量当作并发优化

把一万条上传任务直接 map 成一万个 Promise，然后 all，已经在聚合前同时启动了大量工作。聚合不是限流器。实际批量场景需要结合服务端容量分批或限制在途数量；一批失败是否继续下一批，也必须单独定义。

## 实验：同一组任务，不同完成策略

::: sandpack#static 比较四种聚合结果

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>并发聚合</title><style>body{margin:16px;font:16px/1.6 sans-serif}select,button{font:inherit}output{display:block;white-space:pre-wrap;overflow-wrap:anywhere}</style>
<label>策略 <select id="mode"><option>all</option><option>allSettled</option><option>race</option><option>any</option></select></label>
<button id="run" type="button">执行</button><output id="result"></output>
<script type="module">
const output = document.querySelector('#result');
const button = document.querySelector('#run');
async function run() {
  button.disabled = true;
  output.textContent = '等待结果';
  const method = document.querySelector('#mode').value;
  const tasks = [new Promise(resolve => setTimeout(() => resolve('A成功'), 120)),
    new Promise((_, reject) => setTimeout(() => reject('B失败'), 40))];
  try { output.textContent = method + '成功：' + JSON.stringify(await Promise[method](tasks)); }
  catch (error) { output.textContent = method + '失败：' + String(error); }
  finally { button.disabled = false; }
}
button.addEventListener('click', run);
run();
</script></html>
```

:::

先失败的 B 让 all/race 拒绝；any 仍等待 A 成功；allSettled 则保留两项记录。方法的选择，本质上是在选择页面何时具备可用结果。
