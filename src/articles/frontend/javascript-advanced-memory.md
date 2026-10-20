---
title: 内存与垃圾回收：从可达性到组件清理
icon: code
---

# 内存与垃圾回收：从可达性到组件清理

“函数返回，局部变量就销毁”只是一种过度简化。只要仍有函数需要访问相关状态，这些状态就可能继续存活。理解闭包的价值和风险，关键在于谁仍然持有访问路径，而不是看到嵌套函数就判定内存泄漏。

## 闭包延长的是状态的可访问时间

```js
function createCounter() {
  let count = 0;
  return {
    increase() { return ++count; },
    read() { return count; },
  };
}
const counter = createCounter();
counter.increase();
console.log(counter.read()); // 1
```

两个方法共享同一次 createCounter 调用产生的 count；再次调用 createCounter，会得到另一组独立状态。闭包不是值的快照，它保留对绑定的访问能力，因此 increase 修改后 read 看见新值。

函数调用返回，只说明这次执行离开调用栈，并不意味着所有相关词法状态立即不可达。反过来，引擎也不一定为闭包保留源码中所有局部变量，实际优化与可观察行为有关，不能把教学图当成逐字节的内存布局。

## 垃圾回收关注能不能到达

引用计数容易被循环关系困住；基于可达性的回收可以识别没有外部路径的环。两个对象互相引用，不代表一定泄漏；一个对象没有循环，但被全局 Map 永久保存，也可能不再需要却一直存活。

```js
const a = {}, b = {};
a.peer = b;
b.peer = a;
// 如果外部不再持有它们，可达性回收可以处理这个整体。
```

回收器何时运行、如何分代与整理，是引擎实现问题。把变量设为 null 只是移除一条引用，不是发出“现在释放全部内存”的命令。如果另一个缓存或监听器仍持有对象，数据仍可达。

## 真正常见的是资源生命周期不匹配

```js
function mount(onTick) {
  let ticks = 0;
  const timer = setInterval(() => onTick(++ticks), 1000);
  return () => clearInterval(timer);
}
const dispose = mount(console.log);
dispose();
```

页面内容已经卸载，定时器却仍由宿主保存；它的回调又访问旧组件数据，于是状态继续被保留。监听器、事件总线、观察器和缓存也可能形成类似路径。资源由谁创建、由谁结束，应该在接口设计时一起给出。

## 一个能统一清理的组件式接口

```js
function watchSize(element, notify) {
  const report = () => notify(element.clientWidth);
  window.addEventListener('resize', report);
  report();
  let disposed = false;
  return () => {
    if (disposed) return;
    disposed = true;
    window.removeEventListener('resize', report);
  };
}
```

相同的 report 引用用于注册和移除，dispose 幂等。仅 element.remove() 不会自动取消 window 上注册的监听器。清理函数本身若一直被全局保存，也可能继续捕获 element，所以资源管理不能只靠某一个 null 赋值动作。

## 弱引用不是正确性的定时器

WeakMap 适合为对象关联附加数据，避免单靠映射键延长其存活；WeakRef/FinalizationRegistry 的回收时机不可预测。不能用终结回调承担提交日志、释放必须及时结束的业务资源等正确性责任。

排查时应重复挂载和卸载，查看存活对象与引用路径，而不是只看任务管理器总内存是否立即下降。堆空间可能被引擎保留以供复用，内存曲线没立刻下降并不直接证明泄漏。

## 自动回收为什么仍需要开发者管理

自动垃圾回收减少了显式申请与释放内存的负担，但它并不知道“这个页面已经不需要这份数据”。它只能根据引擎与宿主能观察到的可达关系，决定哪些对象可以回收。

因此开发者管理的是**引用与资源的生命周期**，回收器管理的是失去必要访问路径后的内存回收。把不再需要的对象长期留在Map中，对回收器而言它仍是可访问的数据，不会因为变量名叫oldData就自动删除。

常见生命周期是分配、使用、结束使用、失去可达路径、之后某次回收。后两步不是同一个时刻，也没有一条普通JavaScript语句能保证立刻归还所有物理内存。

## 沿保留路径定位，比猜对象大小更有效

```js
const cache = new Map();
function keepPage(id) {
  const page = { rows: new Array(1000).fill('历史数据') };
  cache.set(id, page);
  return page;
}
let first = keepPage('page-1');
first = null;
console.log(cache.size); // 1，缓存仍然保存那份页面数据
```

真正需要画的是“长寿命持有者 → Map条目 → 页面对象 → rows”，不是只盯first这个名字。同一对象可能同时被缓存、事件监听器和未完成任务持有，删除其中一条引用路径，不代表其他路径一起消失。

![全局持有者可以通过缓存或回调继续保留组件状态；只删除DOM或清空某个局部名字不一定切断所有路径](./assets/javascript-advanced/retaining-paths.png)

## 循环引用不是现代垃圾回收的唯一难点

```js
function createPair() {
  const first = {}, second = {};
  first.other = second;
  second.other = first;
  return first;
}
let pair = createPair();
pair = null;
```

如果没有其他外部可达路径，这个相互引用的整体可以成为回收对象。引用计数作为简单算法会被环困住，但不能据此断言现代JavaScript中所有环都必须手动拆开。

相反，一个没有任何环的无限增长数组也可能持续占用内存。泄漏排查关注业务结束后仍然存活的对象，而不是仅搜索self、parent等循环字段。

## 分代、标记与整理，为什么不该背成固定流程

很多对象创建后很快不再需要，部分对象长期存活。引擎可利用这种分布进行分代回收，并使用标记、清扫、复制或整理等不同策略；增量和并发手段则用于减少某些停顿成本。具体实现会演进，语言并不承诺一个固定算法和回收间隔。

