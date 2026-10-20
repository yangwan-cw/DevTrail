---
title: JavaScript购物车与多条件筛选实战
icon: code
---

# JavaScript购物车与多条件筛选实战

购物车与筛选页都在处理同一个核心问题：用户操作改变数据状态，界面再根据当前状态生成。按钮颜色或表格文字不应该成为唯一的真实数据来源。

## 先设计数据，再处理按钮

每个商品需要稳定 id，金额以明确单位保存，数量有上下限。行索引只代表当前展示位置，删除或排序后可能变化，不适合作为永久身份。

```js
const item = { id: 'book-a', title: 'JavaScript笔记', priceCents: 5900, quantity: 1 };
```

一行小计是 priceCents × quantity，总计是所有小计之和。展示格式从数值派生，不反向解析“¥59.00”字符串计算下一次价格。

## 删除为什么要按 id 找实体

事件目标只告诉我们点击位置，dataset 可以带上身份；真正修改的是数据中的对应实体。目标为按钮内部 span 时，先找到对应按钮，再路由操作。

删除后既要更新列表，也要更新总价与空状态。只移除 DOM 行却保留原数据，会使下一次重绘把删除项带回来。

## 重绘为什么会影响焦点

重建整行会产生新节点，当前聚焦按钮可能被删除。键盘操作因此容易失去位置。简单实战可以更新后按稳定 id 与 action 恢复焦点；更复杂界面可用局部更新或框架的稳定键机制。

不是“只要结果看起来对”就结束，还要检查用户连续操作是否顺畅。

### 实验一：同一状态驱动数量、小计和总计

::: sandpack#static 按商品身份修改购物车

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>购物车状态实验</title><style>body{margin:16px;font:16px/1.6 sans-serif}button{font:inherit}li{margin:12px 0}output{display:block;margin-top:12px}</style>
<button id="restore" type="button">恢复商品</button><ul id="list"></ul><output id="result"></output>
<script type="module">
const seed = [
  { id: 'book-a', title: 'JavaScript笔记', priceCents: 5900, quantity: 1 },
  { id: 'book-b', title: 'DOM实践', priceCents: 3900, quantity: 2 }
];
let items = [];
const list = document.querySelector('#list');
function money(cents) { return `${(cents / 100).toFixed(2)}元`; }
function render() {
  list.replaceChildren();
  let total = 0;
  for (const item of items) {
    const row = document.createElement('li');
    const subtotal = item.priceCents * item.quantity; total += subtotal;
    const text = document.createElement('span');
    text.textContent = `${item.title} × ${item.quantity}，小计${money(subtotal)} `; row.append(text);
    for (const [action, label] of [['minus', '-'], ['plus', '+'], ['remove', '删除']]) {
      const button = document.createElement('button'); button.type = 'button'; button.textContent = label;
      button.dataset.id = item.id; button.dataset.action = action;
      button.setAttribute('aria-label', `${item.title} ${label}`);
      button.disabled = action === 'minus' && item.quantity <= 1 || action === 'plus' && item.quantity >= 99;
      row.append(button);
    }
    list.append(row);
  }
  document.querySelector('#result').textContent = items.length ? `合计：${money(total)}` : '购物车为空，合计：0.00元';
}
list.addEventListener('click', event => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest('button[data-action]');
  if (!button || !list.contains(button)) return;
  const id = button.dataset.id, action = button.dataset.action;
  const item = items.find(value => value.id === id); if (!item) return;
  if (action === 'plus' && item.quantity < 99) item.quantity += 1;
  else if (action === 'minus' && item.quantity > 1) item.quantity -= 1;
  else if (action === 'remove') items = items.filter(value => value.id !== id);
  render();
  const focus = Array.from(list.querySelectorAll('button')).find(node => node.dataset.id === id && node.dataset.action === action && !node.disabled);
  (focus || list.querySelector('button:not(:disabled)') || document.querySelector('#restore')).focus();
});
function restore() { items = seed.map(item => Object.assign({}, item)); render(); }
document.querySelector('#restore').addEventListener('click', restore);
restore();
</script></html>
```

:::

初始总价137元；第一项增加后为196元。删除按 id 修改状态，全部删除会显示空状态。该例只做本地交互，不代表服务端库存或交易价格已经确认。

## 筛选先定义“多个条件”的关系

选中红色和蓝色，是匹配任意一个颜色，还是必须同时支持两个颜色？前者是 OR，后者是 AND。按钮外观不能替你回答这个业务问题。

同一组多选可能用 OR，不同类别条件可能用 AND，也可能有其他约定。先定义规则，再写 some/every 或相应循环，避免同样界面得到不同结果。

## 为什么每次从原始列表重新派生

如果红色筛选已经缩小列表，再直接在这个结果中筛蓝色，取消红色时可能无法找回被删除的项目。保留源数据，每次根据完整当前条件重新派生，更容易保持可逆。

没有选中条件时通常展示全部，这也需要明确写入逻辑。筛选结果为空不是源数据消失，应显示清晰的结果状态。

### 实验二：同样选项，AND与OR结果不同

::: sandpack#static 多选条件的交集与并集

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>多条件筛选实验</title><style>body{margin:16px;font:16px/1.6 sans-serif}select{max-width:100%;font:inherit}label{margin-right:12px}output{display:block;margin-top:12px}</style>
<label><input id="red" type="checkbox" value="red">红色</label><label><input id="blue" type="checkbox" value="blue">蓝色</label>
<select id="mode" aria-label="条件关系"><option value="or">任意颜色符合</option><option value="and">全部颜色符合</option></select><ul id="list"></ul><output id="result"></output>
<script type="module">
const source = [{ name: '商品A', colors: ['red'] }, { name: '商品B', colors: ['blue'] }, { name: '商品C', colors: ['red', 'blue'] }];
function render() {
  const selected = Array.from(document.querySelectorAll('input:checked')).map(input => input.value);
  const mode = document.querySelector('#mode').value;
  const result = source.filter(item => selected.length === 0 || (mode === 'and'
    ? selected.every(color => item.colors.includes(color))
    : selected.some(color => item.colors.includes(color))));
  const list = document.querySelector('#list'); list.replaceChildren();
  for (const item of result) { const node = document.createElement('li'); node.textContent = item.name; list.append(node); }
  document.querySelector('#result').textContent = `结果数：${result.length}`;
}
document.querySelectorAll('input, select').forEach(node => node.addEventListener('change', render));
render();
</script></html>
```

:::

两个颜色都选中，OR显示3项，AND只显示商品C；全部取消后恢复3项。源数组始终保留，界面只展示当前规则派生的结果。

## 项目质量的验收重点

除了正常点击，还要测试数量下限、重复操作、删除末项、空结果、取消筛选和键盘焦点。将数据更新、条件计算与渲染分别组织，才能在需求变化时只修改对应职责。
