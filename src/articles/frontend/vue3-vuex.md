---
title: Vuex状态管理：State、Mutation、Action与模块边界
icon: code
---

# Vuex状态管理：State、Mutation、Action与模块边界

多个远亲组件都要读写同一份购物车时，把状态不断向上提、再逐层转发，会让组件树承担本不属于它的协调职责。Store 把共享事实与修改流程放在一个明确的位置。

本文讲 Vuex 4 的既有工程模型。新项目的状态管理通常优先评估 [Pinia](./vue3-pinia.md)，但读懂 Vuex 能帮助维护大量现有项目。

## 一、先区分四种职责

| 概念 | 主要职责 |
| --- | --- |
| state | 当前共享事实 |
| getter | 从共享事实派生结果 |
| mutation | 同步描述一次状态修改 |
| action | 编排异步、调用mutation或其他action |

Vuex 的约定要求通过 mutation 改状态，不意味着普通 JavaScript 从物理上绝不可能改对象。严格模式与调试约束帮助发现违例，团队仍需要维护边界。

## 二、完整的小型Store

```js
// store.js
import { createStore } from 'vuex';
export function createCounterStore() {
  return createStore({
    state: () => ({ count: 0 }),
    getters: { double: state => state.count * 2 },
    mutations: {
      increase(state, step) {
        if (!Number.isInteger(step)) throw new TypeError('step必须是整数');
        state.count += step;
      },
    },
    actions: {
      async increaseLater({ commit }, step) {
        await Promise.resolve();
        commit('increase', step);
        return step;
      },
    },
  });
}
```

```js
import { createApp } from 'vue';
import App from './App.vue';
import { createCounterStore } from './store.js';
createApp(App).use(createCounterStore()).mount('#app');
```

创建函数便于测试与按应用实例隔离。action 返回异步结果，调用者才能可靠等待；如果发出了请求却没 return，`await dispatch()` 可能等不到你以为的内部工作。

## 三、组件读取时要保留连接

```vue
<script setup>
import { computed } from 'vue';
import { useStore } from 'vuex';
const store = useStore();
const count = computed(() => store.state.count);
const double = computed(() => store.getters.double);
async function increase() { await store.dispatch('increaseLater', 2); }
</script>
<template><button type="button" @click="increase">{{ count }} / {{ double }}</button></template>
```

普通解构 `const { count } = store.state` 可能只取出当时的数字。Options API 中 mapState、mapGetters 常用于 computed，mapMutations、mapActions 常用于 methods，辅助函数不是另一份独立 store。

返回函数的 getter，例如按 ID 查条目，内部函数每次调用的查询成本不能简单套用普通属性式 getter 的缓存理解。

## 四、Mutation为什么保持同步

如果一次 mutation 开始以后隔几秒才真正写入，调试工具难以把“这次提交”与状态快照清晰对应。异步流程放在 action，完成后提交同步 mutation。

接口错误应继续传给调用方或进入明确错误状态，不要在 action 里吞掉异常，再让页面误以为加载成功。

## 五、模块化要同时设计命名空间

```js
// rooms模块配置片段
const rooms = {
  namespaced: true,
  state: () => ({ items: [] }),
  getters: { count: state => state.items.length },
  mutations: { replace(state, items) { state.items = items; } },
  actions: {
    async load({ commit }, fetchRooms) {
      const items = await fetchRooms();
      commit('replace', items);
      return items;
    },
  },
};
```

注册到 `modules: { rooms }` 后，可按 `rooms/load` 派发动作。局部 context 的 state 与 rootState 不同，跨根提交时要明确相应 root 选项，不要混用模块局部名字与全局路径。

## 六、不是所有状态都值得全局化

输入框是否展开、某个组件的临时焦点，通常由局部状态持有更合适。跨页面共享的城市与日期可能进入 store，可分享的筛选条件可能进入 URL。

选择位置先看生命周期和共享范围，不能因为已经安装 Vuex 就把整个应用变成一个不断膨胀的大对象。
