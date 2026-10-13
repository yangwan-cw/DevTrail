---
title: JavaScript的DOM属性表单与安全呈现
icon: code
---

# JavaScript的DOM属性表单与安全呈现

HTML 上的 value 与输入框现在的 value 为什么不一样？disabled="false" 为什么仍禁用？这些问题来自属性文本与 DOM 对象状态的差别。

## attribute 与 property 为什么要区分

attribute 是标记中的属性，相关读取常得到字符串或缺失状态。property 是 DOM 对象上的属性，类型与行为由对应接口规定，可能反映当前交互状态。

一些属性有反射关系，但不意味着所有 attribute 和 property 永远一一同值、同名、同类型。自定义属性也不会自动变成任意同名对象字段。

```js
const input = document.querySelector('input');
console.log(input.getAttribute('value')); // 标记中的属性
console.log(input.value);                 // 当前输入状态
```

用户编辑后，当前值可能已变化，原属性仍代表初始配置。提交表单应读取需要的当前状态，而不是重新从初始 HTML 推断。

## 布尔属性看存在，不看字符串真假

disabled、hidden 等布尔属性不是按文本 "false" 自动转换为假。disabled="false" 仍然具有属性存在的含义。

```js
button.disabled = false;
button.removeAttribute('disabled');
```

使用明确的布尔 property，或移除布尔 attribute。不要把 Boolean('false') 得到的真值当成浏览器弄错。

## classList 与 style 的不同责任

状态样式适合由类名表达，如 active、is-open；动态尺寸可以按需求写入相应 style。className 整体赋值可能覆盖其他已有类，classList 更适合局部增删。

```js
panel.classList.toggle('is-open', true);
panel.hidden = false;
```

hidden 与类名分别承担语义状态和呈现约定，实际显示仍要结合 CSS。不要把某个类是否存在当成唯一业务状态来源。

## dataset 连接标记与数据身份

```html
<button data-action="remove" data-product-id="book-1">删除</button>
```

对应 dataset.action 与 dataset.productId，读取值通常为字符串。数量等字段需要明确转换与校验，id 则不必因为看起来像数字就随意转换。

dataset 适合传递交互路由和简单身份，不适合把整份复杂状态塞进每个标签。核心业务数据仍应保存在清晰的数据结构中。

## 文本与 HTML 是两种呈现意图

textContent 把内容作为文本；innerHTML 把字符串当 HTML 解析。来自用户或外部系统的普通文本，通常不应该默认交给 HTML 解析。

```js
message.textContent = userInput;
```

即使字符串里出现 `<strong>`，也只是文本，不会被当标签。真正需要呈现富文本时，必须另行设计可信来源与适合的安全处理，而不是用“我已经 trim 过”代替安全边界。

### 实验：初始属性与当前表单状态

::: sandpack#static 初始value与当前value

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>表单属性实验</title><style>body{margin:16px;font:16px/1.6 sans-serif}input,button{max-width:100%;font:inherit}output{display:block;white-space:pre-wrap;overflow-wrap:anywhere;margin-top:12px}</style>
<label>名称 <input id="name" value="林"></label><button id="reset" type="button">恢复默认值</button><output id="result"></output>
<script type="module">
const input = document.querySelector('#name');
function render() {
  document.querySelector('#result').textContent = `attribute：${input.getAttribute('value')}\nproperty：${input.value}\ndefaultValue：${input.defaultValue}`;
}
input.addEventListener('input', render);
document.querySelector('#reset').addEventListener('click', () => { input.value = input.defaultValue; render(); });
render();
</script></html>
```

:::

改成“周”后，当前 property 变为周，attribute 与默认值仍为林。程序设置 value 本身不会自动等同于一次用户 input 事件，因此恢复按钮显式调用 render。

## 实际开发的读取原则

从表单当前状态取输入，从 dataset 取简单身份，从数据模型取业务状态，按文本或富文本的真实意图选择呈现接口。这些边界清楚后，页面行为才不会被一串属性字符串牵着走。
