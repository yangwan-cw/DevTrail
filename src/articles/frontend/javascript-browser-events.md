---
title: JavaScript鼠标键盘表单与加载事件
icon: code
---

# JavaScript鼠标键盘表单与加载事件

事件名字相近，触发条件却不相同。合理选择事件，可以避免浮层反复闪烁、输入漏检或初始化过早。

## mouseover 与 mouseenter 为什么不同

mouseover 可以冒泡，后代边界变化也可能使祖先监听器收到相关通知。mouseenter 不以相同冒泡方式工作，适合表达进入某个整体区域。

鼠标从容器空白进入子图标，并不等于刚刚从容器外进入整个容器。实现下拉区域、悬停面板时，应根据整体边界与 relatedTarget 等信息判断，而不是只用每次收到的 mouseover 开关。

mousemove 触发可能频繁，回调里大量查询与布局操作会增加成本。先明确需要记录什么变化，再控制处理范围。

## 键盘事件与文本输入是不同事情

keydown/keyup 描述按键过程；input 描述用户导致的输入值变化。粘贴、拖入或其他编辑方式，不一定等同于按下某个字符键。

文本校验通常监听 input 更合适。键盘快捷操作再使用相应键盘事件，并考虑输入焦点与组合输入。输入法组合过程不能简单把 Enter 当成已确认提交。

```js
input.addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.isComposing) {
    // 根据界面约定处理确认，不无条件抢占浏览器行为
  }
});
```

现代代码优先理解 key 等语义，不把所有场景绑到历史数字键码。自动重复按键也要考虑，不能一次长按触发大量不可撤销操作。

## input 与 change 不是同一节奏

input 常用于实时反馈；change 依控件类型表达提交或确认改变，文本框可能在失焦等条件后触发。程序直接赋 value 也不会自动等同于用户触发这些事件。

因此“我改了值，监听没运行”不一定是监听器错误。代码修改状态后，可以明确调用更新函数，不用伪装成所有用户行为。

## 表单提交要在表单层处理

仅给提交按钮监听 click，可能漏掉键盘提交等路径。监听 form 的 submit，读取当前状态并判断是否取消默认动作，职责更完整。

浏览器原生校验与自定义校验还需要合理配合。阻止默认行为只意味着没有执行对应默认提交，不代表数据已通过后端验证或保存成功。

## DOMContentLoaded 与 load 等什么

DOMContentLoaded 与文档解析及相关脚本时机有关，不等待全部图片等资源完成；load 的关注范围更广。它们都不意味着此后不会再发生动态内容变化。

模块或 defer 等脚本参与时机也需要考虑。已有应用可能在你注册监听器前就完成加载，不能永远依赖“稍后肯定会触发一次”。

初始化脚本应结合放置位置和 readyState 等条件，避免为了等待任意资源而让整个界面很晚才响应。

### 实验：实时输入与提交结果各自反馈

::: sandpack#static 输入变化不等于提交完成

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>表单事件实验</title><style>body{margin:16px;font:16px/1.6 sans-serif}input,button{max-width:100%;font:inherit}output{display:block;white-space:pre-wrap;margin-top:12px}</style>
<form id="form" novalidate><label>昵称 <input id="name"></label><button type="submit">提交</button></form>
<output id="live">当前长度：0</output><output id="result">尚未提交</output>
<script type="module">
const form = document.querySelector('#form');
const input = document.querySelector('#name');
input.addEventListener('input', () => { document.querySelector('#live').textContent = `当前长度：${input.value.length}`; });
form.addEventListener('submit', event => {
  event.preventDefault();
  const name = input.value.trim();
  document.querySelector('#result').textContent = name ? `本地校验通过：${name}` : '昵称不能为空';
});
</script></html>
```

:::

输入更新长度，但不会宣称提交成功。点击按钮或在表单里按 Enter，都进入表单提交处理。本例使用自定义的最小校验，未发起任何保存请求。

## 实际界面应该保留哪些信息

区分正在编辑、已校验与真正完成提交；区分进入子节点与进入整个区域；区分按键与文本改变。状态反馈准确，比把所有操作都挂到 click 更重要。
