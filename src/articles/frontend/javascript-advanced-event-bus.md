---
title: 事件总线与订阅清理
icon: code
---

# 事件总线与订阅清理

上传模块完成后，列表需要刷新，通知模块需要提示。如果上传模块直接依赖所有接收方，它会逐渐承担不属于自己的职责。事件总线提供一个中间通道，让发布方只描述“发生了什么”，订阅方自行决定如何响应。

## 解耦的是直接调用，不是业务关系

```js
// 发布方只描述事实，接收方数量可以变化。
// bus.emit('upload:completed', { fileId: 'f-1' });
```

事件名和负载结构仍是双方契约。名字随意、参数不稳定，代码虽然没有 import 对方，却形成难以追踪的隐式依赖。对于明显的一对一调用，直接传函数往往更清楚；需要得到一个唯一返回值的查询，也不适合模糊的广播。

## 先约定分发语义，再写容器

下面采用同步分发、订阅快照、单个监听器异常向外传播。相同函数可重复订阅，每次 on 产生独立订阅；注销函数只删除它对应的那一条。

```js
class EventBus {
  #events = new Map();
  on(name, listener) {
    if (typeof listener !== 'function') throw new TypeError('listener必须是函数');
    const entry = { listener };
    const entries = this.#events.get(name) ?? new Set();
    entries.add(entry);
    this.#events.set(name, entries);
    return () => {
      entries.delete(entry);
      if (entries.size === 0 && this.#events.get(name) === entries) {
        this.#events.delete(name);
      }
    };
  }
  emit(name, ...args) {
    const snapshot = [...(this.#events.get(name) ?? [])];
    for (const { listener } of snapshot) listener(...args);
  }
}
```

为什么复制快照？监听器执行时可能增删订阅。直接遍历正在变化的容器，可能使“本次新增是否本次执行”依赖容器迭代细节。快照的约定是：本轮开始时有哪些监听器，本轮就按这份列表执行；中途注销不删除已经进入本轮快照的项目。

这种行为不是所有事件库的通用标准，选择库时应查看其实际契约。

## 解除订阅是生命周期的一部分

```js
const bus = new EventBus();
const stop = bus.on('changed', value => console.log(value));
bus.emit('changed', 1);
stop();
stop(); // 重复注销不会重新产生副作用
bus.emit('changed', 2); // 没有该订阅的输出
```

总线长时间存在，监听器闭包捕获的页面状态也可能被保留。组件销毁但忘了注销，既可能内存滞留，也可能重复响应。返回 stop 让调用方不必再记住事件名和函数身份，清理代码更容易写对。

once 的实现应先注销再执行回调，避免回调内再次 emit 造成重复触发；但如果采用快照并允许嵌套 emit，还需防止旧快照再次调用，所以通常需要额外 fired 标记。

## 错误和异步结果不会凭空消失

上述同步实现中，一个监听器抛错会终止后续分发。如果希望互不影响，应逐项捕获并通过明确错误通道报告，不能只吞掉错误。

async 监听器返回 Promise，emit 不会自动等待它；同步 try/catch 也抓不到稍后的拒绝。要支持异步广播，应另外定义 emitAsync 的聚合与失败策略。不要让同一个 emit 有时返回数据、有时返回 Promise，调用方很难判断完成条件。

## 实验：订阅、注销与重复挂载

::: sandpack#static 看清监听器的存活范围

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>事件总线</title><style>body{margin:16px;font:16px/1.6 sans-serif}button{font:inherit}output{display:block;white-space:pre-wrap}</style>
<button id="subscribe" type="button">订阅</button><button id="emit" type="button">发布</button><button id="stop" type="button">注销</button><output id="result"></output>
<script type="module">
const listeners = new Set();
let stop = null, count = 0;
const output = document.querySelector('#result');
function render() { output.textContent = '监听器：' + listeners.size + '\n响应次数：' + count; }
document.querySelector('#subscribe').addEventListener('click', () => {
  if (stop) return;
  const listener = () => count++;
  listeners.add(listener);
  stop = () => listeners.delete(listener);
  render();
});
document.querySelector('#emit').addEventListener('click', () => { for (const listener of [...listeners]) listener(); render(); });
document.querySelector('#stop').addEventListener('click', () => { stop?.(); stop = null; render(); });
render();
</script></html>
```

:::