标记回答哪些对象仍可达，清扫/整理等步骤处理可回收区域和空间布局。记住这些目标，比背“每次必定先执行某个名称的算法”更稳妥。

工程上应避免不必要的长期保留和高频大量临时对象，但不要为了“对象一定慢”到处复用可变单例，反而制造状态串扰。先用性能证据区分频繁分配、正常缓存与真实泄漏。

## 组件卸载不等于浏览器页面销毁

单页应用切换路由，常常只是组件退出，window、全局服务、模块单例与事件总线仍然存在。它们上面注册的监听器和订阅不会因为一个组件DOM被remove就自动解除。

真正关闭标签页，相关文档环境通常会被整体处理；但页面缓存、其他窗口持有者和独立服务的生命周期，又不能用同一句话一概而论。用户说“页面关了”时，首先确认指路由切换、组件卸载，还是浏览上下文真的结束。

```js
function mountPanel(element) {
  const state = { rows: [] };
  const onResize = () => {
    element.textContent = '条数：' + state.rows.length;
  };
  window.addEventListener('resize', onResize);
  return () => window.removeEventListener('resize', onResize);
}
```

window比组件活得久，监听器捕获element和state，这条路径要在组件结束时主动切断。仅把某个变量设为null也不是万能解法：如果回调捕获的是别的别名或对象成员，清空当前名字可能根本没切断真正的路径。

## 一次挂载，需要有对称的结束过程

```js
function mountPanel(element, bus) {
  let disposed = false;
  const report = () => {
    if (!disposed) element.textContent = '窗口宽度：' + innerWidth;
  };
  window.addEventListener('resize', report);
  const timer = setInterval(report, 1000);
  const stopSubscription = bus.on('refresh', report);
  return () => {
    if (disposed) return;
    disposed = true;
    window.removeEventListener('resize', report);
    clearInterval(timer);
    stopSubscription();
  };
}
```

清理至少包含三类动作：移除长期持有的回调、停止继续产生工作的资源、阻止在途的旧结果提交。disposed处理逻辑资格，但不能替代clearInterval和注销订阅。

如果挂载中途可能失败，已经建立的资源也要回滚；如果某个清理函数可能抛错，还要确保后续资源继续处理并报告错误。真实组件框架通常提供生命周期入口，应该将清理接进去，而不是只定义一个从未调用的destroy方法。

## 请求结束前，旧状态可能仍被保留

```js
function loadPanel(url, render) {
  const controller = new AbortController();
  let disposed = false;
  const promise = (async () => {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();
    if (!disposed) render(data);
  })();
  return {
    promise,
    dispose() { disposed = true; controller.abort(); },
  };
}
```

调用方必须处理promise拒绝，并区分主动取消与需要展示的错误。取消可以结束部分底层工作，disposed保证结果不再提交；但网络、Promise和捕获环境何时彻底释放，仍取决于实际完成与剩余引用。

不要通过“未完成Promise永远泄漏”解释所有现象。没有外部可达关系的对象仍可以整体不可达；问题通常是网络宿主、回调注册或应用缓存继续持有任务与数据。

## 缓存没有边界，也会变成长期保留

Map会强持有键和值。WeakMap适合对象关联元数据，却不能让字符串搜索关键词缓存自动过期。一个返回值巨大、键永远新增的memo函数，即使每次命中很快，也可能不断增长。

缓存需要明确容量、过期、失效条件和退出页面时的清理归属。为了释放内存把整个共享缓存clear掉，又可能破坏别的页面；更合理的是按业务拥有者或命名空间管理。

## 在DevTools中怎样获得可信证据

1. 固定一个可重复操作，例如进入同一路由再退出，不混入持续业务增长。
2. 做几次预热，让一次性加载和编译成本先稳定。
3. 获取堆快照或分配分析，在相近状态下对比多轮挂载/卸载。
4. 查看持续增加的实例、Detached DOM及保留路径，寻找长寿命持有者。
5. 修复后再次执行同一套操作，验证增长是否收敛，而不是只看一次总内存下降。

手动触发回收可以辅助诊断，不是生产代码的正常生命周期策略。控制台保存的对象、最近求值结果和调试器暂停环境也可能延长保留，排查时不要把诊断工具造成的引用混进业务结论。

浏览器进程内存、JavaScript已使用堆和引擎预留空间不是同一个指标。图形资源、DOM和原生内存也参与页面占用。单看系统任务管理器上涨，不能直接定位成某个闭包泄漏。

## 实验：重复启动与显式停止

::: sandpack#static 管理一个活动计时器

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>资源释放</title><style>body{margin:16px;font:16px/1.6 sans-serif}button{font:inherit}output{display:block;white-space:pre-wrap}</style>
<button id="mount" type="button">挂载</button><button id="unmount" type="button">卸载</button><output id="result"></output>
<script type="module">
let dispose = null, count = 0;
const output = document.querySelector('#result');
function render() { output.textContent = '活动资源：' + (dispose ? 1 : 0) + '\n累计更新：' + count; }
document.querySelector('#mount').addEventListener('click', () => {
  if (dispose) return;
  const timer = setInterval(() => { count++; render(); }, 100);
  dispose = () => clearInterval(timer); render();
});
function unmount() { dispose?.(); dispose = null; render(); }
document.querySelector('#unmount').addEventListener('click', unmount);
addEventListener('pagehide', unmount); render();
</script></html>
```

:::

这里观察的是活动资源，不是假装测量垃圾回收。停止更新能证明计时器被取消，不能单靠这个实验断言整个对象图已立即回收。
