---
title: 事件传播与委托：路径、默认行为和组件边界
icon: code
---

# 事件传播与委托：路径、默认行为和组件边界

点了删除按钮，列表行的选择逻辑也执行；给按钮注册监听器，target却是里面的图标；新插入的内容没有监听器，却仍能被删除。这些现象来自三个不同机制：**事件沿路径分发、浏览器按规则执行默认行为、应用将后代交互交给稳定容器处理。**

它们不能用一句“阻止冒泡”一起解决。先明确要停止哪一部分，再选择API，才不会让一个小修复破坏表单、导航或其他组件的正常行为。

## 一、传播为什么存在

一次点击发生在具体节点，但祖先可能分别负责按钮组、列表、对话框或全局交互。传播机制让这些层级按自己的职责参与，而不必让最内层手动调用所有外层代码。

常见可冒泡事件的概念路径是：祖先捕获 → 目标 → 向祖先冒泡。不是每个事件都冒泡，也不是事件每经过一个节点就一定执行应用代码：只有符合类型、阶段和监听条件的监听器才会执行。

```html
<div id="panel">
  <button id="remove" type="button"><span id="icon">删除</span></button>
</div>
```

点击span时，真正的目标是span，button是路径上的祖先。button上的普通监听器此时处于冒泡阶段，不应仅因为它是“业务按钮”就把它称为目标阶段。

## 二、用同一条路径推演捕获与冒泡

```js
const panel = document.querySelector('#panel');
const remove = document.querySelector('#remove');
const icon = document.querySelector('#icon');
panel.addEventListener('click', () => console.log('panel捕获'), true);
remove.addEventListener('click', () => console.log('button捕获'), true);
icon.addEventListener('click', () => console.log('span目标'));
remove.addEventListener('click', () => console.log('button冒泡'));
panel.addEventListener('click', () => console.log('panel冒泡'));
```

普通场景下点span，依次观察到上面五条日志。若直接点到button自身的空白，目标改变，button的相关监听会在目标处处理，span不在那次路径中。

在目标处，捕获监听器也可以执行；不是所有capture:true监听都永远显示eventPhase=1。在目标处两组监听对应目标阶段。理解阶段必须结合实际target，而不是只看监听器选项。

## 三、target与currentTarget是两个问题的答案

| 字段 | 回答什么 | 委托场景中的含义 |
| --- | --- | --- |
| target | 这次分发对当前边界呈现的事件目标是谁 | 可能是按钮里的span，而不是业务按钮 |
| currentTarget | 此刻调用监听器的是哪个EventTarget | 根列表监听器中通常是列表 |
| eventPhase | 此刻处于哪个分发阶段 | 需要结合实际目标判断 |
| composedPath() | 当前可观察到的事件分发路径 | 可能涉及Shadow DOM边界，不等于无限可见DOM链 |

```js
list.addEventListener('click', event => {
  const root = event.currentTarget;
  const origin = event.target;
  console.log(root, origin);
});
```

currentTarget描述当前分发执行，不是永久保存的“监听器拥有者字段”。分发结束后通常会重置；异步任务要用的节点或业务ID，应在同步回调中保存。即使保存了节点，稍后它也可能已经卸载，仍要检查业务生命周期。

普通DOM监听函数中的this常与currentTarget有关，但箭头函数不建立自己的动态this。委托逻辑优先明确使用事件字段，减少调用方式对理解的干扰。

## 四、三个停止API分别做什么

| API | 影响范围 | 不会自动做什么 |
| --- | --- | --- |
| preventDefault() | 尝试取消可取消的默认行为 | 不自动停止捕获或冒泡 |
| stopPropagation() | 阻止事件继续向其他节点传播 | 不普遍阻止当前节点其他监听器，也不取消默认行为 |
| stopImmediatePropagation() | 还阻止当前节点后续监听器执行 | 仍不等于取消默认行为 |

已经执行过的捕获监听器不能被后来stopPropagation倒回去。同一节点先注册的监听器已经产生的副作用也不会被撤销。事件停止不是事务回滚。

从捕获阶段很早停止，还可能让事件到不了业务目标；从目标祖先冒泡阶段停止，则可能让全局点击统计或弹层逻辑看不到事件。使用时应说明理由，不能将它当“点击问题通用修复”。

