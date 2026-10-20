---
title: 防抖节流与调用生命周期
icon: code
---

# 防抖节流与调用生命周期

输入框每次按键都发请求，滚动时每次事件都做计算，频繁触发不代表每次都值得执行。防抖和节流不是单纯“加一个定时器”，而是约定一段连续调用中，哪些调用应被保留。

## 两种策略保留的信息不同

防抖等待一段安静时间：新调用到来就重置等待，适合搜索建议、草稿保存。持续输入时可以一直不执行。节流限制执行频率：持续触发仍定期有结果，适合滚动位置统计等连续反馈。

![防抖将一串输入收敛到安静期之后，节流在连续输入中保留间隔执行机会；两者的尾部策略必须明确](./assets/javascript-advanced/rate-control.png)

搜索更关注最后关键词，所以常选尾部防抖；拖动反馈需要持续更新，所以不能一直等待停止。是否立即执行、停止后是否补最后一次，是独立的 leading/trailing 约定。

## 一个职责明确的尾部防抖

```js
function debounceTrailing(fn, wait) {
  let timer = null;
  function wrapped(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      fn.apply(this, args);
    }, wait);
  }
  wrapped.cancel = () => {
    clearTimeout(timer);
    timer = null;
  };
  return wrapped;
}
```

外层普通函数接住调用方 this，定时器箭头函数沿用这次调用的 this，args 则保留当次参数。若最外层也写成箭头函数，就不能通过对象调用为它提供动态 this。

这里每次调用用新的计时器替换旧计时器，所以最终执行的是最近那次参数。cancel 只取消还没执行的计时器，不会撤销已经发送的请求。卸载组件时要移除监听并 cancel，避免离开页面后才写入旧状态。

## 节流还要选择首部与尾部

```js
function throttleLeading(fn, wait) {
  let last = -Infinity;
  return function(...args) {
    const now = performance.now();
    if (now - last < wait) return;
    last = now;
    return fn.apply(this, args);
  };
}
```

这是仅首部执行的简化节流：第一次立即执行，窗口中其余调用直接丢弃。停止触发后不会补最后值。如果用于保存最终拖动位置，可能丢掉最后一段变化，需要尾部补偿或在结束事件中直接保存。

增加尾部执行并不是随手加 setTimeout：需要保存最新参数和接收者，防止重复计时器，并在立即执行时清理旧尾部计时器。leading=false、trailing=false 等组合也要定义。生产代码应选用经过测试的工具，理解这些策略后再配置，而不是复制一个没有行为约定的通用函数。

## 返回值是容易被忽略的接口问题

延迟执行时，wrapped 当前调用已经返回，不能同步返回稍后 fn 的结果。若希望返回 Promise，就要约定被后续调用替换的等待者如何完成、cancel 后是拒绝还是提供取消标记。不能只在定时器内部 return，就宣称调用方得到了返回值。

## 防抖不能解决响应乱序

关键词 A 的请求已经发出，随后 B 发出并先返回；A 晚回来仍可能覆盖 B。防抖减少请求次数，但不保证结果顺序。需要请求序号或取消机制，提交结果前确认它仍对应当前输入。

```js
let version = 0;
async function search(keyword, request, render) {
  const current = ++version;
  const rows = await request(keyword);
  if (current === version) render(rows);
}
```

实际项目还应处理拒绝，并在输入变更或组件销毁时按业务规则使旧版本失效。节流同样不能保证一次昂贵任务不与下一次异步任务重叠；限制调用频率和限制在途任务是不同问题。

## 连续调用要先定义成一段“时间窗口”

设wait=100ms，A在0ms、B在30ms、C在80ms触发。尾部防抖等待最后一次调用之后100ms，因此约在180ms执行C；首部节流在0ms执行A，后续窗口内调用按策略丢弃或保留为尾调用。

计时器不保证准点，页面忙碌或后台节流会推迟实际执行。这里的时间用来表达策略，不是承诺每个平台都恰好在某一毫秒运行。

