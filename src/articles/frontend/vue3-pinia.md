---
title: Pinia：共享状态、解构与业务动作的组织
icon: code
---

# Pinia：共享状态、解构与业务动作的组织

Pinia 精简了 Vuex 的一些组织形式，但“没有 mutation”不意味着“状态可以随处随意改”。工具减少仪式，业务仍要维护明确的修改入口。

## 一、先安装到应用，再取得Store

```js
// src/main.js
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
createApp(App).use(createPinia()).mount('#app');
```

组件 setup 中调用 useStore，通常可以获得当前应用的 Pinia。应用外或初始化流程里使用时，需要确认实例归属与安装时序；不要在任意模块顶层抢先创建有用户状态的 store。

## 二、Option Store对应清晰的状态与动作

```js
// stores/counter.js
import { defineStore } from 'pinia';
export const useCounterStore = defineStore('article-counter', {
  state: () => ({ count: 0 }),
  getters: { double: state => state.count * 2 },
  actions: {
    increase(step = 1) {
      if (!Number.isInteger(step)) throw new TypeError('step必须是整数');
      this.count += step;
    },
    async increaseLater(step) {
      await Promise.resolve();
      this.increase(step);
      return this.count;
    },
  },
});
```

动作既可以同步也可以异步，不是“Pinia 的 action 默认全是异步”。需要使用 store 的 `this` 时，不写成词法 this 的箭头函数。

## 三、storeToRefs保留哪些连接

```vue
<script setup>
import { storeToRefs } from 'pinia';
import { useCounterStore } from './stores/counter.js';
const store = useCounterStore();
const { count, double } = storeToRefs(store);
const { increase } = store;
</script>
<template><button type="button" @click="increase(2)">{{ count }} / {{ double }}</button></template>
```

state 和 getter 通过 storeToRefs 转为可解构的响应式引用，action 可以按其绑定方式取出使用。直接解构数字状态容易得到快照，不能以“它来自 store”为理由忽略普通取值规则。

## 四、直接修改、patch与action怎样选择

Pinia 允许直接修改状态，也提供 `$patch`。这属于可用能力，不是所有业务都应绕开 action 的建议。

```js
store.$patch({ count: 10 });
store.$patch(state => { state.count += 2; });
```

多个字段代表一次业务操作时，用明确动作表达意图，便于集中验证与测试。与接口有关的加载、错误、过期结果也应一起设计，不只保存成功数据。

## 五、Setup Store为什么要返回状态

```js
import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
export const useCityStore = defineStore('city', () => {
  const selected = ref(null);
  const title = computed(() => selected.value?.name ?? '请选择城市');
  function select(city) { selected.value = city; }
  return { selected, title, select };
});
```

它接近组合函数的组织方式，但属于 store 的状态应按框架约定返回，避免破坏开发工具、插件和服务端渲染的接入。不要把未返回的用户状态当成一个免费的私有持久化区域。

Option Store 有相应的默认 reset 能力；Setup Store 通常需要设计自己的重置动作。登出时还要清理与身份有关的页面缓存、动态路由和订阅，不止把一个 token 清空。

## 六、共享状态不等于浏览器持久化

刷新页面后，内存中的 store 会重新初始化。需要持久化哪些字段、如何校验旧版本数据、何时过期，都应另行设计。把整个 store 原样写进 localStorage，容易带入敏感数据或过期业务状态。

服务端渲染时，不同请求不能共用一份用户状态。按应用/请求创建 Pinia 并采用安全序列化流程，是状态隔离的一部分。

## 七、按业务能力拆Store，而不是按页面复制

城市、搜索条件、身份等可以有自己的 store；首页和详情如果只是共享同一组日期，不应各维护一份再双向 watch 同步。

但服务器数据缓存与全局业务状态也不是一回事。决定数据放哪里之前，先说明它的拥有者、复用范围和失效规则。

## 八、两个组件读到的是同一份状态

::: sandpack#vue3 修改Store，观察两个消费者

@file /package.json

```json
{
  "name": "pinia-demo",
  "version": "1.0.0",
  "private": true,
  "main": "/src/main.js",
  "scripts": { "serve": "vue-cli-service serve", "build": "vue-cli-service build" },
  "dependencies": { "vue": "^3.5.0", "pinia": "^3.0.0", "core-js": "^3.30.2" },
  "devDependencies": { "@vue/cli-service": "^5.0.8", "@vue/cli-plugin-babel": "^5.0.8" }
}
```

@file /src/main.js

```js
import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
createApp(App).use(createPinia()).mount('#app');
```

@file /src/store.js

```js
import { defineStore } from 'pinia';
export const useCounter = defineStore('demo', {
  state: () => ({ count: 0 }),
  getters: { double: state => state.count * 2 },
  actions: { increase() { this.count += 1; } },
});
```

@file /src/Reader.vue

```vue
<script setup>
import { storeToRefs } from 'pinia';
import { useCounter } from './store.js';
const { count, double } = storeToRefs(useCounter());
</script>
<template><p class="reader">数量：{{ count }}；两倍：{{ double }}</p></template>
```

@file /src/App.vue [active]

```vue
<script setup>
import Reader from './Reader.vue';
import { useCounter } from './store.js';
const store = useCounter();
</script>
<template>
  <button id="increase" type="button" @click="store.increase()">增加</button>
  <Reader />
  <Reader />
  <p id="result">Store当前值：{{ store.count }}</p>
</template>
```

:::

交互容器采用其自带的构建环境，依赖声明只用于让示例可运行；实际新项目的工具选型仍按 [工程入口](./vue3-components.md) 的说明处理。
