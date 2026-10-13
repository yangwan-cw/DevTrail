---
title: 现代语法与数据边界
icon: code
---

# 现代语法与数据边界

解构、默认参数、可选链和空值合并，让数据处理更紧凑。但简写的价值是表达原来的规则，不是偷偷改变业务规则。最需要关注的是：缺失、null、0、空字符串和 false，是否应该被当成同一种状态。

## 默认值只处理undefined

```js
function createOptions({ size = 20 } = {}) { return size; }
console.log(createOptions()); // 20
console.log(createOptions({ size: 0 })); // 0
console.log(createOptions({ size: null })); // null
// createOptions(null); // TypeError，参数默认值不会把null转成对象
```

外层 `={}` 处理未传入或 undefined 的配置，内层 `size=20` 处理缺失/undefined 字段。它们是两层不同默认值。默认表达式在需要时求值，不是统一在函数定义时执行一次。

解构同样不会自动做类型校验。`const { size: pageSize = 20 } = data` 是重命名绑定，不是给 data.size 赋值；嵌套解构的中间对象缺失也可能抛错。

## 空值合并不把有效的0覆盖

```js
const options = { delay: 0, label: '' };
console.log(options.delay || 500); // 500
console.log(options.delay ?? 500); // 0
console.log(options.label ?? '默认'); // ''
```

|| 对所有假值提供替代，?? 仅对 null/undefined 提供替代。选择哪个取决于“空”的业务定义。&&=、||=、??= 会按相应条件决定是否赋值，右侧也只在需要时求值，不能将它们当成任意情况下都执行的缩写。

## 可选链只保护指定的空值边界

```js
const user = { profile: null };
console.log(user.profile?.name ?? '未设置'); // 未设置
```

?. 不是忽略一切错误。未声明的根变量仍会出错；存在但不是函数的属性使用 ?.() 仍可能 TypeError；将链中间结果括起来再访问，也可能离开原来的短路范围。默认值应体现正常缺省，不应把服务端结构损坏全部隐藏成“未设置”。

## 展开是复制表层，不是复制行为

```js
const source = { profile: { name: '林' }, enabled: true };
const next = { ...source, enabled: false };
console.log(next.profile === source.profile); // true
```

后写的同名键覆盖前面的值。对象展开读取自有可枚举属性，可能触发 getter，不保留原描述符/原型。数组展开使用迭代协议，不是简单遍历对象所有键。用来组装请求参数时，还应避免把本不应该提交的字段全部展开过去。

## 模板字符串不是HTML净化器

```js
const userName = '<img src=x>';
const text = `欢迎，${userName}`;
// output.textContent = text; // 作为文字展示
```

插值只负责字符串构造，不提供 HTML 转义。标签模板会将模板片段与插值交给一个函数，可以实现特定处理，但安全性来自标签函数的实现与使用上下文，不来自反引号本身。

## 数值和集合转换也要保留含义

```js
const id = 9_007_199_254_740_993n;
console.log(id + 1n); // 9007199254740994n
console.log(['A B', 'C'].flatMap(text => text.split(' '))); // ['A','B','C']
console.log(Object.fromEntries([['size', 20]])); // {size:20}
```

数字分隔符只影响源码可读性，不改变数值精度。BigInt 用于整数范围扩展，不能与 Number 直接混合算术，除法按整数规则截断，JSON 序列化也需要双方约定。将已经失真的 Number 再转 BigInt，不能恢复丢掉的精度。

flatMap 是先映射再展平一层，不是任意深度递归展开。fromEntries 遇到重复键会覆盖，不保留原 Map 的任意对象键身份。replaceAll 用于全量替换，padStart/padEnd 用于补齐显示宽度；它们都不改变原字符串，也不替代结构验证。

## 实验：不同默认策略保留哪些值

::: sandpack#static 对比假值与空值

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>默认值策略</title><style>body{margin:16px;font:16px/1.6 sans-serif}select{font:inherit}output{display:block;white-space:pre-wrap}</style>
<select id="mode" aria-label="输入值"><option value="zero">0</option><option value="empty">空字符串</option><option value="false">false</option><option value="null">null</option><option value="undefined">undefined</option></select><output id="result"></output>
<script type="module">
const values = { zero: 0, empty: '', false: false, null: null, undefined: undefined };
function render() {
  const value = values[document.querySelector('#mode').value];
  document.querySelector('#result').textContent = '原值：' + String(value) + '\n||：' + String(value || '默认') + '\n??：' + String(value ?? '默认');
}
document.querySelector('#mode').addEventListener('change', render); render();
</script></html>
```

:::
