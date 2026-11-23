---
title: 类型转换与相等比较：逐步推导而不是背答案
icon: code
---

# 类型转换与相等比较：逐步推导而不是背答案

`Boolean([])`是true，`[] == false`却也是true，这不是“JavaScript觉得空数组既真又假”。两个表达式使用的规则不同：前者做真假转换，后者按宽松相等的类型组合转换。**运算符先决定使用哪套规则，值再按那套规则参与运算。**

只背一串特殊答案，很快就会在稍微变形的表达式前失效。更可靠的办法，是明确原始类型、识别触发的转换操作，再一步步推进。

## 一、先看类型，不先猜输出

JavaScript中，Undefined、Null、Boolean、String、Symbol、Number、BigInt属于原始值类型；Object包含普通对象、数组、函数等。数组的typeof通常是'object'，不表示它和数字、字符串使用同一转换路径。

```js
console.log(typeof [], typeof {}, typeof null); // object object object
console.log(Array.isArray([])); // true
console.log(typeof NaN); // number
```

typeof null是历史行为；NaN是Number类型中的特殊值，不是另一个类型。判断输入前，不能只凭typeof结果给所有“object”走同一段处理。

## 二、布尔转换不会先把对象转成数字

常见假值包括undefined、null、false、+0、-0、0n、NaN和空字符串；其他普通对象都是真值，包括空数组、空对象和包装了false的Boolean对象。浏览器还有document.all的历史特例，不应把它当普通业务数据的模型。

```js
console.log(Boolean([])); // true
console.log(Boolean({})); // true
console.log(Boolean('0')); // true
console.log(Boolean(new Boolean(false))); // true
```

对象的真假转换不会调用其valueOf/toString来猜“内容是否为空”。因此if([])进入分支，不需要先得到空字符串。数组是否为空请看length，接口的字符串开关请按约定解析。

||、&&返回原操作数而不是统一返回布尔值；??只针对null/undefined选择默认值。这些规则会影响业务默认值，但它们不等于==的比较规则。

## 三、数字转换不是前缀解析

```js
console.log(Number('')); // 0
console.log(Number('   ')); // 0
console.log(Number('12px')); // NaN
console.log(parseInt('12px', 10)); // 12
console.log(Number(null), Number(undefined)); // 0 NaN
```

Number尝试解释整段相关输入，parseInt允许从开头提取整数部分。用parseInt校验订单数量，可能把'12件垃圾文本'也接受为12；用Number直接接受空字符串，又可能把“没填写”变成0。

因此边界处理应该先识别缺失，再转换，再检查范围：

```js
function readQuantity(raw) {
  if (typeof raw !== 'string' || raw.trim() === '') throw new Error('请填写数量');
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < 1 || value > 999) {
    throw new Error('数量必须是1到999的安全整数');
  }
  return value;
}
```

如果协议只接受十进制数字字符，还需在转换前验证语法。Number会接受某些指数或进制形式，数值有效不代表输入形式符合业务要求。

## 四、对象需要原始值时，才进入原始值转换

一些运算需要先将对象转成原始值。对象可以提供Symbol.toPrimitive；没有时，普通对象通常根据提示类型尝试valueOf/toString，直到得到原始值。若都不能得到原始值，可能TypeError。

```js
const amount = {
  [Symbol.toPrimitive](hint) {
    console.log(hint);
    return hint === 'string' ? '金额' : 5;
  },
};
console.log(String(amount)); // string提示，得到'金额'
console.log(amount + 1); // default提示，得到6
```

default不是“必定转成字符串”，number也不是“每一步都直接Number(obj)”。Date等对象还存在自己的转换特点。实际开发可以用这些钩子表达少量清晰的值对象行为，但滥用会让运算暗中执行复杂代码。

普通数组的常见转换结果可以这样观察：

```js
console.log(String([])); // ''
console.log(String([1])); // '1'
console.log(String([1, 2])); // '1,2'
console.log(Number([]), Number([1]), Number([1, 2])); // 0 1 NaN
```

这里是普通、未改写转换方法的数组。数组对象先通过相关路径得到字符串，再进入数字转换。不是引擎直接把“数组长度”当作数字。

## 五、加号为何一会拼接一会相加

```js
console.log(1 + '2'); // '12'
console.log(1 + 2 + '3'); // '33'
console.log('1' + 2 + 3); // '123'
console.log([] + 1); // '1'
console.log([] - 1); // -1
```

二元+先执行相关原始值转换；如果出现字符串分支，就进行拼接，否则做相应数值运算。减号没有同一套字符串拼接分支。连续+还要按结合顺序逐步处理，前一步得到的字符串会改变下一步。

业务金额不要靠+替你猜类型。更不要把BigInt与Number直接混用算术；二者代表不同数值域，明确转换还要考虑精度损失。Symbol也不能随意参与数字运算或隐式拼接。

