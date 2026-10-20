---
title: DOM操作与渲染时机：状态、布局和画面不是同一步
icon: code
---

# DOM操作与渲染时机：状态、布局和画面不是同一步

先把按钮文字改成“处理中”，紧接着运行一段计算，为什么用户迟迟看不到新文字？给它加上await Promise.resolve，为什么还是不动？因为**DOM状态变化、样式与布局更新、画面合成显示，是不同环节。**

另一方面，改完宽度立刻读offsetWidth，为什么能得到新尺寸？浏览器为了回答最新几何值，可能提前同步处理必要的样式和布局。这不代表它也已经将画面交到屏幕上。

## 一、先分清三种完成

| 完成层次 | 你能观察什么 | 不能由此保证什么 |
| --- | --- | --- |
| DOM/属性状态已修改 | textContent、class、style等读取已反映修改 | 新画面已经呈现 |
| 必要几何已计算 | 相应布局API能返回当前几何结果 | 浏览器已经完成绘制与显示提交 |
| 画面已呈现 | 用户实际看到更新 | 下一次读取永远不再需要布局 |

```js
status.textContent = '处理中';
console.log(status.textContent); // 能立即读到新文本
```

普通DOM修改不是等到下一帧才“真正写进去”。同步读取文本可以看到变化，但显示系统没有义务在当前JavaScript执行到一半时插入完整绘制。

## 二、浏览器为什么不每改一次就画一次

一次交互可能修改十个元素、多个class和文本。如果每次都立刻完整更新画面，会做大量马上被后续修改覆盖的工作。浏览器可以将相关更新合并，在合适的渲染机会处理。

概念上可区分样式计算、布局、绘制和合成等工作，但不是每次修改都经过完全相同的路径。某些变化只影响部分阶段，浏览器也可能缓存、跳过或合并工作，不能把流程图理解为每条DOM语句都完整跑一遍。

![DOM写入立即改变状态；几何读取可能提前计算必要布局；绘制与显示仍是后续独立环节](./assets/javascript-advanced/dom-render-stages.png)

## 三、读取布局为什么会让计算提前发生

```js
box.style.width = '240px';
const width = box.offsetWidth;
console.log(width);
```

写width可能使已有布局结果过期，offsetWidth需要有意义的当前尺寸，浏览器就可能先完成相关样式和布局，再返回结果。这个同步成本发生在读取调用的执行路径中，所以经常看起来像“读一个属性突然很慢”。

不是每次读取都必定强制完整页面重排。如果没有相关脏状态，结果可能直接复用；影响范围也由依赖关系、布局和浏览器实现决定。应结合性能记录确认，而不是统计代码里出现多少次offsetWidth就宣布发生了同样次数的全页布局。

常见几何入口包括offset/client系列、getBoundingClientRect及部分滚动尺寸。getComputedStyle也不能简单分成“永远只算样式、不可能涉及布局”，具体读取的属性与当前环境会影响所需工作。

## 四、几何数值到底代表哪种尺寸

```css
.box {
  box-sizing: border-box;
  width: 200px;
  padding: 10px;
  border: 2px solid;
  transform: scale(1.5);
}
```

这个简化例子中，布局边框盒仍按200px的约定计算，视觉矩形可能因scale扩大到约300px。offsetWidth与getBoundingClientRect().width回答的是不同问题，不能把差值直接判断成浏览器错误。

| API | 主要用途 | 注意事项 |
| --- | --- | --- |
| offsetWidth/offsetHeight | 布局边框盒尺寸等 | 常见结果为整数，不直接反映transform后的视觉尺寸 |
| clientWidth/clientHeight | 内部可用尺寸等 | 通常不含边框，滚动条等会影响 |
| getBoundingClientRect | 相对视口的视觉矩形 | 可以有小数，包含变换影响 |
| scrollWidth/scrollHeight | 内容滚动范围 | 不等于当前可视区域大小 |
| scrollTop/scrollLeft | 对应滚动容器的偏移 | 不应一律当作页面滚动量 |

