---
title: JavaScript数据类型与数值边界
icon: code
---

# JavaScript数据类型与数值边界

购物车里，数量看起来都是“5”。但程序拿到的可能是数字 `5`，也可能是输入框中的字符串 `"5"`。给它加 2，结果可能是 `7`，也可能是 `"52"`。

这一章沿两条线展开：先认识值的类型，以及变量怎样保存和共享这些值；再看它们参与运算时如何转换、比较，以及数值什么时候会失去精度。

## 为什么程序需要数据类型？

```js
const quantity = 5;
const inputText = '5';
console.log(quantity + 2);  // 7
console.log(inputText + 2); // "52"
```

数字表示可以参与数值运算的量，字符串表示文本。虽然显示出来相似，类型不同，运算符采用的规则就可能不同。

类型也决定我们能怎样使用一个值：字符串可以读取长度，对象可以组织字段，布尔值表达真假。变量叫什么名字并不会决定类型，`const number = '5'` 保存的仍然是字符串。

## 动态类型：值有类型，变量绑定可以改变

```js
let value = 12;
console.log(typeof value); // "number"
value = '12';
console.log(typeof value); // "string"
```

变的是 `value` 当前绑定的值：先是一个数字，再是一段文本。原来的数字 12 没有在原地变成字符串。

JavaScript 被称为动态类型语言，是因为变量声明通常不固定一种静态类型；运行时的值带有类型，操作按值及相应规则执行。动态类型不意味着没有规则，例如 `null.name` 仍会抛错。

对于熟悉 Java 的读者，可以这样对照：

| Java | JavaScript |
| --- | --- |
| `int count = 12;` 的变量类型在编译时确定 | `let count = 12;` 不限制以后只能赋数字 |
| 给这个 int 变量赋字符串会导致编译错误 | `count = '12'` 合法，当前值变为字符串 |
| `var` 推断出来的类型仍然是静态类型 | `let` 不等于 Java 的静态类型推断 |

这不代表 Java 的对象运行时没有类型，也不代表静态类型语言完全没有转换；这里比较的是变量绑定受到怎样的类型约束。

### const 为什么仍然能修改对象属性？

```js
const user = { age: 18 };
user.age = 20;        // 合法：修改同一个对象的属性
// user = { age: 21 }; // TypeError：尝试给 user 重新赋值
```

`const` 限制的是**绑定不能重新赋值**，没有冻结对象内部的内容。`user.age = 20` 没有让 user 指向另一个对象，所以允许。

如果写 `const age = 18`，再写 `age = 20`，则是在给 age 重新赋值，会报错。对象是否可修改、原始值是否不可变、变量是否允许重新赋值，是三个相关但不同的问题。

## JavaScript 完整类型体系：7 种原始类型与 Object

JavaScript 有 8 种语言类型：7 种原始类型，加上 Object。表里的大写名称是类型名称，不意味着平常应使用 `new Number()` 等包装对象。

| 类别 | 类型 | 值的例子 | 常见用途 |
| --- | --- | --- | --- |
| 原始类型 | Number | `12`、`0.5`、`NaN` | 日常数值计算 |
| 原始类型 | String | `'hello'`、`''` | 文本 |
| 原始类型 | Boolean | `true`、`false` | 真与假 |
| 原始类型 | Undefined | `undefined` | 尚未得到值、字段不存在等 |
| 原始类型 | Null | `null` | 程序或协议明确约定的空值 |
| 原始类型 | BigInt | `123n` | 任意精度整数计算，受实际资源限制 |
| 原始类型 | Symbol | `Symbol('id')` | 唯一标识、属性键和协议钩子 |
| 对象类型 | Object | `{}`、`[]`、函数、`new Date()` | 组织数据或提供行为 |

数组、函数、Date、Map、Set 都属于对象，不是与 Object 并列的新增语言类型。函数是可调用对象，虽然 `typeof` 会专门返回 `"function"`。

## 原始值与对象：为什么复制后结果不同？

### 复制数字，再给副本赋值

```js
let a = 10;
let b = a;
b = 20;
console.log(a); // 10
console.log(b); // 20
```

`b = a` 把当前的原始值 10 赋给 b。之后 `b = 20` 只改变 b 的绑定，不影响 a。

原始值本身不可变。字符串方法也不会在原地改写原来的字符串：

```js
let name = 'lin';
const upper = name.toUpperCase();
console.log(name);  // "lin"
console.log(upper); // "LIN"
```

`name = 'LIN'` 可以重新绑定变量，但与修改原来的字符串值是两回事。

