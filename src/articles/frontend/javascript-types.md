---
title: JavaScript数据类型与数值边界
icon: code
---

# JavaScript数据类型与数值边界

同样看到“0”，它可能是数字 0，也可能是字符串 "0"。类型影响运算和判断，不是变量命名能替你保证的约束。

## 动态类型到底动态在哪里

值有类型，变量可以在不同时间绑定不同类型的值。这带来灵活性，也要求我们在数据进入业务之前明确约定。

```js
let value = 12;
value = '12';
console.log(typeof value); // "string"
```

不要把“可以改变”当成“应该随意改变”。数量在业务层保持数字，输入字符串在边界处转换，展示文本在渲染时产生，代码会更容易推理。

## 常见类型分别表达什么

Number 表达常见数值，String 表达文本，Boolean 表达真假，undefined 常表示尚未得到一个值，null 常由程序明确表达空对象位置，Object 组织复杂结构。

这不是语言类型的完整清单，还有其他原始类型。基础阶段先分清这些常用值的行为，不要把“常见六种”误记成 JavaScript 永远只有六种类型。

```js
const user = { name: '林', age: 18 };
const selectedUser = null;
let response;
console.log(response); // undefined
```

undefined 与 null 都可能触发“缺值”判断，但语义约定可以不同。接口缺少字段与字段明确为 null，也不一定代表同一业务状态。

## typeof 能做什么，不能做什么

```js
console.log(typeof 12);        // "number"
console.log(typeof '12');      // "string"
console.log(typeof undefined); // "undefined"
console.log(typeof null);      // "object"
console.log(typeof []);        // "object"
console.log(typeof function() {}); // "function"
```

typeof null 的结果是历史行为，不代表 null 真的是可访问属性的普通对象。访问 null.name 会出错。数组应使用 Array.isArray 判断，不是看到 typeof 为 object 就认定它是普通记录。

## Number 为什么有 NaN 和 Infinity

Number 不只表示日常整数。转换失败或不成立的数值运算可能得到 NaN；某些运算会得到 Infinity。它们都不能因为 typeof 是 number 就直接当成有效价格。

```js
console.log(Number('abc')); // NaN
console.log(NaN === NaN);   // false
console.log(1 / 0);         // Infinity
```

业务边界可以用 Number.isFinite 排除 NaN 与无穷值，再按需要检查整数、范围等条件。类型正确只是第一层，业务有效性是第二层。

## 浮点误差为什么不是显示问题

```js
console.log(0.1 + 0.2); // 0.30000000000000004
```

部分十进制小数不能被二进制浮点精确表示。toFixed 会产生格式化字符串，不会改变底层计算规则。只把显示改成两位小数，不能证明整条金额运算链已经准确。

基础金额场景可以约定整数分，并控制安全整数范围。更复杂金额或精度需求，应使用适合业务的十进制方案，不用一个固定容差解决所有数值问题。

### 实验：类型与业务有效性是两次检查

::: sandpack#static 检查数字而不是只看typeof

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>数值边界实验</title><style>body{margin:16px;font:16px/1.6 sans-serif}input{max-width:100%;font:inherit}output{display:block;margin-top:12px}</style>
<label>数量 <input id="value" value="2"></label><output id="result"></output>
<script type="module">
const input = document.querySelector('#value');
function update() {
  const text = input.value.trim();
  const value = Number(text);
  const valid = text !== '' && Number.isFinite(value) && Number.isInteger(value) && value >= 1 && value <= 99;
  document.querySelector('#result').textContent = `转换值：${String(value)}；typeof：${typeof value}；数量有效：${valid}`;
}
input.addEventListener('input', update);
update();
</script></html>
```

:::

输入 abc、空字符串、2.5、Infinity 和 2。观察很多无效值仍能转换成 number 类型；空串还会转成 0，所以需要先保留“是否真的输入”的信息。

## 数据结构先确定含义

数字、文本和对象不是随意可互换的包装。给每个字段确定稳定含义，并在系统边界做转换与校验，比在业务内部到处增加隐式补救更可靠。
