---
title: JavaScript的DOM变更几何与滚动
icon: code
---

# JavaScript的DOM变更几何与滚动

创建节点、移动节点、复制节点是不同操作；布局尺寸、视觉矩形与滚动距离也不是同一组数字。动态页面需要同时维护内容身份和几何依据。

## 创建再插入为什么是两个步骤

```js
const item = document.createElement('li');
item.textContent = '新增内容';
list.append(item);
```

createElement 得到尚未插入页面的节点对象，append 等方法才把它加入目标树。先配置内容和属性，再明确插入位置，便于控制变化范围。

重复 append 同一个节点会移动它，而不是复制出第二个。一个节点在同一时刻不能作为两个普通父节点的独立子项。

## 克隆为什么不会自动复制监听器

cloneNode 可以复制节点及相关结构，是否包含后代由参数决定。但通过 addEventListener 注册的监听器不会因此自动变成克隆节点的相同监听器。

克隆还可能复制 id，导致唯一标识重复。需要批量动态内容时，通常更适合从数据创建结构，并通过合适的监听策略处理交互。

## 移除节点不等于清除全部相关任务

```js
item.remove();
```

这把节点移出相应树。别的变量仍可能引用它，关联计时任务也不会因为节点不可见而自动全部停止。销毁一个界面区域，需要把节点、监听器与定时器的生命周期一起考虑。

## 三类几何数值分别测什么

| 属性或方法 | 主要依据 |
| --- | --- |
| clientWidth/clientHeight | 内部可用区域等，通常不含边框 |
| offsetWidth/offsetHeight | 布局边框盒等，通常为整数 |
| getBoundingClientRect | 相对视口的视觉矩形，包含变换影响 |
| scrollTop/scrollLeft | 对应滚动区域的偏移 |
| scrollHeight | 内容滚动范围相关高度 |

不要将某个 offsetTop 无条件理解成“到文档顶部的距离”，它涉及 offsetParent 等关系。浮点视觉矩形与整数布局数值也不一定完全相等。

## 视口坐标与文档坐标怎样联系

普通场景中，矩形 top 加上页面纵向滚动量，可用于理解文档中的位置。但内部滚动容器、定位方式与变换需要继续分析，不能给所有坐标一律加 window.scrollY。

实际点击坐标和 getBoundingClientRect 都可能使用视口相关依据。实现弹出区域时，先统一坐标系，再比较距离。

## 读写布局为什么要安排顺序

修改尺寸后马上读取最新几何，可能要求浏览器处理待完成布局。大量元素交错写入与读取可能造成重复同步工作。先批量读取，再批量写入，有助于减少这类冲突，详见 [渲染与动画性能](./css-rendering-animation.md)。

### 实验：动态列表增长改变滚动范围

::: sandpack#static 节点增长与滚动尺寸

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>DOM与滚动实验</title><style>body{margin:16px;font:16px/1.6 sans-serif}button{font:inherit}#panel{height:120px;overflow:auto;border:2px solid #176b5b;margin-top:12px}#list{margin:0;padding:0;list-style:none}li{height:40px}output{display:block;white-space:pre-wrap;margin-top:12px}</style>
<button id="add" type="button">增加一项</button><button id="remove" type="button">删除末项</button>
<div id="panel"><ul id="list"></ul></div><output id="result"></output>
<script type="module">
const list = document.querySelector('#list');
const panel = document.querySelector('#panel');
let serial = 0;
function render() {
  document.querySelector('#result').textContent = `项目：${list.children.length}\nclientHeight：${panel.clientHeight}\nscrollHeight：${panel.scrollHeight}\nscrollTop：${panel.scrollTop.toFixed(0)}`;
}
function add() { const node = document.createElement('li'); node.textContent = `项目${++serial}`; list.append(node); render(); }
document.querySelector('#add').addEventListener('click', add);
document.querySelector('#remove').addEventListener('click', () => { list.lastElementChild?.remove(); render(); });
panel.addEventListener('scroll', render);
for (let i = 0; i < 2; i += 1) add();
</script></html>
```

:::

项目超过120px后，clientHeight 不随内容一起增加，scrollHeight 则反映更大的内容范围。滚动只改变 scrollTop；删除内容又可能调整可用滚动距离。

## 动态界面的维护边界

数据决定创建什么，节点方法决定改在哪里，几何 API 决定按哪个坐标系计算。不要用 DOM 中偶然出现的位置代替实体身份，也不要用裁切隐藏尺寸计算错误。
