---
title: JavaScript事件流与事件委托
icon: code
---

# JavaScript事件流与事件委托

点击一个按钮，父容器也收到通知；新增列表项没有单独注册监听器，却仍能删除。这不是浏览器重复点击，而是事件沿路径传播与事件委托共同工作的结果。

## 事件为什么需要传播路径

交互发生在具体目标上，但外层区域也可能需要处理，例如菜单收起、列表选择或全局交互记录。传播机制允许不同层级按自己的职责响应，而不必让目标节点手动调用所有祖先函数。

常见可冒泡事件可以经历捕获、目标与冒泡阶段。不是所有事件都冒泡，也不是每次交互都会走所有我们注册的函数，具体要看事件类型与监听选项。

![事件先沿祖先路径捕获，再到目标，随后对可冒泡事件向外传播](./assets/javascript/event-path.png)

## target 与 currentTarget 回答不同问题

target 是事件目标，currentTarget 是当前正在执行监听器的对象。点击按钮里的 span，目标可能是 span；父列表监听器的 currentTarget 则是列表。

```js
list.addEventListener('click', event => {
  console.log(event.target, event.currentTarget);
});
```

不能因为监听写在 list 上，就认为 target 永远是 list。currentTarget 与当前分发执行有关，需要的信息应在回调执行期间读取并保存，而不是后来无条件再从同一事件对象获取。

## 取消默认行为与停止传播分开

preventDefault 针对可取消事件的默认动作，例如表单提交导航。stopPropagation 阻止继续传播，并不等于取消默认行为，也不直接阻止同一对象上的所有其他监听器。

不要为了“不想看到父级日志”就取消所有事件，也不要以为阻止冒泡能替代提交处理。先确认要改变的是哪种行为。

## 事件委托为什么能处理动态列表

把监听器放在稳定容器上，相关后代事件传播到容器时，检查目标对应的业务操作。新增项不需要重新给每个按钮注册相同函数。

```js
list.addEventListener('click', event => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest('button[data-action="remove"]');
  if (!button || !list.contains(button)) return;
  const id = button.dataset.id;
  // 按id修改数据，再更新对应界面
});
```

closest 处理按钮内部图标或文本元素，contains 限制归属。嵌套组件还有更细的责任边界，不能认为“最近一个data-action”永远属于当前组件。

## 委托不是对所有事件都通用

它通常依赖事件到达委托根节点。不可冒泡事件、提前被停止的传播或特殊树边界，都可能改变设计。mouseenter 与 mouseover 就不能仅换个名字而期待相同委托行为。

优势是集中维护和动态内容处理，不是永远保证性能更快。复杂目标匹配、嵌套根节点和错误归属也会增加成本。

## 移除监听器为什么要保留函数身份

两个内容相同的匿名函数，仍是不同函数对象。removeEventListener 需要对应类型、原监听器身份与相应 capture 设置，不能重新写一份匿名函数当成同一个。

```js
function handleClick() { console.log('点击'); }
button.addEventListener('click', handleClick);
button.removeEventListener('click', handleClick);
```

## 实验一：捕获已经发生，停止冒泡不能倒回去

::: sandpack#static 事件路径与目标

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>事件传播实验</title><style>body{margin:16px;font:16px/1.6 sans-serif}#outer{padding:20px;background:#d9eee5;margin-top:12px}button{font:inherit}output{display:block;white-space:pre-wrap;margin-top:12px}</style>
<label><input id="stop" type="checkbox">在目标监听器停止传播</label>
<div id="outer"><button id="target" type="button"><span id="label">点击内部文字</span></button></div><output id="result">等待点击</output>
<script type="module">
const outer = document.querySelector('#outer');
const button = document.querySelector('#target');
let trace = [];
function record(name, event) { trace.push(`${name}：target=${event.target.id}，currentTarget=${event.currentTarget.id}`); }
function render() { document.querySelector('#result').textContent = trace.join('\n'); }
outer.addEventListener('click', event => { trace = []; record('外层捕获', event); }, true);
button.addEventListener('click', event => {
  record('目标监听', event);
  if (document.querySelector('#stop').checked) event.stopPropagation();
  render();
});
outer.addEventListener('click', event => { record('外层冒泡', event); render(); });
</script></html>
```

:::

正常时记录三步。开启停止传播后，仍有外层捕获与目标监听，但没有外层冒泡。点击 span 时 target 是 label，currentTarget 则随监听器变化。

## 实验二：新增内容仍可被委托根处理

::: sandpack#static 动态列表的事件委托

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>事件委托实验</title><style>body{margin:16px;font:16px/1.6 sans-serif}button{font:inherit}li{margin:8px 0}output{display:block;margin-top:12px}</style>
<button id="add" type="button">新增项目</button><ul id="list"></ul><output id="result"></output>
<script type="module">
const list = document.querySelector('#list');
let serial = 0;
function renderCount() { document.querySelector('#result').textContent = `项目数：${list.children.length}`; }
function add() {
  const item = document.createElement('li');
  const button = document.createElement('button'); button.type = 'button'; button.dataset.action = 'remove';
  const label = document.createElement('span'); label.textContent = `删除项目${++serial}`;
  button.append(label); item.append(button); list.append(item); renderCount();
}
list.addEventListener('click', event => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest('button[data-action="remove"]');
  if (!button || !list.contains(button)) return;
  button.parentElement.remove(); renderCount();
});
document.querySelector('#add').addEventListener('click', add);
add();
</script></html>
```

:::

监听器只注册在列表一次。新按钮与按钮里的 span 都可触发删除，不需要创建时再逐项注册处理函数。

## 实际开发怎样组织责任

让稳定容器负责对应区域的交互路由，让业务函数负责数据变化。停止传播与默认行为取消都应有明确理由，销毁区域时移除不再需要的监听关系。
