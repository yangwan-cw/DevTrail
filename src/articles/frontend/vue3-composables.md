---
title: Composition API与组合函数：复用逻辑，也复用清理
icon: code
---

# Composition API与组合函数：复用逻辑，也复用清理

Options API 按 data、methods、computed、watch 分类代码；Composition API 可以把一个功能的状态、行为和清理放在一起。它解决的是逻辑组织与复用，不是把所有代码塞进一个更大的 setup。

## 一、setup与script setup不是普通模块顶层的同义词

```vue
<script>
import { ref } from 'vue';
export default {
  setup() {
    const count = ref(0);
    const increase = () => { count.value += 1; };
    return { count, increase };
  },
};
</script>
<template><button type="button" @click="increase">{{ count }}</button></template>
```

普通 setup 返回需要提供给模板的内容；`script setup` 由编译器简化这层连接。它的实例相关逻辑在实例创建时执行，不是整个应用只执行一次。

setup 中不通过 `this` 访问 Options API 实例。defineProps、defineEmits、defineExpose 等则是相应编译宏，不是可以在任意普通 `.js` 文件中直接调用的全局运行时函数。

## 二、先抽取一个真正独立的状态单元

::: sandpack#vue3 同一个组合函数，两份独立状态

@file /src/useCounter.js

```js
import { computed, ref } from 'vue';
export function useCounter(initial = 0) {
  const count = ref(initial);
  const double = computed(() => count.value * 2);
  const increase = () => { count.value += 1; };
  const reset = () => { count.value = initial; };
  return { count, double, increase, reset };
}
```

@file /src/App.vue [active]

```vue
<script setup>
import { useCounter } from './useCounter.js';
const { count: first, increase: increaseFirst } = useCounter(0);
const { count: second, increase: increaseSecond } = useCounter(10);
</script>
<template>
  <button id="first" type="button" @click="increaseFirst">增加A</button>
  <button id="second" type="button" @click="increaseSecond">增加B</button>
  <p id="result">A：{{ first }}；B：{{ second }}</p>
</template>
```

:::

ref 在函数内部创建，所以两次调用各有一份。若把 ref 移到模块顶层，就会变成该模块实例范围内共享的状态，语义已经不同。

## 三、返回ref让调用方能安全重命名和解构

返回 `{ count, double, increase }` 时，count 和 double 本身是 ref，解构没有复制出当时的数字。若返回 reactive 对象并直接解构基本类型属性，可能失去连接，见 [响应式连接](./vue3-reactivity.md)。

组合函数提供的是能力，接口要能说明哪些值只读、哪些动作可调用。不要为方便把外部任意对象引用也一并暴露。

## 四、useScroll必须包含移除监听

```js
// useScroll.js；在组件setup中调用
import { onMounted, onUnmounted, readonly, ref } from 'vue';
export function useScroll() {
  const y = ref(0);
  const update = () => { y.value = window.scrollY; };
  onMounted(() => {
    update();
    window.addEventListener('scroll', update, { passive: true });
  });
  onUnmounted(() => window.removeEventListener('scroll', update));
  return { y: readonly(y) };
}
```

初次读取不能只等第一次滚动，否则页面恢复到旧位置时状态可能仍是 0。这个函数监听 window；若真正滚动的是内部容器，需要把目标设计成输入，而不是继续读取 window。

## 五、全局副作用需要所有权约定

`useTitle` 可以监听一个 ref 并写 document.title，但多个组件同时写标题时，最后写入者覆盖前者。若卸载时无条件恢复旧标题，又可能盖掉新页面刚设置的标题。

因此先规定由路由页面或单一协调层持有标题写入权，再设计恢复策略。把副作用包进一个 `use` 函数，不会自动消除多方竞争。

## 六、Mixin为什么逐渐变得难追踪

Mixin 可以复用 Options 选项，但字段来源隐含、同名冲突和跨 mixin 依赖会增加维护成本。组合函数通过明确导入、参数和返回值展示依赖，重命名也更直观。

旧项目的 mixin 不必为了追求形式全部重写。新增或改动复杂功能时，按实际收益逐步迁移，并保留行为测试。

## 七、抽取前检查是否形成完整职责

一个合格的组合函数应能说明：输入是什么、状态由谁创建、是否共享、何时启动副作用、谁负责停止。只有“把几十行挪到另一个文件”而没有这些答案，不算完成逻辑封装。