## 六、严格相等也不是深比较

```js
console.log(1 === '1'); // false
console.log({ id: 1 } === { id: 1 }); // false
const user = { id: 1 };
console.log(user === user); // true
console.log(NaN === NaN); // false
console.log(+0 === -0); // true
```

===不做宽松相等中的跨类型转换；同类型对象仍按身份比较，而不是递归比较内容。它也有NaN和有符号零等数值规则，不能理解为“逐字节相同”。

Object.is(NaN,NaN)为true，Object.is(+0,-0)为false。Set/Map常用的相等规则则将NaN视为相同，也不区分+0/-0。不同API的比较约定不完全一致，选择时要说明目的。

## 七、宽松相等是一组分支，不是一句“转数字”

先记住常见路径：

| 类型组合 | 常见处理方向 |
| --- | --- |
| 相同类型 | 按相应类型比较，对象仍比较身份 |
| null与undefined | 特殊匹配为true |
| Number与String | 尝试把字符串转换为数字 |
| 一方Boolean | 将布尔值转为数字后继续比较 |
| 对象与可参与相关比较的原始值 | 先将对象转为原始值后继续 |
| BigInt与其他类型 | 有独立转换与数值比较规则，不能统一强转Number |

这是一张常见路径图，不替代完整算法。例如null == 0是false，不会因为Number(null)是0就强行成功。

### 完整推导[] == false

- \[\] == false
- → 布尔值false转换为Number 0
- \[\] == 0
- → 数组对象转换为原始值，普通空数组得到空字符串
- '' == 0
- → 字符串转换为Number，空字符串得到0
- 0 == 0
- → true

整个过程没有将[]先做Boolean转换，所以它不与Boolean([])的true冲突。

![同一个空数组在真假转换和宽松相等中进入不同路径，宽松相等先将false转换为0，再处理对象与数字的比较](./assets/javascript-advanced/coercion-paths.png)

### 为什么[] == ![]又是true

- \[\] == !\[\]
- → 先计算右侧!\[\]：普通对象是真值，取反为false
- \[\] == false
- → 按前面的路径得到true

左侧是一个对象值，右侧已经变成布尔值。不能看到两边都出现[]，就认为是在比较两个数组。

### 为什么[] == []是false

这是两个不同数组对象之间的比较，走对象身份路径，不会为了==自动将两个对象都转成空字符串。因此宽松相等并不总比严格相等“宽松地比较内容”。

## 八、null、undefined与0的边界

```js
console.log(null == undefined); // true
console.log(null == 0); // false
console.log(null >= 0); // true
console.log(null > 0); // false
```

后两项属于关系比较，不能用==的null特殊规则推导。关系比较还可能在两边都是字符串时按字符串顺序比较，所以'10' < '2'为true，而10 < 2为false。

这说明“先转成数字再看”不是所有运算的通用解释。先识别运算符，才能知道使用哪套抽象操作。

## 九、工程上先统一类型，再比较

接口ID可能是数字或字符串，选择哪一种应由协议决定；超出安全整数范围的ID应从源头作为字符串等形式传输，不能先解析成已失真的Number再String补救。

```js
function normalizeEnabled(value) {
  if (value === true || value === 'true') return true;
  if (value === false || value === 'false') return false;
  throw new TypeError('开关值不符合协议');
}
```

Boolean('false')为true，不适合解释这种接口字段。严格比较的价值在于规范过类型后更易推理，不是把所有==替换成===就完成了数据治理。

对null与undefined都表示缺值的场景，团队可以选择明确的双分支或经过约定的 `value == null`；关键是局部语义清楚，不允许宽松比较成为无边界的自动纠错。

## 十、实验：让不同规则同时显示

::: sandpack#static 同一个值可以进入不同转换路径

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>转换路径</title><style>body{margin:16px;font:16px/1.6 sans-serif}select{font:inherit}output{display:block;white-space:pre-wrap;overflow-wrap:anywhere}</style>
<select id="mode" aria-label="参与转换的值"><option value="array">空数组</option><option value="one">单元素数组</option><option value="string">字符串false</option><option value="null">null</option></select><output id="result"></output>
<script type="module">
function render() {
  const values = { array: [], one: [1], string: 'false', null: null };
  const value = values[document.querySelector('#mode').value];
  document.querySelector('#result').textContent = 'Boolean：' + Boolean(value) + '\nString：' + JSON.stringify(String(value)) + '\nNumber：' + Number(value) + '\n== false：' + (value == false) + '\n=== false：' + (value === false);
}
document.querySelector('#mode').addEventListener('change', render); render();
</script></html>
```

:::

空数组对应Boolean true和宽松相等true；null对应Number 0，但null == false仍为false。观察这些差别，目的是确认规则分支，不是鼓励业务代码依赖隐晦表达式。