| 需求 | 更合适的策略 | 不该误以为什么 |
| --- | --- | --- |
| 输入停下来再搜索 | 尾部防抖 | 已发请求会自动取消 |
| 第一下立刻反馈，停下来还补最新值 | 首尾防抖，明确一次调用是否重复尾发 | 每一下都立即执行 |
| 持续滚动时保持低频统计 | 节流 | 限制调用就等于限制所有异步在途数量 |
| 拖动结束时一定保存最终位置 | 尾调用或结束事件显式flush | 纯首部节流自然保留最后位置 |
| 付款或创建订单防重复 | UI状态和服务端幂等共同控制 | 只加防抖就不会重复产生副作用 |

首尾都开启时，常见约定是单独一次调用只执行首部，不在尾部重复；只有窗口内再次调用，才补最后一次。不同库可能有不同细节，应先确定契约再使用。

## 防抖实现的状态为什么不止一个timer

一个完整但范围明确的尾调用需要记住：最近参数、最近接收者、计时器、最近执行结果。取消后必须清掉尚未执行的参数与接收者，避免继续保留本不需要的对象。

```text
新调用 → 保存最新this和args → 重置安静期计时器
安静期到期 → 清空pending状态 → 用保存的接收者与参数执行
取消 → 清理计时器与pending引用，不执行
flush → 立即处理已有尾调用，不凭空创建新调用
```

先清空pending再调用fn，可以让fn内部再次触发包装函数时，新一轮参数不被旧清理动作覆盖。先安排冷却窗口再执行首部，也能避免重入时把同一窗口误判为完全空闲。

leading是配置，不应在第一次执行后直接永远改成false。真正变化的是“当前窗口是否仍活跃”；安静期结束后下一段调用又应允许首部执行。

## 节流需要区分冷却窗口与待执行工作

首部刚执行完时，可能仍在冷却，但没有任何待尾发参数；窗口里出现B后，才有可补的最新调用。pending()若表示“是否有尾调用”，就不应仅检查timer是否存在。

本文的完整节流采用窗口模型：首部可立即执行；窗口中保留最新调用；尾部执行后再建立一个冷却窗口。连续输入时持续按窗口推进，空闲窗口到期则结束。这是一种明确实现，不宣称与所有库在边界时刻完全一致。

## cancel与flush是两种不同业务命令

cancel丢弃尚未执行的调用并结束当前窗口；下一次调用重新开始。它不撤销已经执行的fn，也不能收回已经发出的网络请求。

flush立即执行已有尾调用，没有尾调用时不重复执行。它是显式命令，可能打破普通节流间隔；本文节流flush后重新开始冷却窗口。用于拖动结束或保存最后输入时，这种例外应在接口说明中写清楚。

cancel不一定意味着“成功保存最后数据”，flush也不一定意味着“所有异步副作用完成”。如果fn返回Promise，flush得到那个返回值后，调用方仍需继续等待与处理拒绝。

## 返回值不能承诺不存在的结果

包装函数通常只能返回最近一次真正执行的结果；还没执行的这次调用，没有同步结果可返回。首次纯尾部调用返回undefined，是这份契约的正常表现。

本文cancel会清理待执行参数与接收者，但仍保留最近结果供同步返回。若结果本身很大，它的生命周期也需要考虑；取消计时器不意味着包装函数持有的所有数据都已释放。

若要每次调用都返回Promise，还必须回答：被替换的前一次调用是一起完成、被拒绝还是返回取消标记？cancel后等待者怎么结束？不能只写 `return fn(...)` 到setTimeout里面，就认为最初的调用方会收到它。

本文的实现不为每一次排队调用单独创建Promise，也不限制fn返回Promise时的异步并发。需要“上一轮请求结束后才允许下一轮”的场景，应使用在途任务协调器，而不是只按时间节流。

## 稳定的包装函数身份是正常工作的前提

```js
// 错误模式：每次input都创建一个拥有独立timer的新包装函数。
input.addEventListener('input', event => {
  debounceTrailing(save, 250)(event.target.value);
});
```

每次创建的timer互相看不到，无法取消上一轮等待。应在注册监听之前创建一次，组件卸载时移除监听并cancel。

```js
const saveLater = debounceTrailing(value => {
  void save(value).catch(showError);
}, 250);
const onInput = event => saveLater(event.target.value);
input.addEventListener('input', onInput);
// 卸载：removeEventListener('input', onInput)，再saveLater.cancel()。
```