复杂内联、多片段和特殊元素还存在更细规则。实现弹层时先统一坐标系：视口矩形适合与clientX/clientY配合，文档位置和内部滚动容器不能机械地全部加一次window.scrollY。

## 五、布局抖动来自交错依赖

```js
function interleaved(items) {
  const widths = [];
  for (const item of items) {
    item.style.width = '120px';
    widths.push(item.offsetWidth);
  }
  return widths;
}
```

每写一项又立即读取，这次读取可能消耗刚产生的脏布局；下一次写又让相关结果过期。如果重复发生，就形成常说的layout thrashing。

```js
function batched(items) {
  for (const item of items) item.style.width = '120px';
  return Array.from(items, item => item.offsetWidth);
}
```

这里需要读的是修改后的结果，因此先批量写，再集中读取。若需要的是旧几何来计算新位置，则应先批量读旧值，再批量写新值。**读写分离要服从数据依赖，不是所有场景都固定“先读”或固定“先写”。**

两种写法可能读取相同次数，但造成必要同步计算的机会不同。文档大小、缓存状态和浏览器优化都会影响耗时，不能在一台机器的一次小测试中得出永远快几倍。

## 六、微任务不会自动提供一帧画面

```js
async function update(status) {
  status.textContent = '处理中';
  await Promise.resolve();
  // 在这里继续长时间同步计算，仍可能阻塞新画面出现。
}
```

await恢复通常进入相关微任务调度。微任务检查点可以持续处理新加入的微任务，浏览器不会仅因代码出现await就必须立刻绘制。把大循环拆成大量Promise.resolve微任务，仍可能让输入和渲染迟迟得不到推进。

需要将耗时工作拆成任务批次，或者把可独立计算移到合适的Worker。让出任务只提供推进机会，也不保证固定每一批之间都有一次实际显示。

## 七、requestAnimationFrame不是“绘制完毕通知”

```js
requestAnimationFrame(() => {
  box.style.transform = 'translateX(20px)';
});
```

rAF用于与浏览器渲染更新协调工作，常用来统一一帧内的视觉写入。它不表示新像素已经显示，回调里执行长任务照样可以拖慢这一轮。

把几何读取放进rAF也不自动免除同步布局：若回调先写再读，相关依赖仍可能被迫计算。双rAF在一些场景可将工作分隔到不同渲染更新机会，但不是所有可见性、刷新率和浏览器环境下的“已经呈现”证明。

后台标签页中rAF和计时器可能被节流或暂停，不应让必须及时完成的业务提交依赖某帧动画回调。动画进度也不应按“回调次数乘固定16ms”计算，应使用时间依据。

## 八、三个观察工具，各自观察什么

MutationObserver观察DOM相关变更记录，并在相应微任务机制中交付，不等于“屏幕已更新”。ResizeObserver观察相关盒尺寸变化，适合布局响应，但回调里继续影响自身尺寸可能制造循环；IntersectionObserver观察交叉状态变化，适合可见性相关工作，不是精确逐帧几何引擎。

```js
function watchSize(element, consume) {
  const observer = new ResizeObserver(entries => {
    for (const entry of entries) consume(entry.contentRect.width);
  });
  observer.observe(element);
  return () => observer.disconnect();
}
```

这段是尺寸观察接口片段，consume不应无边界地修改被观察元素宽度。组件结束时要disconnect；观察器解决通知机制，不自动负责业务生命周期。

## 九、框架更新完成也不等于画面已经显示

框架可能先批量组织数据更新，再提交DOM；框架提供的“下一次更新完成”API通常约束它自己的调度和DOM提交时机。它不能自动代表浏览器绘制和系统显示都结束。

因此等待框架更新后读取几何，可能是正确的DOM依赖顺序；但接着做长计算，仍可能挡住显示。要分别判断“框架何时提交DOM”“浏览器何时得到计算与渲染机会”。

## 十、节点身份与渲染成本也有关

每次重新设置innerHTML可能替换节点身份，使焦点、选择区、监听器或组件局部状态发生变化。为了“刷新数据”重建整个列表，可能同时制造功能问题和不必要工作。

