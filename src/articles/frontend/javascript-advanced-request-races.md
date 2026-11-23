---
title: 请求竞态与取消：结果提交资格比返回顺序更重要
icon: code
---

# 请求竞态与取消：结果提交资格比返回顺序更重要

用户先搜A，再搜B。B请求先返回，页面显示B；A稍后返回，又把页面改回A。两个请求都成功，代码也都有await，但结果仍然错了。**await约束单次调用内部的顺序，不会自动约束两次调用之间谁有资格更新当前页面。**

解决竞态要同时考虑启动顺序、完成顺序、输入意图、结果提交和资源结束。取消能减少过期工作，但不能单独代替提交资格检查。

## 一、先画出两条时间线

<figure class="devtrail-structure-diagram" aria-label="结构示意"><pre v-pre>输入A → 启动请求A ─────────────────→ A完成&#10;       输入B → 启动请求B → B完成</pre></figure>

网络快慢、缓存命中、服务端负载和响应体处理，都可能改变完成顺序。后发先至是正常现象，不是Promise没有按顺序执行。

```js
async function search(keyword) {
  const rows = await request(keyword);
  render(rows);
}
search('A');
search('B');
```

两次search各自等待自己的请求；A不会因为B后来启动就自动停止。需要应用定义“最新意图优先”，才能判断晚到A应被忽略。

![启动先后不等于完成先后；最新请求之外的成功、失败和finally都不能随意更新当前视图](./assets/javascript-advanced/request-race.png)

## 二、给每次意图发一张提交凭证

```js
function createLatestLoader(request, render) {
  let version = 0;
  return async keyword => {
    const current = ++version;
    const rows = await request(keyword);
    if (current === version) render(rows);
  };
}
```

A持有1，B持有2。B启动后version变成2，A即使成功，提交前也发现凭证过期。这里没有让A消失，只拒绝它继续影响当前视图。

这个最小例子只演示成功结果保护，调用方仍需处理拒绝。实际页面还有错误提示、loading和卸载，不能只保护render一行就宣布竞态已解决。

## 三、旧错误与旧finally同样会污染界面

```js
let version = 0;
async function load(keyword) {
  const current = ++version;
  setLoading(true);
  try {
    const rows = await request(keyword);
    if (current === version) render(rows);
  } catch (error) {
    if (current === version) showError(error);
  } finally {
    if (current === version) setLoading(false);
  }
}
```

如果A在B尚未结束时先进入finally，不带检查的setLoading(false)会提前隐藏B的加载状态。如果A失败时B已经成功，不带检查的showError会在正确结果上方显示旧错误。

**请求拥有者应同时控制成功、失败和收尾三条路径。** 不是只有数据赋值需要判断版本。

## 四、AbortController取消的是支持它的操作

```js
const controller = new AbortController();
const pending = fetch('/api/search?q=A', { signal: controller.signal });
controller.abort();
// pending仍是Promise，调用方必须处理它的拒绝。
```

signal不是神奇的线程终止指令。相关API需要观察它并按约定结束；自写异步函数如果完全不处理signal，就不会因为传了一个参数自动取消。

同一signal可让相关操作一起收到取消意图，但取消后不能复用它开启新一轮。每个新请求通常创建新的controller，旧controller只属于旧请求。

fetch已经拿到Response但还在读取响应体时，取消仍可能影响读取；相反，数据已经读完并进入应用转换，取消不保证替你撤销所有后续工作。最终提交仍需检查版本与生命周期。

## 五、完整的最新请求协调器

下面把取消、版本、错误和loading放在同一个拥有者里。request由调用方注入，必须返回所需业务数据，而不是只返回“已发送”的标记。

```js
function createLatestSearch({ request, onRows, onError, onLoading }) {
  let version = 0;
  let active = null;
  let disposed = false;

  function invalidate() {
    version += 1;
    active?.abort();
    active = null;
    return version;
  }

  return {
    async run(keyword) {
      if (disposed) return;
      const current = invalidate();
      const query = String(keyword).trim();
      if (!query) {
        onRows([]);
        onLoading(false);
        return;
      }
      const controller = new AbortController();
      active = controller;
      onLoading(true);
      const ownsView = () => !disposed && current === version;
      try {
        const rows = await request(query, { signal: controller.signal });
        if (ownsView() && !controller.signal.aborted) onRows(rows);
      } catch (error) {
        if (ownsView() && !controller.signal.aborted) onError(error);
      } finally {
        if (ownsView()) {
          active = null;
          onLoading(false);
        }
      }
    },
    cancel() {
      invalidate();
      if (!disposed) onLoading(false);
    },
    dispose() {
      disposed = true;
      invalidate();
    },
  };
}
```

版本先失效再abort，旧请求随后进入catch/finally时便失去提交资格。dispose先标记退出，再切断当前请求；销毁后不调用页面回调。cancel用于界面仍存在时结束等待，是否清空旧结果由业务决定。

这个工具假定渲染回调按正常同步契约工作。回调自身的程序错误和异步返回值仍需应用设计，不应把网络错误处理器当成吞掉所有异常的全局保险。

实际request应把HTTP状态、内容读取和业务校验都纳入完成契约：

```js
async function requestRows(query, { signal }) {
  const url = new URL('/api/search', location.origin);
  url.searchParams.set('q', query);
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const body = await response.json();
  if (!Array.isArray(body.rows)) throw new Error('rows结构错误');
  return body.rows;
}
```

## 六、防抖间隔里，也可能收到旧响应

用户已经把A改成B，但防抖等待250ms后才启动B。如果版本只在B真正发出时增加，A在这250ms里返回，就仍被视为最新请求。

所以应在**输入意图变化时**立刻使旧请求失效，再延迟启动新工作：