延迟执行时同步调用方的try/catch早已结束，捕获不了稍后的fn抛错；Promise拒绝同样需要明确处理者。不要因为包装函数内部用了计时器，就以为异常已经被安全消化。

## 参数应保存值，还是保存事件对象

搜索通常只需要关键词，立即读出input.value比长期保存整个事件对象更清楚。currentTarget只描述当前分发状态，稍后不能假定仍是注册节点；节点本身也可能被移除。

如果确实需要执行时读取最新值，就明确保存稳定拥有者，并在组件存活时读取。捕获当时值与执行时取新值是不同契约，不应由偶然闭包行为决定。

中文输入还要考虑组合输入：是否在composition期间搜索、结束时如何触发，应由产品交互和输入事件策略决定，不是把wait从200改成500就自然正确。

## 滚动、拖动与动画不要混成同一种节流

用于视觉更新时，rAF合并同一渲染机会内的写入可能更合适；用于低频统计时，时间节流更直接。rAF不是固定16ms定时器，后台行为也不同。拖动结束事件可负责最终flush，不应希望首部节流恰好最后执行一次。

自动保存还需决定离开时是丢弃、立即发出还是等待确认。pagehide时调用一次异步flush，不保证浏览器会等待它完成；必须可靠完成的保存流程需要更明确的交互与传输设计。

## 实验一：连续触发后保留几次

::: sandpack#static 防抖与节流对照

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>频率控制</title><style>body{margin:16px;font:16px/1.6 sans-serif}button{font:inherit}output{display:block;white-space:pre-wrap}</style>
<button id="burst" type="button">连续触发5次</button><button id="cancel" type="button">取消待执行防抖</button><output id="result"></output>
<script type="module">
const counts = { raw: 0, debounce: 0, throttle: 0 };
const output = document.querySelector('#result');
const render = () => { output.textContent = '原始：' + counts.raw + '\n防抖：' + counts.debounce + '\n首部节流：' + counts.throttle; };
let timer = null;
let last = -Infinity;
document.querySelector('#burst').addEventListener('click', () => {
  for (let i = 0; i < 5; i++) {
    counts.raw++;
    clearTimeout(timer);
    timer = setTimeout(() => { timer = null; counts.debounce++; render(); }, 200);
    const now = performance.now();
    if (now - last >= 200) { last = now; counts.throttle++; }
  }
  render();
});
document.querySelector('#cancel').addEventListener('click', () => { clearTimeout(timer); timer = null; });
addEventListener('pagehide', () => clearTimeout(timer));
render();
</script></html>
```

:::

## 实验二：配置首尾、取消与立即处理

下面的timing.js是可独立使用的完整教学实现，包含参数检查、this/参数保留、cancel、flush与pending。它不含maxWait、不为每次调用创建Promise，也不对异步fn进行串行化。需要持续输入仍保证最长等待上限时，应评估经过测试且提供相应能力的工具。

::: sandpack#static 首尾调用与资源清理

@file /index.html

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>调用窗口</title><style>body{margin:16px;font:16px/1.6 sans-serif}select,button{font:inherit;max-width:100%;margin:4px}label{display:inline-block;margin:4px}output{display:block;white-space:pre-wrap;overflow-wrap:anywhere}</style>
<select id="mode" aria-label="调用策略"><option value="debounce">防抖</option><option value="throttle">节流</option></select>
<label><input id="leading" type="checkbox">首部</label><label><input id="trailing" type="checkbox" checked>尾部</label>
<div><button id="send-a" type="button">调用A</button><button id="send-b" type="button">调用B</button><button id="flush" type="button">立即处理尾调用</button><button id="cancel" type="button">取消待执行</button></div><output id="result"></output>
<script type="module" src="./main.js"></script></html>
```

@file /timing.js [active]

