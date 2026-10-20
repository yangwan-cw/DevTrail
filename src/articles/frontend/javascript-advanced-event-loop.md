---
title: 事件循环与微任务顺序
icon: code
---

# 事件循环与微任务顺序

定时器写在前面，then 写在后面，为什么 then 反而先执行？问题不在代码行的位置，而在回调何时就绪、被放进什么调度机制，以及当前同步工作何时结束。

## 单线程不代表浏览器只能做一件事

页面中的一段 JavaScript 工作通常在相应事件循环的执行线程上运行；网络、计时等能力由宿主协调。计时器到期不是直接打断当前函数，而是安排后续任务。浏览器还可能有其他进程、线程与 Worker，不能把整个浏览器说成只有一条线程。

同一执行线程上的长循环会阻塞后续事件处理。给长循环套 Promise 不会让计算离开这条线程。只有实际改变工作划分或执行环境，才能解决相应阻塞。

## 先完成当前工作，再检查微任务

在常见的脚本执行场景里，先运行当前同步代码，到微任务检查点时执行待处理微任务。处理微任务产生的新微任务，也会继续被取出，直到队列清空。之后事件循环才能继续选择后续任务，并在合适时机进行渲染更新。

不要理解成浏览器永远只有一个宏任务队列和一个微任务队列。规范存在不同任务来源与任务队列；“宏任务”是常见教学用语。渲染也不是每个任务完成后必定发生一次，更不能将所有 UI 渲染简单等同普通定时器任务。

![同步执行、微任务检查点与后续任务的关系；微任务排空后才继续推进，渲染时机由浏览器决定](./assets/javascript-advanced/event-loop.png)

```js
console.log('A');
setTimeout(() => console.log('B'), 0);
Promise.resolve().then(() => {
  console.log('C');
  queueMicrotask(() => console.log('D'));
});
console.log('E');
// A → E → C → D → B
```

setTimeout 的 0 表示不要求额外长延时，不表示回调立即执行。当前同步工作和已排入的微任务仍在它前面，定时器也可能被节流或有最小延迟约束。

## 判断顺序要记录入队时机

```js
Promise.resolve().then(() => console.log('第一段'))
  .then(() => console.log('第二段'));
queueMicrotask(() => console.log('独立微任务'));
// 第一段 → 独立微任务 → 第二段
```

第二段 then 并不是因为“整条链在前面”就先排好队。它要等前一段处理完成、对应 Promise 落定后才具备执行条件。真正有用的推演方式是：同步阶段注册了什么，当前回调又产生了什么，而不是按整段语法块排队。

## await后的代码属于恢复阶段

```js
async function run() {
  console.log('函数开始');
  await Promise.resolve();
  console.log('函数恢复');
}
run();
Promise.resolve().then(() => console.log('then'));
console.log('同步结束');
// 函数开始 → 同步结束 → 函数恢复 → then
```

这里右侧 Promise 已经成功，恢复任务在后面 then 注册前安排。若右侧是尚未完成的操作、复杂 thenable 或其他链，入队时间会变，不要把这一个结果背成所有 await 的固定优先级。

## 微任务不是通用的让出页面方案

不断在微任务里追加微任务，可以持续延后输入和渲染。`await Promise.resolve()` 只是给其他微任务机会，并不保证浏览器画出一帧。实际开发中，批量更新可用微任务统一收口；重计算则应考虑拆分任务或使用合适的 Worker，动画更新还需遵循帧调度规则。

## “Promise总比setTimeout先”为什么不是完整结论

```js
setTimeout(() => console.log('定时器A'), 0);
const task = new Promise(resolve => {
  setTimeout(() => resolve('请求完成'), 30);
});
task.then(() => console.log('Promise回调'));
```

这个普通示例中，定时器A有机会先执行，因为Promise还没完成，对应then回调尚未就绪。微任务优先处理的前提，是它已经排入微任务队列并到达检查点；不是引擎看见Promise这个词，就将未来所有结果提前执行。

更准确的表达是：在相应微任务检查点，已经就绪的微任务会被处理；随后才继续推进其他事件循环工作。异步操作何时完成，决定它的反应何时具备排入条件。

## 一道完整题，按时刻记录而不是直接猜

```js
const lines = [];
const log = value => lines.push(value);
log('S1');
setTimeout(() => {
  log('T1');
  queueMicrotask(() => log('M3'));
}, 0);
Promise.resolve().then(() => {
  log('M1');
  queueMicrotask(() => log('M2'));
}).then(() => log('M4'));
log('S2');
// 此普通场景的日志顺序：S1、S2、M1、M2、M4、T1、M3
```

| 阶段 | 当前执行 | 由此产生的后续工作 |
| --- | --- | --- |
| 同步段 | S1、注册定时器、注册已成功Promise回调、S2 | 定时器等待后续任务；M1已安排 |
| 第一段微任务 | M1 | 先安排M2，处理函数返回后对应链结果就绪，再安排M4 |
| 继续微任务 | M2，再M4 | 队列清空后才继续推进 |
| 后续定时器任务 | T1 | 注册M3 |
| 后续检查点 | M3 | 微任务处理结束 |

