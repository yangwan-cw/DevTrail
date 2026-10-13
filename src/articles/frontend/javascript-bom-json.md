---
title: JavaScript的BOM与JSON数据边界
icon: code
---

# JavaScript的BOM与JSON数据边界

页面需要读取地址、处理浏览历史，还需要把对象变成可传递的文本。BOM 连接浏览器环境，JSON 连接数据边界，但两者都不能代替业务规则。

## BOM 为什么不等于语言核心

window、location、history、navigator 与 screen 提供浏览器环境能力。window 对象也承担某些全局接口入口，但不是所有模块顶层变量都会自动挂到 window。

document 描述文档，location 描述地址。screen 的屏幕尺寸不等于当前页面可用布局宽度，不能拿一个屏幕分辨率固定决定所有页面排布。

## 地址结构应该按结构读取

```js
const url = new URL('https://example.com/products?category=book#detail');
console.log(url.pathname); // /products
console.log(url.searchParams.get('category')); // book
console.log(url.hash); // #detail
```

查询参数、路径与片段有不同作用。结构化解析避免手动 split 时漏掉编码或顺序情况，取出的值仍需按业务验证。

location.assign/replace 等导航方法的历史行为不同。更新地址与刷新页面也不完全相同，不应在实验中无理由触发真实导航。

## history 管地址与历史，不自动渲染内容

pushState/replaceState 可以影响历史记录，但不会凭空替你加载某个业务页面或同步状态。前进后退还需要相应状态处理，URL、数据和界面才能一致。

不要让当前筛选只存在按钮类名里，用户返回页面时却无法重建真实条件。是否把筛选放进地址，应由页面使用场景决定。

## JSON 为什么是一种文本格式

对象是运行时数据，跨系统传递或保存时需要双方都能解析的表达。JSON 用有限的数据结构表达文本，不是任意 JavaScript 代码。

```json
{"name":"林","quantity":2,"selected":true,"remark":null}
```

属性名与字符串使用双引号，没有函数、注释或随意的尾逗号。JSON.parse 用来解析这种格式，不需要也不应该用 eval 执行输入。

## 序列化不是原样保存所有对象

```js
const source = { name: '林', optional: undefined };
console.log(JSON.stringify(source)); // {"name":"林"}
```

对象中的某些值会被省略，数组中的相关无效表达可能变成 null；NaN/Infinity 与 Date 等也有不同序列化行为。循环引用可能导致失败，函数与对象原型也不是普通 JSON 数据的一部分。

因此 stringify 再 parse 不能作为任意对象的通用深复制。先明确数据模型只包含哪些可序列化内容，再设计保存与恢复。

## 解析成功不代表业务有效

```js
const value = JSON.parse('{"quantity":-10}');
```

语法完全合法，但数量可能违反业务规则。解析处理格式错误，字段校验处理结构与意义；这两层要分开。

JSON.parse 返回的还可能是数组、字符串或数字，不保证总是普通对象。访问字段之前先确认期待的结构。

### 实验：格式校验与数量校验分开

::: sandpack#static JSON解析不等于业务验证

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>JSON边界实验</title><style>body{margin:16px;font:16px/1.6 sans-serif}textarea{width:100%;box-sizing:border-box;font:inherit}button{font:inherit}output{display:block;white-space:pre-wrap;overflow-wrap:anywhere;margin-top:12px}</style>
<label>JSON文本 <textarea id="text" rows="3">{"name":"林","quantity":2}</textarea></label><button id="parse" type="button">解析并校验</button><output id="result"></output>
<script type="module">
function parse() {
  try {
    const value = JSON.parse(document.querySelector('#text').value);
    const record = value !== null && typeof value === 'object' && !Array.isArray(value);
    const valid = record && typeof value.name === 'string' && value.name.trim() !== '' && Number.isInteger(value.quantity) && value.quantity >= 1 && value.quantity <= 99;
    document.querySelector('#result').textContent = `格式合法；业务有效：${valid}\n重新序列化：${JSON.stringify(value)}`;
  } catch (error) { document.querySelector('#result').textContent = `${error.name}：格式无法解析`; }
}
document.querySelector('#parse').addEventListener('click', parse);
parse();
</script></html>
```

:::

试着输入非法语法、合法数组、负数量和有效记录。只有最后一种通过两层检查；所有输出都以文本呈现，不把外部数据当 HTML 运行。

## 实际开发的边界意识

地址承载哪些状态、历史如何恢复、JSON允许哪些字段，都应有明确约定。解析不承担授权，格式不承担业务正确性，界面也不应单凭本地数据宣称服务端已保存。