```js
export function debounce(fn, wait, { leading = false, trailing = true } = {}) {
  if (typeof fn !== 'function') throw new TypeError('fn必须是函数');
  if (!Number.isFinite(wait) || wait < 0) throw new RangeError('wait必须是有限非负数');
  if (typeof leading !== 'boolean' || typeof trailing !== 'boolean') throw new TypeError('首尾选项必须是布尔值');
  let timer = null, args, receiver, result;
  function invoke() {
    const savedArgs = args, savedReceiver = receiver;
    args = receiver = undefined;
    result = fn.apply(savedReceiver, savedArgs);
    return result;
  }
  function finish() {
    timer = null;
    if (trailing && args !== undefined) return invoke();
    args = receiver = undefined;
    return result;
  }
  function wrapped(...nextArgs) {
    const shouldLead = leading && timer === null;
    args = nextArgs; receiver = this;
    if (timer !== null) clearTimeout(timer);
    timer = setTimeout(finish, wait);
    if (shouldLead) invoke();
    return result;
  }
  wrapped.cancel = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null; args = receiver = undefined;
  };
  wrapped.flush = () => {
    if (timer === null) return result;
    clearTimeout(timer);
    return finish();
  };
  wrapped.pending = () => timer !== null && trailing && args !== undefined;
  return wrapped;
}

export function throttle(fn, wait, { leading = true, trailing = true } = {}) {
  if (typeof fn !== 'function') throw new TypeError('fn必须是函数');
  if (!Number.isFinite(wait) || wait < 0) throw new RangeError('wait必须是有限非负数');
  if (typeof leading !== 'boolean' || typeof trailing !== 'boolean') throw new TypeError('首尾选项必须是布尔值');
  let timer = null, args, receiver, result;
  function invoke() {
    const savedArgs = args, savedReceiver = receiver;
    args = receiver = undefined;
    result = fn.apply(savedReceiver, savedArgs);
    return result;
  }
  function finish() {
    timer = null;
    if (trailing && args !== undefined) {
      timer = setTimeout(finish, wait);
      return invoke();
    }
    args = receiver = undefined;
    return result;
  }
  function wrapped(...nextArgs) {
    args = nextArgs; receiver = this;
    if (timer === null) {
      timer = setTimeout(finish, wait);
      if (leading) invoke();
    }
    return result;
  }
  wrapped.cancel = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null; args = receiver = undefined;
  };
  wrapped.flush = () => {
    if (timer === null || !trailing || args === undefined) return result;
    clearTimeout(timer);
    timer = setTimeout(finish, wait);
    return invoke();
  };
  wrapped.pending = () => timer !== null && trailing && args !== undefined;
  return wrapped;
}
```

@file /main.js

```js
import { debounce, throttle } from './timing.js';
const output = document.querySelector('#result');
const owner = { name: '调用者' };
let wrapped, lines = [], count = 0;
function render() { output.textContent = '已执行：' + count + '\n尾调用待执行：' + wrapped.pending() + '\n' + lines.join('\n'); }
function rebuild() {
  wrapped?.cancel(); lines = []; count = 0;
  const factory = document.querySelector('#mode').value === 'debounce' ? debounce : throttle;
  wrapped = factory(function(value) { count++; lines.push(this.name + '：' + value); queueMicrotask(render); return value; }, 160, {
    leading: document.querySelector('#leading').checked,
    trailing: document.querySelector('#trailing').checked,
  });
  render();
}
for (const id of ['mode','leading','trailing']) document.querySelector('#' + id).addEventListener('change', rebuild);
document.querySelector('#send-a').addEventListener('click', () => { wrapped.call(owner, 'A'); render(); });
document.querySelector('#send-b').addEventListener('click', () => { wrapped.call(owner, 'B'); render(); });
document.querySelector('#flush').addEventListener('click', () => { wrapped.flush(); render(); });
document.querySelector('#cancel').addEventListener('click', () => { wrapped.cancel(); render(); });
addEventListener('pagehide', () => wrapped.cancel()); rebuild();
```

:::

首尾都开时先调用A，安静后只执行一次；窗口内紧接着调用B，尾部再执行B。取消后不再处理旧参数；flush只处理确实存在的尾调用。计时器仍有冷却窗口时，pending也可以为false。

## 边界测试要覆盖哪些情况

单次首尾不重复、多次保留最新参数、this正确、取消后可重新开始、flush后不重复尾发、选项同时关闭、wait为0、回调重入、回调抛错，以及异步返回值的处理者，都应纳入测试。只看连续输入时请求少了几次，无法证明工具的生命周期正确。

防抖节流约束的是调用时机，最新请求策略约束结果提交，资源清理约束结束后的副作用。把三层约定组合起来，才能真正避免“看起来少发了请求，页面却仍显示旧结果”。