使用稳定数据ID决定更新范围；纯文字写textContent，避免将外部内容当HTML注入。DocumentFragment可以清楚表达批量组装，但不保证所有情况下都有显著性能提升，批量操作后立即交错测量仍会带来成本。

测量列表、弹层或拖动交互时，还要避免将日志、开发工具和大量截图成本当成业务布局成本。先在Performance记录中找长任务、样式和布局，再定位读写依赖。

## 实验一：同一次更新，观察三个阶段

::: sandpack#static DOM读取与渲染机会

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>DOM与布局时机</title><style>*{box-sizing:border-box}body{margin:16px;font:16px/1.6 sans-serif}button{font:inherit}#box{width:160px;max-width:100%;height:60px;border:2px solid #28774f;background:#e1f0e7;margin-block:12px}output{display:block;white-space:pre-wrap;overflow-wrap:anywhere}</style>
<button id="run" type="button">修改并观察</button><div id="box">初始文本</div><output id="result">等待更新</output>
<script type="module">
const box = document.querySelector('#box'), button = document.querySelector('#run');
let lines = [], expanded = false;
function log(text) { lines.push(text); document.querySelector('#result').textContent = lines.join('\n'); }
const observer = new MutationObserver(() => log('MutationObserver：收到变更记录'));
observer.observe(box, { attributes: true, childList: true, subtree: true });
button.addEventListener('click', () => {
  button.disabled = true; lines = []; expanded = !expanded;
  box.style.width = expanded ? '260px' : '160px'; box.textContent = '新文本';
  log('同步DOM读取：' + box.textContent);
  log('同步几何读取：' + box.offsetWidth + 'px');
  queueMicrotask(() => log('queueMicrotask：当前更新后的微任务'));
  requestAnimationFrame(() => { log('rAF：渲染更新机会中的回调，不是已呈现证明'); button.disabled = false; });
});
addEventListener('pagehide', () => observer.disconnect());
</script></html>
```

:::

文字可以同步读到，offsetWidth也能返回新宽度，但这两条日志都不能证明屏幕此刻已经展示新像素。观察者和rAF回答另外的调度问题。

## 实验二：同样多次读取，不同读写组织

::: sandpack#static 交错与批量的布局依赖

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>读写分组</title><style>body{margin:16px;font:16px/1.6 sans-serif}button{font:inherit;margin:4px}#items{display:flex;flex-wrap:wrap;gap:3px;margin-block:12px}.item{height:12px;background:#37815e}output{display:block;white-space:pre-wrap}</style>
<button id="interleaved" type="button">交错读写</button><button id="batched" type="button">批量写后读</button><div id="items"></div><output id="result">等待运行</output>
<script type="module">
const items = Array.from({ length: 80 }, () => { const element = document.createElement('div'); element.className = 'item'; element.style.width = '20px'; document.querySelector('#items').append(element); return element; });
let turn = 0;
function run(mode) {
  turn++;
  const values = items.map((_, index) => 20 + (index % 5) * 2 + (turn % 2));
  const widths = [];
  if (mode === 'interleaved') items.forEach((item, index) => { item.style.width = values[index] + 'px'; widths.push(item.offsetWidth); });
  else { items.forEach((item, index) => { item.style.width = values[index] + 'px'; }); items.forEach(item => widths.push(item.offsetWidth)); }
  document.querySelector('#result').textContent = '模式：' + mode + '\n几何读取：' + widths.length + '次\n宽度合计：' + widths.reduce((sum, value) => sum + value, 0) + 'px';
}
document.querySelector('#interleaved').addEventListener('click', () => run('interleaved'));
document.querySelector('#batched').addEventListener('click', () => run('batched'));
</script></html>
```

:::

这个实验不凭一次耗时宣布固定性能倍数。应结合浏览器Performance记录观察两种组织方式的样式与布局工作，再理解“读取次数一样，依赖刷新机会不同”。

## 排查顺序

先确认DOM是否已按预期修改，再确认读取的几何语义是否正确；随后检查交错读写和长任务，最后看渲染机会与显示。不要为了让页面看起来动一下，盲目叠加Promise、setTimeout和rAF；每次等待都应有明确的阶段理由。