M4不是因为语法上接在M1后面就紧贴执行。M1内部先安排的M2已在前面。每执行一段都更新队列，才不会把嵌套和链式调用混为一谈。

## Promise构造器、处理器和await各在哪执行

```js
async function run() {
  console.log('A');
  await new Promise(resolve => {
    console.log('B');
    resolve();
  });
  console.log('D');
}
run();
console.log('C');
// A、B、C、D
```

先执行run到await，计算await右侧时同步执行executor，所以B在C前面；后续D是恢复阶段，等当前同步执行结束后再继续。不要把await所在整行都划成异步，也不要把构造器与then处理函数归为同一个时刻。

thenable可能在决议过程中带来额外行为，等待未完成Promise又会推迟恢复。推理时应优先选择规范结果和可观察顺序，不把某一个复杂表达式的内部调度步数背成永久公式。

## DOM改了，为什么用户还没看到loading

```js
async function showLoadingThenWork(element) {
  element.textContent = '处理中';
  await Promise.resolve();
  // 若这里执行长时间同步计算，仍可能迟迟看不到新的画面。
}
```

修改DOM改变了页面状态，不代表浏览器已经把新状态绘到屏幕。await一个已成功Promise只让出到微任务恢复，不保证跨过渲染机会。持续追加微任务甚至可能让渲染和输入响应一直等不到推进。

因此“我已经await了，为什么动画没动”可能不是请求没等待，而是把逻辑调度和显示提交混在一起。requestAnimationFrame也不是“画完之后”的通用回调，它用于协调相应渲染更新前的工作，长计算放进去仍然会阻塞。

## 拆分计算要明确让给谁

```js
function yieldTask() {
  return new Promise(resolve => setTimeout(resolve, 0));
}
async function processChunks(items, process) {
  for (let start = 0; start < items.length; start += 100) {
    for (const item of items.slice(start, start + 100)) process(item);
    if (start + 100 < items.length) await yieldTask();
  }
}
```

这个教学实现把批次放在不同任务之间，给事件循环其他工作推进机会，但不是每批固定耗时，也不保证每次让出都恰好绘制一帧。真实任务应按耗时与交互需求调整，单项过重仍会卡顿；可移出的纯计算可考虑合适的Worker。

将yieldTask改成 `Promise.resolve()` 会改变让出边界，可能变成持续微任务链，不能简单认为两者等价。

## 批量合并更新为什么常用微任务

```js
function createBatcher(flush) {
  let queued = false;
  return () => {
    if (queued) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      flush();
    });
  };
}
const requestFlush = createBatcher(() => console.log('统一提交'));
requestFlush(); requestFlush(); requestFlush(); // 这个同步阶段合并为一次
```

同一同步阶段的多次请求被收口，不需要为每次修改立即重复处理。flush若不断触发新的批次，仍可能形成长微任务链，因此批量调度必须有结束条件与错误处理。框架的更新机制可能利用类似思路，但不能从这个简化工具反推出某个框架全部调度细节。

## 浏览器与Node的题目不要混着套

Node还有自身事件循环阶段与特定调度API，浏览器则有文档、渲染与不同任务来源。把process.nextTick等规则加入浏览器题，或把浏览器渲染结论原样搬到Node，都容易制造伪解释。

此外，真实用户输入、脚本触发事件、网络完成和页面加载的嵌套调用环境可能不同。简单“一个任务后排空微任务”的模型适合入门推演，但微任务检查点还有更细的宿主规则，不能据此断言任何两个事件回调之间都不会出现微任务。

## 实际排查时先画时间线

先标当前同步入口，再标每个异步源何时完成；只有就绪时才安排后续反应。将“注册回调、回调就绪、回调执行、DOM变化、画面呈现”分别记录。很多看似优先级异常的问题，其实是这五个时刻被画成了一个。

## 实验：对比链式入队

::: sandpack#static 观察执行日志

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>事件循环</title><style>body{margin:16px;font:16px/1.6 sans-serif}button{font:inherit}output{display:block;white-space:pre-wrap}</style>
<button id="run" type="button">重新执行</button><output id="result"></output>
<script type="module">
const output = document.querySelector('#result');
const button = document.querySelector('#run');
function run() {
  button.disabled = true;
  const lines = [];
  const log = value => { lines.push(value); output.textContent = lines.join('\n'); };
  log('同步开始');
  setTimeout(() => { log('定时器'); button.disabled = false; }, 0);
  Promise.resolve().then(() => log('then第一段')).then(() => log('then第二段'));
  queueMicrotask(() => log('独立微任务'));
  log('同步结束');
}
button.addEventListener('click', run);
run();
</script></html>
```

:::
