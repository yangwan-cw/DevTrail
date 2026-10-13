---
title: JavaScript定时器与生命周期
icon: code
---

# JavaScript定时器与生命周期

定时器解决延后或重复调度，不是精密时钟。轮播突然越来越快，常常是重复启动了多个计时任务；页面移除后还在更新，则是任务没有一起结束。

## 延迟表示调度条件，不保证精确执行

setTimeout 请求一次延后回调，setInterval 请求重复回调。主线程忙碌、嵌套限制与后台策略，都可能影响实际执行时间。

```js
console.log('开始');
setTimeout(() => console.log('回调'), 0);
console.log('结束');
```

零延迟也不是立刻插进当前同步过程，通常先打印开始、结束，再执行回调。不要把“过了指定毫秒”当成业务处理肯定已经完成的证明。

## 为什么传函数，而不是调用结果

```js
setTimeout(() => console.log('稍后运行'), 1000);
```

setTimeout(handler, delay) 提供回调；handler() 会立即调用，再把结果交给定时器。不要用字符串形式传代码，它让解析、安全与维护更难控制。

## 句柄是生命周期管理入口

```js
let timerId = null;
function start() {
  if (timerId !== null) return;
  timerId = setInterval(tick, 1000);
}
function stop() {
  if (timerId === null) return;
  clearInterval(timerId);
  timerId = null;
}
```

这里 tick 表达任务内容。null 明确表示未启动，避免用一个模糊的真值判断兼容所有环境。重复 start 不应创建第二个任务，stop 不只清理调度，还要更新自己的状态。

## 重复任务与业务耗时怎样联系

如果每轮工作需要按完成时机决定下一轮，不应只期待 interval 的固定节奏。可以在工作完成后再调度下一次 timeout，但同时要设计停止标记，避免已停止的过程又在结尾重新调度。

较重计算仍会阻塞页面，换成定时器不等于工作自动去了另一个线程。

## 页面隐藏与销毁是两种条件

鼠标进入轮播暂停、离开恢复，是交互策略；组件销毁或页面不再需要任务，则是资源收尾。移除 DOM 节点不会自动完成所有任务清理。

停止计时器也不能撤回已经执行的副作用。计时回调应基于当前有效状态判断是否还能更新，而不是长期持有已经过期的节点。

![定时任务从未启动到运行再到停止，重复启动应保持同一任务而不是累积多个任务](./assets/javascript/timer-lifecycle.png)

## 倒计时与自动轮播不能用同一种时间假设

倒计时要从截止时刻减当前时刻，避免按回调次数累计误差。轮播则可能更关注用户阅读停留时间和当前选中项，手动切换后是否重置计时应明确规定。

这些策略都要建立在“只有一个有效任务”的状态约定上。

### 实验：重复启动不会加速，停止后计数冻结

::: sandpack#static 定时任务只保留一个句柄

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>定时器生命周期实验</title><style>body{margin:16px;font:16px/1.6 sans-serif}button{font:inherit}output{display:block;margin-top:12px}</style>
<button id="start" type="button">启动</button><button id="stop" type="button">停止</button><output id="result"></output>
<script type="module">
let timerId = null, ticks = 0;
function render() {
  document.querySelector('#result').textContent = `状态：${timerId === null ? '停止' : '运行'}；回调次数：${ticks}`;
}
function start() {
  if (timerId !== null) return;
  timerId = setInterval(() => { ticks += 1; render(); }, 200);
  render();
}
function stop() { if (timerId !== null) clearInterval(timerId); timerId = null; render(); }
document.querySelector('#start').addEventListener('click', start);
document.querySelector('#stop').addEventListener('click', stop);
window.addEventListener('pagehide', stop);
render();
</script></html>
```

:::

多次启动仍保持一个 interval；停止后计数不再增加。200ms 用于便于观察，不是这个任务提供了精确200ms计时的保证。

## 实际开发的收尾清单

明确何时启动、何时暂停、何时彻底停止，保存句柄并保证启动幂等。销毁节点时处理相关任务，恢复时不要累积多个任务，再用真实时刻或业务状态计算当前结果。