```js
function connectInput(input, search, debounce) {
  const schedule = debounce(value => {
    void search.run(value).catch(reportUnexpectedError);
  }, 250);
  function onInput() {
    schedule.cancel();
    search.cancel();
    const value = input.value;
    if (value.trim()) schedule(value);
    else void search.run('').catch(reportUnexpectedError);
  }
  input.addEventListener('input', onInput);
  return () => {
    input.removeEventListener('input', onInput);
    schedule.cancel();
    search.dispose();
  };
}
```

这是集成片段，reportUnexpectedError与debounce由应用提供。它说明防抖控制启动频率，版本控制提交资格，abort控制过期工作，三者不互相替代。

## 七、取消、超时与失败如何区分

用户切换关键词而取消旧请求，通常不应弹红色错误；当前请求超时可能需要重试提示；HTTP失败和业务结构错误则需要具体错误信息。

不要只凭任意error.message包含“abort”就吞错。优先用本请求的signal状态、显式取消原因和请求工具的错误分类。不同运行时与封装的取消错误类型可能不同，应按实际契约处理。

用Promise.race和超时Promise只是结束等待，不自动取消请求。若超时策略要求结束底层工作，应连接到controller，并在所有完成路径清理定时器；取消本身也不等于成功值为空数组。

## 八、最新优先不是所有业务的通用规则

搜索、筛选、预览等“当前视图由最新意图决定”的场景适合latest-wins。但上传多个文件、逐笔付款、库存扣减等，旧任务可能仍有必须记录的独立结果，不能因为有新任务就丢弃。

写操作即使前端abort，也可能已经到达服务端并执行。防重复提交、幂等键、资源版本和服务端并发校验需要在接口设计中解决，不是前端版本号可以回滚的事务。

分页列表也要谨慎：翻到第2页后再翻第3页可能要最新覆盖，而无限滚动可能要将不同页按规则合并。同样叫“列表请求”，提交策略可能完全不同。

## 九、提交凭证应放在哪个范围

版本应该属于一个明确视图或一组互斥结果。若把全站搜索、详情、推荐共用一个全局version，无关请求会互相作废；若每次函数调用内部都重新let version=0，又无法跨调用比较。

用工厂或组件实例创建拥有者，既能保留连续意图，又不会让不同页面串扰。请求缓存还要将规范化关键词、筛选和分页等放入正确的键，不能用版本号掩盖缓存命中到了错误数据。

## 实验：自己决定A和B谁先完成

::: sandpack#static 旧结果与取消的提交资格

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>请求竞态</title><style>body{margin:16px;font:16px/1.6 sans-serif}select,button{font:inherit;max-width:100%;margin:4px}output{display:block;white-space:pre-wrap;overflow-wrap:anywhere}</style>
<select id="mode" aria-label="结果策略"><option value="unsafe">不检查资格</option><option value="latest">仅最新请求提交</option><option value="cancel">取消旧请求并检查资格</option></select>
<button id="start" type="button">依次启动A与B</button><button id="finish-a" type="button" disabled>完成A</button><button id="finish-b" type="button" disabled>完成B</button><output id="result">等待启动</output>
<script type="module">
let epoch = 0, version = 0, value = '无', loading = false, lines = [];
const pending = new Map();
function render() { document.querySelector('#result').textContent = '当前结果：' + value + '\nloading：' + loading + '\n' + lines.join('\n'); }
function start() {
  const run = ++epoch;
  for (const task of [...pending.values()]) task.controller.abort();
  pending.clear(); version = 0; value = '无'; loading = true; lines = [];
  const mode = document.querySelector('#mode').value;
  function launch(name) {
    const current = ++version, controller = new AbortController();
    const button = document.querySelector('#finish-' + name.toLowerCase()); button.disabled = false;
    lines.push('启动' + name);
    const promise = new Promise((resolve, reject) => {
      const abort = () => { pending.delete(name); button.disabled = true; reject(new DOMException('已取消', 'AbortError')); };
      controller.signal.addEventListener('abort', abort, { once: true });
      pending.set(name, { controller, finish() { controller.signal.removeEventListener('abort', abort); pending.delete(name); button.disabled = true; resolve(name + '结果'); } });
    });
    promise.then(result => {
      if (run !== epoch) return;
      if (mode === 'unsafe' || current === version) { value = result; lines.push('提交' + name); }
      else lines.push('忽略' + name + '旧结果');
    }).catch(error => { if (run === epoch) lines.push(name + '：' + error.name); })
      .finally(() => { if (run !== epoch) return; if (mode === 'unsafe' || current === version) loading = false; render(); });
    return controller;
  }
  const first = launch('A');
  if (mode === 'cancel') first.abort();
  launch('B'); render();
}
document.querySelector('#start').addEventListener('click', start);
document.querySelector('#finish-a').addEventListener('click', () => pending.get('A')?.finish());
document.querySelector('#finish-b').addEventListener('click', () => pending.get('B')?.finish());
</script></html>
```

:::

先完成B再完成A，不检查模式最终回到A；最新模式保留B；取消模式中A不再有可完成的模拟工作。再试先完成A：不检查模式会提前把loading关掉，而最新模式仍等待B。

这里使用可手动完成的Promise模拟结果顺序，不发送真实请求。它让竞态可重复，不依赖某次网络恰好快慢；真正网络的abort与服务端副作用仍遵循前面的边界。

## 测试不要只覆盖顺利路径

至少测试B先成功、A晚成功；B成功、A晚失败；A先结束、B仍等待；输入清空、防抖等待、卸载、取消后立刻重启，以及请求不响应signal但仍晚到结果。成功、失败和finally都不应让过期拥有者重新影响当前页面。
