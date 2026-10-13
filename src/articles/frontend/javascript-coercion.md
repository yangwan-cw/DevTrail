---
title: JavaScript类型转换与运算符
icon: code
---

# JavaScript类型转换与运算符

输入框中的数字为什么加法变成拼接？if 中一个空数组为什么是真？逻辑或为什么返回字符串？这些现象都需要把“原值、转换规则、结果”分开看。

## 为什么会有类型转换

外部输入常是字符串，运算又需要数字；条件判断需要真假，但原数据可能是对象。语言提供显式转换，也在部分操作中执行隐式转换。

```js
console.log(Number('12')); // 12
console.log(String(12));   // "12"
console.log(Boolean('')); // false
```

显式转换让意图更清楚，但仍需理解规则：Number('') 为 0，Number('12px') 为 NaN。parseInt 可以解析部分数字前缀，不适合用来证明整段输入都是合法数字。

## + 为什么不能只记成加法

```js
console.log('2' + 3); // "23"
console.log('2' - 1); // 1
```

`+` 在相关原始值转换后可能走字符串拼接，也可能走数值加法；减法没有相同的字符串拼接分支。因此同一份输入在两个运算中可能表现不同。

先在输入边界把数量转换成经过校验的数字，再进行加法，不要依赖每个运算符替你猜业务类型。

## 真值不是业务有效性的同义词

0、空字符串、null、undefined、NaN 等常见值是假值；空数组和空对象则是真值。字符串 "0"、"false" 也都是真值。

```js
console.log(Boolean([]));      // true
console.log(Boolean('false')); // true
```

数组是否有数据应看 length，字符串开关应按协议解析。只写 if (value) 无法承担所有业务校验。

## 逻辑与、逻辑或返回原操作数

|| 从左到右寻找第一个真值操作数并返回原值；都为假时返回最后一个。&& 寻找第一个假值操作数并返回原值；都为真时返回最后一个。短路还意味着后面的表达式可能根本不执行。

```js
console.log(0 || 10);          // 10
console.log('已登录' && 3);    // 3
console.log(null && '不会返回'); // null
```

count || 10 会把合法的 0 也替换掉。若只把 null/undefined 当缺值，可以明确写条件；默认值规则先由业务决定，再选择语法。

## == 为什么不是“统一转数字”

宽松相等会按类型组合执行不同规则，不能概括成所有值先转 Number。null 与 undefined 宽松相等，却不与 0 宽松相等；对象与对象仍涉及身份。

```js
console.log('0' == 0);           // true
console.log(null == undefined);  // true
console.log(null == 0);          // false
console.log('0' === 0);          // false
```

=== 不执行同样的类型转换，适合已经规范类型的业务数据。但它也不是深比较：两个内容相同的新对象仍不是同一个对象，NaN 也不等于自身。

## 赋值、优先级与自增的副作用

赋值表达式也有返回值，链式赋值容易让多个名字绑定同一对象。自增既改变值又产生结果，前置与后置结果时机不同，不适合在复杂表达式中故意叠加。

```js
let count = 1;
const before = count++;
console.log(before, count); // 1, 2
```

复杂条件用括号表达逻辑分组，而不是要求读者背完整优先级表。条件里误写 = 不是在比较，调试时要检查实际值是否被改动。

### 实验：把输入字符串与转换结果同时展示

::: sandpack#static 加法拼接与数值转换

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>类型转换实验</title><style>body{margin:16px;font:16px/1.6 sans-serif}input{max-width:100%;font:inherit}output{display:block;white-space:pre-wrap;margin-top:12px}</style>
<label>输入 <input id="value" value="2"></label><output id="result"></output>
<script type="module">
const input = document.querySelector('#value');
function update() {
  const raw = input.value;
  document.querySelector('#result').textContent = `原值 + 1：${raw + 1}\nNumber后 + 1：${Number(raw) + 1}\nBoolean：${Boolean(raw)}\n原值 || 默认：${raw || '默认'}`;
}
input.addEventListener('input', update);
update();
</script></html>
```

:::

输入 2 得到 21 与 3；输入 0 时字符串本身仍是真值；清空后 Number 得到 0，但逻辑或走默认。四种输出回答的是不同问题，不应混成一种“自动识别”。
