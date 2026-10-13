---
title: computed：派生状态、缓存与可写计算属性
icon: code
---

# computed：派生状态、缓存与可写计算属性

总价可以由商品和数量算出时，为什么还要单独维护一份 `total`，再到处提醒自己更新它？计算属性首先解决的是**派生数据的一致性**，缓存则是它的重要机制。

## 一、别让可以计算的结果变成第二份事实

```js
import { computed, ref } from 'vue';
const price = ref(12);
const count = ref(3);
const total = computed(() => price.value * count.value);
console.log(total.value); // 36
```

无论哪个操作改变价格或数量，读取总价都会基于当前依赖得到结果。不需要为按钮、接口回填、重置表单分别写一遍“更新总价”。

Options API 中也可以声明 `computed: { total() { return this.price * this.count; } }`；模板中使用 `total`，不是 `total()`。

## 二、缓存缓存的是什么

```js
import { computed, ref } from 'vue';
const count = ref(1);
let runs = 0;
const double = computed(() => { runs += 1; return count.value * 2; });
console.log(double.value, double.value, runs); // 2 2 1
count.value = 2;
console.log(double.value, runs);              // 4 2
```

这里的普通变量 `runs` 只用于实验。getter 读取响应式依赖，结果可被复用；相关依赖变化后，下次需要结果时再重新计算。无关状态改变不等于所有计算属性都必须重新求值。

不要把缓存理解为“每个参数存一份”。计算属性通常描述一份当前派生值，不是接收任意参数的记忆化函数。需要按参数执行的操作，可以用方法或明确的缓存结构。

## 三、为什么computed里不能发请求

渲染可能多次读取派生值，也可能暂时不读取。把请求、修改状态、操作 DOM 放进 getter，就让副作用时机依赖渲染和缓存，难以预测。

`computed(async () => ...)` 得到的通常是 Promise，不会自动为你管理请求取消、错误、加载态和过期结果。请求由 watch 或业务动作管理，结果存在状态中，再用 computed 派生展示信息。

## 四、读取不到响应式依赖，就没有自动更新时间

```js
import { computed } from 'vue';
const now = computed(() => Date.now());
```

`Date.now()` 本身不是响应式数据。时间流逝不会自动使这份缓存失效。时钟需要由定时器更新一个响应式时间源，并在组件结束时清理定时器。

## 五、排序别悄悄修改源数据

```js
import { computed, ref } from 'vue';
const books = ref([{ id: 1, price: 30 }, { id: 2, price: 10 }]);
const sortedBooks = computed(() => [...books.value].sort((a, b) => a.price - b.price));
```

先复制数组再排序。直接 `books.value.sort()` 会在计算过程中修改源状态，让“读取结果”夹带“改变事实”，可能干扰其他依赖原顺序的界面。

## 六、可写计算属性的setter负责翻译写入

```js
import { computed, ref } from 'vue';
const firstName = ref('林');
const lastName = ref('小明');
const fullName = computed({
  get: () => `${firstName.value} ${lastName.value}`,
  set(value) {
    const [first = '', ...rest] = value.trim().split(/\s+/);
    firstName.value = first;
    lastName.value = rest.join(' ');
  },
});
fullName.value = '李 小红';
```

setter 没有把只读缓存改成独立数据源，而是把写入意图转换成底层状态修改。拆分姓名只适合此处的固定规则，真实姓名不能一概按空格分割。

## 七、运行一个只维护源状态的例子

::: sandpack#vue3 修改源数据，观察派生总价

@file /src/App.vue [active]

```vue
<script setup>
import { computed, ref } from 'vue';
const count = ref(3);
const unitPrice = 1200;
const total = computed(() => unitPrice * count.value);
</script>
<template>
  <p>单价：12元</p>
  <button id="decrease" type="button" :disabled="count <= 1" @click="count--">减少</button>
  <span id="count">{{ count }}</span>
  <button id="increase" type="button" @click="count++">增加</button>
  <p id="result">总价：{{ (total / 100).toFixed(2) }}元</p>
</template>
```

:::

金额用整数分表示，展示时再格式化。computed 负责派生总价，不负责替代金额精度、业务上限和服务端最终校验。
