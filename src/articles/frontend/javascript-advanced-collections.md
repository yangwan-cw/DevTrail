---
title: SetMap与弱引用集合
icon: code
---

# SetMap与弱引用集合

对象适合表达有固定字段的业务记录，数组适合有序列表；但当需求变成“值是否出现过”“用对象身份作为键”，继续拼接字符串和遍历数组会增加复杂度。Set 与 Map 让数据结构直接对应问题。

## Set表达唯一值，而不是按内容去重

```js
console.log([...new Set([1, 1, 2, NaN, NaN])]); // [1,2,NaN]
const first = { id: 1 }, second = { id: 1 };
console.log(new Set([first, second]).size); // 2
```

对象按身份区分，两个字段相同的对象仍不同。集合使用的相等规则还让 NaN 与 NaN 视为相同，+0/-0 也不区分。不要用 Set 直接实现“按用户ID去重”后就以为重复对象已消失。

```js
function uniqueById(rows) {
  const seen = new Set();
  return rows.filter(row => {
    if (seen.has(row.id)) return false;
    seen.add(row.id);
    return true;
  });
}
```

这是保留首次出现的策略，ID 的类型和有效性需先规范化。数字 1 和字符串 '1' 是不同值；缺失 ID 也不应该毫无说明地当成同一个合法用户。

## Map让键与记录字段分离

```js
const tasks = new Map();
const owner = { name: '林' };
tasks.set(owner, ['任务A']);
console.log(tasks.get(owner)); // ['任务A']
console.log(tasks.get({ name: '林' })); // undefined
```

Map 的键可以是对象，保留身份，不会像普通对象字符串键那样自动变成 '[object Object]'。size、has、get、set、delete 表达映射操作；`map.key=value` 只是给 Map 对象加普通属性，不是在插入映射条目。

get 返回 undefined 不能单独区分“不存在”与“明确存了 undefined”，需要 has。Map 维护插入顺序，但覆盖既有键不等于重新排到最后。它是语言级映射结构，不应承诺所有操作在所有实现里都精确 O(1)。

## Symbol解决键冲突，不提供保密

```js
const internal = Symbol('internal');
const another = Symbol('internal');
console.log(internal === another); // false
const item = { [internal]: 1 };
console.log(Object.getOwnPropertySymbols(item)[0] === internal); // true
```

描述相同不意味着 Symbol 值相同；Symbol.for 使用共享注册表，是另一套复用规则。Symbol 键不在 Object.keys 中，但可被相应反射 API 观察，不能作为秘密字段。Symbol.iterator 则是语言约定的协议入口，不是随便取的私有名字。

## WeakMap适合附加元数据

```js
const metadata = new WeakMap();
function mark(element, info) { metadata.set(element, info); }
function read(element) { return metadata.get(element); }
```

当键对象不再有其他必要的强引用时，弱映射不会仅因键条目而阻止其回收。适合给 DOM 或对象附加状态，又不想把元数据直接写进对象。不是“放进 WeakMap 就立刻回收”，若外部数组、监听器或变量仍持有对象，它仍可能存活。

WeakMap/WeakSet 不提供普通集合那样的枚举和 size，因为成员存活受不可预测回收影响。常见键/成员是对象；支持相应规范能力的环境还允许非注册 Symbol，不要将“弱集合只允许对象”当成跨所有版本的完整结论。实际项目应按目标环境选用，不必为此改变对象元数据这一常见用法。

## 弱引用不替代业务清理

WeakRef 的 deref 可能拿不到对象；FinalizationRegistry 的回调时间不可预测，也不保证按业务需要执行。必须及时取消的定时器、订阅和请求仍要显式清理。弱集合解决引用持有的一部分问题，不解决无限增长的字符串键缓存或所有资源管理问题。

## 实验：身份唯一与业务ID唯一

::: sandpack#static 两种去重策略

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>集合身份</title><style>body{margin:16px;font:16px/1.6 sans-serif}button{font:inherit}output{display:block;white-space:pre-wrap}</style>
<button id="run" type="button">比较去重</button><output id="result"></output>
<script type="module">
function run() {
  const first = { id: 1 }, second = { id: 1 };
  const rows = [first, second, first];
  const seen = new Set();
  const byId = rows.filter(row => { if (seen.has(row.id)) return false; seen.add(row.id); return true; });
  document.querySelector('#result').textContent = '原始：' + rows.length + '\n对象身份去重：' + new Set(rows).size + '\n业务ID去重：' + byId.length;
}
document.querySelector('#run').addEventListener('click', run); run();
</script></html>
```

:::
