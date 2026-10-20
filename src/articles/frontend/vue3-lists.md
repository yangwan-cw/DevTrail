---
title: 列表与key：让状态跟随数据而不是位置
icon: code
---

# 列表与key：让状态跟随数据而不是位置

`v-for` 解决重复生成结构，`key` 解决更新时“谁还是原来那个”。列表能显示出来，不代表删改和排序时状态也正确。

## 一、先认识遍历的基本输入

```vue
<template>
  <ul>
    <li v-for="(book, index) in books" :key="book.id">
      {{ index + 1 }}. {{ book.title }}
    </li>
  </ul>
  <p v-for="(value, key) in profile" :key="key">{{ key }}：{{ value }}</p>
</template>
```

数组的第二个参数是位置索引；对象遍历可以取得值、键及位置。数字范围循环是另一种语义，不要把范围数字当成业务 ID。

多个兄弟节点对应同一项时，把 key 放在 `v-for` 的 `template` 上：

```vue
<template>
  <template v-for="book in books" :key="book.id">
    <h3>{{ book.title }}</h3>
    <p>{{ book.description }}</p>
  </template>
</template>
```

## 二、索引为什么不是可靠的身份

原列表 `[A, B, C]` 删除 A 后变成 `[B, C]`。若 key 是索引，旧的 `0` 与新的 `0` 被看作同一位置身份，原来 A 的节点或组件状态可能被拿来展示 B。

文本属性可能更新了，但未受控输入、焦点或子组件本地状态还留在被复用的实例中，于是出现“标题是 B，输入却是 A 的内容”。

![稳定身份连接旧项与新项；位置索引会在删除后指向不同业务对象](./assets/vue3/key-identity.png)

## 三、直接观察节点复用

::: sandpack#vue3 排序后输入内容跟着谁

@file /src/App.vue [active]

```vue
<script setup>
import { ref } from 'vue';
const rows = ref([{ id: 'a', title: 'A任务' }, { id: 'b', title: 'B任务' }]);
const mode = ref('id');
</script>
<template>
  <label>身份方式
    <select id="mode" v-model="mode">
      <option value="id">业务ID</option>
      <option value="index">位置索引</option>
    </select>
  </label>
  <button id="reverse" type="button" @click="rows.reverse()">倒序</button>
  <ul :key="mode">
    <li v-for="(row, index) in rows" :key="mode === 'id' ? row.id : index">
      <span>{{ row.title }}</span>
      <input :aria-label="row.title" placeholder="输入备注">
    </li>
  </ul>
  <p id="result">当前顺序：{{ rows.map(row => row.id).join(',') }}</p>
</template>
```

:::

先给 A 输入备注，再倒序。业务 ID 模式下，备注随 A 的节点移动；索引模式下，位置 0 的输入状态留在位置 0，却已经配上 B 的标题。切换模式会重建整组节点，便于重新实验。

## 四、key必须稳定且在同级唯一

优先使用已有的稳定业务 ID。不能在每次渲染时调用 `Math.random()` 生成 key，否则每次都像换了一批对象，难以复用节点和实例。

key 不是全应用必须唯一，而是在相关同级列表中区分身份。两个业务记录用了同一个 key，框架就无法可靠判断对应关系。

没有内部状态、不重排的简单静态列表，索引未必立刻出错；但新增需求很容易打破前提。能拿到业务身份时，不要无故丢弃它。

## 五、不要把过滤藏在同一元素的v-if里

Vue 3 中同一元素上 `v-if` 的优先级高于 `v-for`，条件里可能还访问不到循环变量。更清晰的方式是先计算可见列表：

```js
import { computed, ref } from 'vue';
const books = ref([{ id: 1, title: 'Vue', active: true }]);
const visibleBooks = computed(() => books.value.filter(book => book.active));
```

然后对 `visibleBooks` 遍历。派生列表与源数据分开，条件更易测试。

## 六、数组变了，身份不必变

`push`、`splice` 等变更方法和替换整个响应式数组，都可以产生更新。`filter()` 不会原地修改源数组，需要把返回值赋回状态或作为计算属性结果。

新数组也可能包含相同 ID 的业务项，框架仍可根据 key 尝试复用。不要把“引用是新数组”理解成“所有 DOM 一定重建”，也不要认为虚拟 DOM 比任何手写 DOM 都快。它提供的是一套一致的描述和更新机制。