## 五、默认行为不是一条隐藏的祖先监听器

链接导航、表单提交等由HTML与浏览器相关规则定义。它们与应用监听器传播有关联，但不能简单当成“冒泡到最后时执行一个回调”。有的默认相关处理在不同环节发生，取消语义也由事件类型定义。

```js
form.addEventListener('submit', event => {
  event.preventDefault();
  // 此处接管提交；成功、失败和重复提交要由应用继续处理。
});
```

接管表单提交应关注submit，不只给按钮click阻止默认；键盘提交和其他入口也可能提交表单。表单内部不用于提交的按钮应写type="button"，从语义上避免意外提交。

preventDefault只有在事件允许取消且监听器不是相应被动约束等条件下才有作用。检查cancelable和defaultPrevented比只看是否调用了方法更可靠。passive:true明确表示监听器不会取消默认行为，不能一边声明passive一边期待preventDefault拦住滚动。

异步判定后才preventDefault，也可能已经错过取消时机。需要应用接管时应先同步取消，再异步校验；校验通过后显式推进相应业务，而不是希望原生动作暂停等待Promise。

```js
form.addEventListener('submit', event => {
  event.preventDefault();
  void submitForm().catch(showError);
});
```

这段是接管模式片段，submitForm和showError由应用提供。addEventListener不会自动等待async监听器的Promise，也不替你处理异步拒绝。

## 六、委托解决的是稳定入口与动态后代

列表每次render替换按钮，逐个绑定就需要同步管理新增、删除与旧监听。把监听放在保留的列表根上，后代click传播到根时，再根据目标识别动作，新内容自然参与同一入口。

```js
function mountList(list, removeById) {
  const controller = new AbortController();
  list.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest('button[data-action]');
    if (!button || !list.contains(button)) return;
    if (button.closest('[data-list-root]') !== list) return;
    if (button.disabled || button.dataset.action !== 'remove') return;
    const id = button.dataset.id;
    if (!id) return;
    removeById(id);
  }, { signal: controller.signal });
  return () => controller.abort();
}
```

这里假定list自身带data-list-root。closest解决“点到按钮内部span”的问题；contains限制范围；最近委托根检查避免外层误处理内层嵌套列表；动作白名单避免把任意dataset字符串当可执行方法名。

数据ID是业务身份，不是第几个DOM节点。删除某项后，其他项的索引会变；使用稳定ID修改数据，再渲染视图，比直接从innerText或偶然位置猜对象更可靠。

## 七、contains还不足以划定所有组件边界

嵌套列表内部按钮当然也被外层contains。若不检查最近归属根，内层和外层可能都处理同一个删除动作。另一种选择是明确让内部停止传播，但这会改变外层所有监听者能看到的事件，取舍应显式约定。

Shadow DOM还会进行事件重定向，外部观察到的target不一定是内部实际节点；composed决定相关事件是否跨边界，bubbles决定是否冒泡，两者不是同一个开关。composedPath也会受封闭树可见性影响，不是绕过封装读取内部节点的万能入口。

可复用组件通常更适合向外发出带有稳定detail的业务CustomEvent，而不是要求外部猜内部DOM结构。业务事件也应明确bubbles、composed与cancelable的契约。

## 八、委托不是所有事件的统一替换

focus/blur与focusin/focusout、mouseenter与mouseover具有不同传播特征。需要选择对应可传播事件，或者明确使用捕获观察；不能只把监听根移到document就期待行为完全一样。

过度委托到document还会扩大匹配范围，增加归属判断成本。稳定而局部的根通常更容易维护。委托不保证所有情况都更快，它首先改善的是动态内容和监听生命周期的组织方式。

## 九、清理必须保留函数身份与阶段约定

removeEventListener需要匹配事件类型、原监听函数以及capture设置。相同文本的匿名函数不是同一函数，注册和移除时各bind一次也不是同一函数。

AbortController适合成组结束监听，但同一个已取消signal不能恢复成新的挂载。once也不是组件清理的替代：如果事件一直不触发，它可能一直保留相关回调。

## 实验一：传播停止与默认取消互不替代