### 复制对象引用，再修改属性

```js
const a = { age: 10 };
const b = a;
b.age = 20;
console.log(a.age); // 20
console.log(a === b); // true
```

赋值不会自动复制对象。a 和 b 都引用**同一个对象**，所以通过 b 改属性，再通过 a 读属性，就会看到变化。

```text
赋值以后：
a ──→ 同一个对象 { age: 10 } ←── b
修改以后：
a ──→ 同一个对象 { age: 20 } ←── b
```

可以把这里理解为“复制了对象引用”。引用不是能在 JavaScript 中直接操作的内存地址，也不必把这条规则解释成“原始值一定放栈、对象一定放堆”。语言规定可观察的行为，具体存储与优化由引擎实现。

### 创建一个新对象，就完全独立了吗？

```js
const original = { age: 18, address: { city: '上海' } };
const copy = { ...original };
copy.age = 20;
copy.address.city = '杭州';
console.log(original.age);          // 18
console.log(original.address.city); // "杭州"
console.log(original === copy);     // false
```

展开语法创建了新的外层对象，却仍复制了嵌套 address 的引用。这叫**浅拷贝**。对于可结构化克隆的数据，可以用 `structuredClone()` 创建独立的嵌套副本；它不能复制所有值，例如函数。深浅拷贝的边界见 [对象与引用](./javascript-objects.md) 和 [深拷贝专题](./javascript-advanced-clone.md)。

## 5. undefined 与 null：两种缺值表达

```js
let result;
const user = {};
console.log(result);    // undefined：声明后尚未赋值
console.log(user.age);  // undefined：没有这个属性
function save() {}
console.log(save());    // undefined：没有显式返回值
const selectedUser = null; // 明确约定：当前未选中用户
```

常见约定是用 undefined 表示尚未提供或未得到值，用 null 表示明确的空状态。但这不是语言强制的业务含义，接口协议可以作出自己的约定。

空字符串 `''`、数字 `0`、布尔值 `false` 都不是 undefined 或 null。它们可能是合法数据，比如空备注、零库存、关闭的开关。不要把所有“看起来为空”的值都直接当成缺失。

## 6. typeof 能判断什么？有哪些特殊情况？

| 表达式 | 返回的字符串 | 解释 |
| --- | --- | --- |
| `typeof 12` | `"number"` | 普通数字 |
| `typeof NaN` | `"number"` | NaN 也属于 Number |
| `typeof '12'` | `"string"` | 文本 |
| `typeof true` | `"boolean"` | 布尔值 |
| `typeof undefined` | `"undefined"` | undefined |
| `typeof null` | `"object"` | 历史遗留行为，null 仍是原始值 |
| `typeof 12n` | `"bigint"` | BigInt |
| `typeof Symbol()` | `"symbol"` | Symbol |
| `typeof {}`、`typeof []` | `"object"` | 不能据此区分数组与普通对象 |
| `typeof function () {}` | `"function"` | 函数仍属于对象类型 |

`typeof` 返回的是用于判断的字符串标签，不是一张与 8 种语言类型严格一一对应的表。特别是 null：它不能访问属性，`null.name` 会抛 TypeError。

```js
const value = [];
console.log(Array.isArray(value)); // true
console.log(value === null);       // false
```

`typeof` 一个未声明的标识符通常返回 `"undefined"`，但在 let/const 的暂时性死区中仍可能抛错。这个细节在作用域章节再展开。

## 7. 隐式类型转换：为什么加法与减法不同？

```js
console.log('5' + 2); // "52"
console.log('5' - 2); // 3
```

第一行中，`+` 遇到字符串，进入字符串拼接，把 2 转成 `'2'` 后连接起来。第二行中，`-` 没有字符串拼接这个分支，会尝试把 `'5'` 转成数字，再做减法。

这里我们使用的都是原始值。完整规则还包含对象先转换为原始值的步骤，后续 [类型转换与运算符](./javascript-coercion.md) 再展开。

### 隐式与显式，差别在谁要求转换

```js
Number('5') + 2; // 7：代码显式要求转成数字
'5' - 2;         // 3：运算规则触发隐式转换
```

转换不会把原来的字符串变量永久改成数字。它为当前操作产生适用的值。

