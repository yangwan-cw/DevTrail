---
title: JavaScript的DOM节点模型与查询
icon: code
---

# JavaScript的DOM节点模型与查询

HTML 源码是文本，页面操作需要对象。DOM 将文档组织成节点树，让脚本能查询、导航、创建和修改内容，而不必重新拼接整份 HTML。

## DOM 不只是所有标签的集合

文档、元素、文本与注释都是节点。Element 是 Node 的一类，document 又有自己的类型与能力；并不是每个 Node 都有 classList 或 tagName。

```html
<ul>
  <li>第一项</li>
  <li>第二项</li>
</ul>
```

换行与缩进可能形成文本节点。所以 firstChild 可能是空白文本，firstElementChild 才专门寻找元素子节点。

![DOM中元素节点与文本节点并存，节点导航与元素导航筛选范围不同](./assets/javascript/dom-tree.png)

先确定要操作任意节点还是仅元素，再选择导航属性。不是每次把源码缩进删掉，问题就真正解决了。

## 查询表达目标，而不是页面坐标

querySelector 返回首个匹配元素，找不到为 null；querySelectorAll 返回匹配集合。查询条件应体现内容或功能归属，不要用容易随布局变化的“第几个 div”表示业务身份。

```js
const list = document.querySelector('#products');
if (list) {
  const buttons = list.querySelectorAll('button[data-action="remove"]');
  console.log(buttons.length);
}
```

在容器上继续查询，有助于限制操作范围。选择器语法无效还可能抛错，并不是所有查询失败都只返回 null。

## 活集合与快照为什么会影响删除

某些集合会随 DOM 变化更新，例如元素的 children；querySelectorAll 返回的 NodeList 通常是静态快照。不要把 NodeList 这个类型名直接等同于“必定静态”，因为其他 API 的集合行为可能不同。

遍历活集合时一边删除，后面的索引可能立即变化。如果仍按原来的递增索引访问，就可能跳过一项。可以按任务使用快照、倒序或反复处理首项等明确策略。

## 节点对象与 HTML 字符串不是同一层

nodeType 表达节点种类，nodeName 表达名称，textContent 表达文本内容。innerHTML 是 HTML 序列化或解析接口，不是节点对象数组。

将 innerHTML 重写为“看起来相同”的内容，可能创建一批新节点，原节点身份与监听器关系不会因此自动保留。

## 查询时机必须正确

脚本执行时节点还没解析，查询就可能得到 null。脚本放置位置、模块或 defer 的执行规则，以及文档加载事件，都是决定时机的条件。

不要通过不断重复查询来掩盖初始化时机错误。已有动态节点需要事件处理时，也可结合 [事件委托](./javascript-events.md)。

### 实验：集合跟随变化还是保留查询快照

::: sandpack#static 节点元素与静态查询集合

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>DOM查询实验</title><style>body{margin:16px;font:16px/1.6 sans-serif}button{font:inherit}output{display:block;white-space:pre-wrap;margin-top:12px}</style>
<button id="add" type="button">添加一项</button>
<ul id="list">
  <li>第一项</li>
  <li>第二项</li>
</ul><output id="result"></output>
<script type="module">
const list = document.querySelector('#list');
const snapshot = list.querySelectorAll('li');
const live = list.children;
function render() {
  document.querySelector('#result').textContent = `children：${live.length}\n查询快照：${snapshot.length}\nfirstChild类型：${list.firstChild.nodeType}\nfirstElementChild：${list.firstElementChild.tagName}`;
}
document.querySelector('#add').addEventListener('click', () => {
  const item = document.createElement('li'); item.textContent = '新增项目'; list.append(item); render();
});
render();
</script></html>
```

:::

初始两种集合都是2，添加后 children 变为3，而之前的查询快照仍为2。firstChild 是类型3的文本节点，firstElementChild 则为 LI。

## 实际开发先约定节点归属

用稳定的查询入口获取组件根节点，在根节点内查询子内容；缺失节点有明确处理，动态重建内容时重新考虑旧引用是否仍有效。查询正确不代表后续引用永远指向当前页面上的节点。