::: sandpack#static 观察路径与默认动作

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>事件分发</title><style>body{margin:16px;font:16px/1.6 sans-serif}select,button{font:inherit;max-width:100%}label{display:block;margin:8px 0}#outer{padding:16px;background:#e4f0e9}a{display:inline-block;padding:10px;color:#175f92}output{display:block;white-space:pre-wrap;overflow-wrap:anywhere}</style>
<label>停止方式 <select id="mode"><option value="none">不停止</option><option value="stop">stopPropagation</option><option value="immediate">stopImmediatePropagation</option></select></label>
<label><input type="checkbox" id="prevent">取消链接默认动作</label>
<div id="outer"><a id="link" href="#destination"><span id="inner">点击这段文字</span></a></div>
<button id="reset" type="button">清除地址片段</button><output id="result">等待点击</output>
<script type="module">
const outer = document.querySelector('#outer'), link = document.querySelector('#link');
let lines = [];
function record(name, event) {
  lines.push(name + '：target=' + event.target.id + '，current=' + event.currentTarget.id + '，phase=' + event.eventPhase + '，取消=' + event.defaultPrevented);
  document.querySelector('#result').textContent = lines.join('\n');
}
outer.addEventListener('click', event => { lines = []; record('外层捕获', event); }, true);
document.querySelector('#inner').addEventListener('click', event => record('文字目标', event));
link.addEventListener('click', event => {
  if (document.querySelector('#prevent').checked) event.preventDefault();
  const mode = document.querySelector('#mode').value;
  if (mode === 'stop') event.stopPropagation();
  if (mode === 'immediate') event.stopImmediatePropagation();
  record('链接监听A', event);
});
link.addEventListener('click', event => record('链接监听B', event));
outer.addEventListener('click', event => record('外层冒泡', event));
document.querySelector('#reset').addEventListener('click', () => history.replaceState(null, '', location.pathname + location.search));
</script></html>
```

:::

不停止时有五条记录；在链接A调用stopPropagation，链接B仍可运行，但外层冒泡不再运行；调用stopImmediatePropagation，链接B也不会运行。默认动作未取消时，停止传播仍不等于阻止地址片段变化。

## 实验二：状态驱动的动态委托列表

::: sandpack#static 新增项不需要重复绑定删除监听

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>委托列表</title><style>body{margin:16px;font:16px/1.6 sans-serif}button{font:inherit}li{display:flex;gap:12px;align-items:center;margin:8px 0}output{display:block;white-space:pre-wrap}</style>
<button id="add" type="button">新增</button><button id="dispose" type="button">结束删除监听</button><ul id="list" data-list-root></ul><output id="result"></output>
<script type="module">
const list = document.querySelector('#list'), controller = new AbortController();
let serial = 2, active = true;
let rows = [{ id: '1', name: '项目1' }, { id: '2', name: '项目2' }];
function render() {
  list.replaceChildren();
  for (const row of rows) {
    const item = document.createElement('li'), label = document.createElement('span'), button = document.createElement('button'), inner = document.createElement('span');
    label.textContent = row.name; button.type = 'button'; button.dataset.action = 'remove'; button.dataset.id = row.id;
    inner.textContent = '删除' + row.id; button.append(inner); item.append(label, button); list.append(item);
  }
  document.querySelector('#result').textContent = '项目数：' + rows.length + '\n删除监听：' + (active ? '有效' : '已结束');
}
list.addEventListener('click', event => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest('button[data-action="remove"]');
  if (!button || !list.contains(button) || button.closest('[data-list-root]') !== list) return;
  rows = rows.filter(row => row.id !== button.dataset.id); render();
  (list.querySelector('button') ?? document.querySelector('#add')).focus();
}, { signal: controller.signal });
document.querySelector('#add').addEventListener('click', () => { const id = String(++serial); rows.push({ id, name: '项目' + id }); render(); });
document.querySelector('#dispose').addEventListener('click', () => { controller.abort(); active = false; render(); }); render();
</script></html>
```

:::

结束监听后，新增仍会改变列表，但点击删除不再处理。它展示的是事件资源的独立生命周期，不是将“删除按钮还存在”误当成监听仍有效。

## 实际评审看四条边界

目标如何归属组件，默认动作由谁接管，异步错误由谁处理，组件结束时由谁注销监听。路径和生命周期清楚之后，捕获、冒泡和委托才是一套可维护的交互设计。