| 表达式 | 结果 | 容易忽略的点 |
| --- | --- | --- |
| `Number('')`、`Number('   ')` | `0` | 空输入也能变成数字 0 |
| `Number(null)` | `0` | null 不会自动保留“缺值”的含义 |
| `Number(undefined)` | `NaN` | 与 null 的转换结果不同 |
| `Number('12px')` | `NaN` | 必须是可接受的完整数值文本 |
| `Boolean('false')` | `true` | 非空字符串是真值，不解析单词含义 |
| `Boolean([])` | `true` | 空数组也是对象，是真值 |

`0`、`-0`、`0n`、`''`、`false`、null、undefined、NaN 是常见假值。条件里的真假不等于业务是否合法：例如空数组为真，也可能没有任何商品。

对数量输入，应先保留是否为空的信息，再转换并检查范围，不要把 `Number(input)` 当成全部校验。

## 8. 相等比较：值相等，还是同一个对象？

### === 不为了比较而转换类型

```js
console.log(5 === '5');            // false
console.log(null === undefined);  // false
console.log('CSS' === 'CSS');      // true
```

类型不同会直接得到 false；同类型原始值再按该类型的规则比较。也有需要记住的特殊情况：`NaN === NaN` 是 false，而 `0 === -0` 是 true。`Object.is()` 则把 NaN 与自身视为相同，并区分正零和负零。

### == 会按规定尝试转换，但不是随便猜

```js
console.log(5 == '5');           // true：字符串转为数字后比较
console.log(false == 0);         // true：false 转成 0
console.log(null == undefined); // true：规则专门规定的缺值比较
console.log(null == 0);         // false
```

最后两行尤其重要：不能因为 `Number(null)` 为 0，就认为 null 与所有值比较前都会先变成 0。**转换取决于正在执行的操作和双方类型。**

日常比较优先使用 `===`，在输入边界显式转换。如果特意用 `value == null` 同时检查 null 和 undefined，应清楚这是利用该比较规则，而不是误写了一个等号。

### 对象比较的是身份，不是属性长得像不像

```js
const first = { age: 18 };
const second = { age: 18 };
const alias = first;
console.log(first === second); // false：分别创建的两个对象
console.log(first === alias);  // true：同一个对象
console.log(first == second);  // false：换成 == 也不会比较属性内容
```

“对象身份”指的是究竟是不是同一个对象。如果业务要比较字段内容，需要明确比较哪些字段；不能靠把 `===` 换成 `==` 实现深度比较。

## 9. Number 怎样表示数字？先理解精度为什么有限

```js
console.log(0.1 + 0.2); // 0.30000000000000004
```

这不是加法随机出错。类似十进制用有限位写不完 `1/3 = 0.333…`，二进制也有写不完的小数：

```text
十进制 0.5 = 二进制 0.1        可以有限表示
十进制 0.1 = 二进制 0.0001100110011…  不断重复
```

Number 使用 IEEE 754 双精度浮点数（binary64）的数值语义。位数有限，表示不了的尾部要舍入；运算结果也可能再次舍入，因此会出现上面的差异。并非所有小数都不精确，`0.5`、`0.25` 这样的值可以精确表示。

### 64 位分别用来做什么？

| 字段 | 位数 | 可以先这样理解 |
| --- | --- | --- |
| 符号位 | 1 | 正负号 |
| 指数位 | 11 | 决定数值的量级，类似科学计数法里的指数 |
| 尾数字段 | 52 | 保存有效数字的部分信息 |

```text
┌─────────┬─────────────────┬──────────────────────────┐
│ 符号 1 位 │   指数 11 位    │       尾数字段 52 位       │
└─────────┴─────────────────┴──────────────────────────┘
规格化数：有效数字开头的 1 不必另存，因此共有 53 位二进制有效精度。
```

53 位是**二进制有效精度**，不是 53 位十进制数字，也不代表所有数值都均匀隔开。数值越来越大时，相邻可表示数之间的距离也会增大。

这里描述语言可观察到的数值行为，不要求引擎在所有场景都以相同的 64 位内存对象存放每个 Number。引擎可以优化，但必须保留相应语义。

## 10. NaN、Infinity 与安全整数边界

### NaN：结果不是一个成立的普通数值

```js
console.log(Number('abc')); // NaN
console.log(0 / 0);         // NaN
console.log(typeof NaN);    // "number"
console.log(NaN === NaN);   // false
console.log(Number.isNaN(NaN)); // true
```

不能用 `value === NaN` 判断转换失败。`Number.isNaN()` 只判断值本身是不是 NaN，不先做类型转换；例如 `Number.isNaN('abc')` 为 false。

### Infinity：超过有限范围，或由特定运算产生

