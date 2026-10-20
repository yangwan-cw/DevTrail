---
title: JavaScript分支循环与算法思维
icon: code
---

# JavaScript分支循环与算法思维

语法决定代码怎样跳转，业务规则决定为什么要跳转。分支与循环的质量，取决于边界是否明确、状态是否更新、执行是否能够结束。

## 分支解决不同条件下做不同事

```js
function describeScore(score) {
  if (score >= 90) return '优秀';
  if (score >= 60) return '合格';
  return '待提高';
}
```

条件顺序会影响结果。若先判断 score >= 60，再判断 >= 90，90 分会提前落进“合格”。先覆盖更具体的范围，再处理更广泛的情况。

缺失或非法输入也属于规则的一部分。不要让 Number('') 转换出的 0，在没有判断输入状态的情况下变成真实成绩。

## if、三元与 switch 怎样选

if 适合范围和组合条件；三元适合产生一个简短的二选一结果；switch 适合围绕一个值匹配离散分支。

```js
const label = 3 > 0 ? '有库存' : '缺货';
```

不要为缩短行数嵌套很多层三元。switch 中 case 的匹配不是任意隐式类型转换，数字 1 与字符串 "1" 不应当成相同输入。没有 break 或 return 时可能继续执行后面的分支，必须确认这是设计还是遗漏。

## for 循环有明确的执行顺序

初始化一次 → 检查条件 → 执行循环体 → 更新 → 再检查条件。

```js
let total = 0;
for (let index = 1; index <= 3; index += 1) {
  total += index;
}
console.log(total); // 6
```

total 表达“已经处理部分的累计结果”，index 表达下一步位置。循环结束后结果为什么正确，可以用这个不变关系推导，而不只是把代码跑一遍。

## 最容易出错的是边界和推进

处理数组索引通常是 0 到 length - 1，因此条件常写 index < length。计算 1 到 n 的和，则常需要 index <= n。两者不能只背一个小于号模板。

while 适合次数由条件决定的过程；do...while 至少执行一次。无论哪种循环，状态必须朝终止条件推进，不能写出永远不改变的条件。

```js
let value = 123;
let digits = 0;
do {
  digits += 1;
  value = Math.floor(value / 10);
} while (value > 0);
```

此例限定非负整数，0 也计为一位。负数、小数或无穷值不能在没有重新定义规则时直接套用。

## break 与 continue 改变哪一步

break 结束对应循环，continue 跳过当前轮的剩余循环体。for 的 continue 之后仍会进入更新表达式；while 若把更新写在容易被跳过的位置，就可能不再推进。

嵌套循环中，普通 break 只结束最近的对应循环。不要以为它自动停止所有外层过程。

## 为什么要关注嵌套次数

一个扫描 n 项的循环通常执行约 n 次；两个各扫描 n 项的嵌套循环可能达到 n² 级别。九九乘法表这种小规模练习容易理解，但真实数据增加后要重新评估。

“代码只有两行”不代表工作量很小。先估计输入规模，再决定是否需要减少重复扫描或提前结束。

## 随机范围要先算清

```js
const target = Math.floor(Math.random() * 100) + 1;
```

Math.random 的范围包括 0、不包括 1。乘 100、向下取整后得到 0～99，再加 1 得到 1～100。这适合一般交互练习，不是安全随机数方案。

### 实验：循环边界不同，累计结果不同

::: sandpack#static 小于与小于等于的边界

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>循环边界实验</title><style>body{margin:16px;font:16px/1.6 sans-serif}input{max-width:100%;font:inherit}output{display:block;white-space:pre-wrap;margin-top:12px}</style>
<label>n <input id="value" type="number" min="0" max="1000" value="3"></label><output id="result"></output>
<script type="module">
const input = document.querySelector('#value');
function update() {
  const n = Number(input.value);
  if (input.value === '' || !Number.isInteger(n) || n < 0 || n > 1000) {
    document.querySelector('#result').textContent = '请输入0到1000的整数'; return;
  }
  let exclusive = 0, inclusive = 0;
  for (let i = 1; i < n; i += 1) exclusive += i;
  for (let i = 1; i <= n; i += 1) inclusive += i;
  document.querySelector('#result').textContent = `i < n：${exclusive}\ni <= n：${inclusive}`;
}
input.addEventListener('input', update);
update();
</script></html>
```

:::

n=3 时分别为 3 与 6；n=0 时两者都不进入循环。先写出准备处理的值域，再选择条件，避免靠反复改小于号猜答案。

## 实际开发如何落地

将条件表达成可读的业务判断，将循环状态表达成索引、累计量或剩余任务。至少测试空输入、单项、临界值与非法值；这些边界比普通中间值更容易暴露错误。