```js
console.log(1 / 0);    // Infinity
console.log(-1 / 0);   // -Infinity
console.log(1e308 * 10); // Infinity
```

`Number.isFinite(value)` 同时排除 NaN、Infinity 和 -Infinity，也不会把字符串自动转换为数字。所以 `Number.isFinite('5')` 是 false。

### 为什么两个不同的整数字面量会比较出 true？

```js
console.log(Number.MAX_SAFE_INTEGER); // 9007199254740991
console.log(9007199254740992 === 9007199254740993); // true
```

两个字面量在比较之前就要先表示为 Number。`9007199254740993` 无法精确表示，在这个位置舍入成 `9007199254740992`，所以比较时两边已经是同一个数值。

安全整数范围是 **−(2⁵³ − 1) 到 2⁵³ − 1**。范围内的每个整数都能精确表示，并可与相邻整数区分。超出范围不代表每个整数都无法表示，而是不能再保证整数逐个连续、可靠地区分。

```js
console.log(Number.isInteger(2 ** 53));     // true
console.log(Number.isSafeInteger(2 ** 53)); // false
```

“是整数”和“是安全整数”并不等价。`Number.MAX_VALUE` 则描述最大的有限 Number，约为 `1.7976931348623157e308`，与 MAX_SAFE_INTEGER 回答的是不同问题。

## 11. BigInt：需要精确的大整数时怎么办？

```js
const id = 9007199254740993n;
console.log(id + 1n); // 9007199254740994n
console.log(typeof id); // "bigint"
```

尾部的 `n` 表示 BigInt 字面量。BigInt 可以进行超出安全整数范围的精确整数运算，但不能表示小数，也不是用来修复 `0.1 + 0.2` 的十进制类型。

### 创建时就要保留精度

```js
console.log(BigInt('9007199254740993')); // 9007199254740993n
console.log(BigInt(9007199254740993));   // 9007199254740992n
```

第二行先创建 Number，精度已经丢失，再转 BigInt 也无法找回。因此长整数应从字符串或 BigInt 字面量开始；仅用于展示和匹配的订单号，也可以一直保存为字符串。

### 它与 Number 不是随意混用的

```js
console.log(5n / 2n); // 2n：整数除法，向零截断
// 1n + 1;           // TypeError：算术运算不能这样混用
console.log(1n === 1); // false：类型不同
console.log(1n == 1);  // true：宽松比较有专门规则
```

需要转换时明确写出 `BigInt(1)` 或 `Number(1n)`，并检查是否会丢精度。默认 `JSON.stringify()` 不能直接序列化 BigInt，接口中可按约定先转成字符串。

## 12. 浮点精度与金额：显示两位，不代表计算准确

```js
const sum = 0.1 + 0.2;
console.log(sum.toFixed(2));        // "0.30"
console.log(typeof sum.toFixed(2)); // "string"
console.log(sum === 0.3);          // false
```

`toFixed()` 返回用于展示的字符串，没有改写 sum。它也会受输入浮点值的影响，不能保证所有业务舍入都符合预期。

固定到“分”的简单金额，可以在数据输入时就按协议保存整数分：

```js
const priceInCents = 1999; // 19.99 元
const quantity = 3;
const totalInCents = priceInCents * quantity; // 5997 分
console.log(Number.isSafeInteger(totalInCents)); // true
```

这里的前提是输入、运算过程和结果都保持在安全整数范围内。不要先随意做浮点乘除，再认为末尾乘 100 就一定恢复精度；折扣、税率、分摊还需要明确的舍入规则。

涉及更复杂的十进制业务计算时，可以采用十进制定点/十进制运算方案，或约定整数单位及舍入策略。BigInt 能帮助大整数单位的运算，但小数比例仍需自行定义。

对近似测量值，可以根据量级与业务误差使用容差比较。`Number.EPSILON` 表示 1 附近相邻可表示数的间距，并不是任何数值、任何场景都适用的固定容差。

## 13. 综合实验：转换、比较与数值边界

选择一个场景，同时观察表达式、结果和原因。大整数场景可以输入 `9007199254740993`，比较先转 Number 与直接转 BigInt 的差别。

::: sandpack#static 看清值、类型与运算结果

@file /index.html [active]

```html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>类型与数值边界</title>
<link rel="stylesheet" href="/style.css">
<label>场景 <select id="scenario">
<option value="convert">字符串与数值转换</option>
<option value="compare">相等比较与对象身份</option>
<option value="precision">浮点数与安全整数</option>
<option value="bigint">输入大整数</option>
</select></label>
<label id="inputRow">输入文本 <input id="input" value="5" maxlength="100"></label>
<pre id="output" aria-live="polite"></pre>
<script src="/script.js"></script>
</html>
```

@file /style.css

```css
body { padding: 20px; font: 16px/1.7 system-ui, sans-serif; color: #26332f; }
label { display: block; margin-bottom: 12px; }
input, select { max-width: 100%; font: inherit; }
pre { padding: 16px; background: #edf5f1; white-space: pre-wrap; overflow-wrap: anywhere; }
```

@file /script.js

```js
const scenario = document.querySelector('#scenario');
const input = document.querySelector('#input');
const output = document.querySelector('#output');
function update() {
  const mode = scenario.value;
  const text = input.value;
  document.querySelector('#inputRow').hidden = !['convert', 'bigint'].includes(mode);
  let lines;
  if (mode === 'convert') {
    const n = Number(text);
    lines = [
      `输入：${JSON.stringify(text)}；类型：${typeof text}`,
      `输入 + 2 → ${JSON.stringify(text + 2)}（字符串拼接）`,
      `输入 - 2 → ${text - 2}（尝试数值转换）`,
      `Number(输入) → ${n}；转换后类型：${typeof n}`,
      `是否有限数字：${Number.isFinite(n)}；是否安全整数：${Number.isSafeInteger(n)}`,
      '空文本会转成 0；这不代表用户真的输入了数量 0。'
    ];
  } else if (mode === 'compare') {
    const a = { age: 18 }, b = { age: 18 }, alias = a;
    lines = [
      `5 == '5' → ${5 == '5'}；5 === '5' → ${5 === '5'}`,
      `null == undefined → ${null == undefined}`,
      `null === undefined → ${null === undefined}`,
      `两个新对象 a === b → ${a === b}`,
      `同一对象 a === alias → ${a === alias}`,
      '比较对象时，属性一样不代表身份相同。'
    ];
  } else if (mode === 'precision') {
    const sum = 0.1 + 0.2;
    lines = [
      `0.1 + 0.2 → ${sum}`,
      `与 0.3 严格相等 → ${sum === 0.3}`,
      `toFixed(2) → ${JSON.stringify(sum.toFixed(2))}；类型 ${typeof sum.toFixed(2)}`,
      `MAX_SAFE_INTEGER → ${Number.MAX_SAFE_INTEGER}`,
      `9007199254740992 === 9007199254740993 → ${9007199254740992 === 9007199254740993}`,
      '两个大整数字面量在比较之前，已经表示为相同的 Number。'
    ];
  } else {
    const trimmed = text.trim();
    if (!/^[+-]?\d+$/.test(trimmed)) {
      output.textContent = '请输入完整的十进制整数，例如 9007199254740993；不要带 n 或小数点。';
      return;
    }
    const exact = BigInt(trimmed), n = Number(trimmed);
    lines = [
      `直接转 BigInt → ${exact}n`,
      `先转 Number → ${n}；安全整数：${Number.isSafeInteger(n)}`,
      `Number 再转 BigInt → ${BigInt(n)}n`,
      `两条路径相等 → ${BigInt(n) === exact}`,
      `精确加 1n → ${exact + 1n}n`,
      '若 Number 已丢失精度，后续转换无法恢复。'
    ];
  }
  output.textContent = lines.join('\n');
}
scenario.addEventListener('change', update);
input.addEventListener('input', update);
update();
```

:::

输入长度限制为 100 个字符，让实验中的十进制整数转换保持有限范围；这只是演示控件的限制，不是 BigInt 的固定位数上限。实验只执行预设表达式，不会把输入当作代码运行。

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

## 把知识连起来：先问值是什么，再问操作做什么

遇到结果出乎意料时，依次确认：当前值的类型是什么，是否与其他变量共享对象，这个操作是否触发转换，以及数值是否仍在需要的精度范围内。

例如输入框拿到 `'5'`：它是字符串；`+` 可能拼接；显式转 Number 后还要检查是否为空、有限、整数以及是否在业务范围内。类型判断、转换规则、精度检查、业务校验分别解决不同的问题。

下一章 [类型转换与运算符](./javascript-coercion.md) 继续展开运算规则，复杂对象转换则在 [进阶类型转换](./javascript-advanced-coercion.md) 中说明。

参考：[ECMAScript：语言类型与 Number](https://tc39.es/ecma262/2025/)、[MDN：类型体系](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Data_structures)、[安全整数边界](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/MAX_SAFE_INTEGER)、[BigInt](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/BigInt)。
