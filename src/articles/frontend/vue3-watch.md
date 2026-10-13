---
title: watch与watchEffect：数据变化后的副作用怎样收尾
icon: code
---

# watch与watchEffect：数据变化后的副作用怎样收尾

computed 回答“由当前状态能算出什么”，watch 回答“这个状态变了以后，要执行什么动作”。把两者混用，往往得到循环更新或无法管理的请求。

## 一、先确定监听的是一个值，还是读取这个值的能力

```js
import { reactive, ref, watch } from 'vue';
const keyword = ref('');
const state = reactive({ page: 1 });

watch(keyword, value => console.log('关键词：', value));
watch(() => state.page, value => console.log('页码：', value));
// watch(state.page, ...) 传入的是当前数字，不是可追踪的数据源
```

ref 可以直接作为源；对象属性常用 getter 表达“每次重新读取这里”。多个源可以放在数组中，回调取得对应的新旧值集合。

Options API 中 `watch: { keyword(newValue, oldValue) {} }` 则通过选项名字连接组件属性。不要把选项 API 的属性名写法直接搬成 `watch('keyword', ...)`。

## 二、deep不能替你保存旧对象

```js
import { reactive, watch } from 'vue';
const state = reactive({ user: { name: '小林' } });

watch(() => state.user, (next, previous) => {
  console.log(next === previous);
}, { deep: true });

state.user.name = '小李';
```

内部属性变动时，两个参数可能指向同一个对象，所以比较是 `true`。watch 没有自动给你深拷贝一份修改前的对象。

直接监听 reactive 对象与监听返回对象的 getter，在深度追踪的默认行为上不同。需要监听名称就监听名称，别为了一个字段变化遍历整棵巨大对象。真要保存历史快照，应明确复制策略和保存时机。

## 三、immediate不是“等DOM挂载后立即执行”

`immediate: true` 让回调主动执行初始逻辑，适合首次加载与后续条件变化复用同一流程。但执行时不一定已经挂载 DOM，不能直接假定模板 ref 有值。

默认侦听回调通常早于所属组件本次 DOM 更新完成；要读取更新后的组件 DOM，可以评估 `flush: 'post'`。`flush: 'sync'` 会改变批处理行为，不适合无差别套到频繁变化的数据上。

## 四、请求竞态来自完成顺序，而不是调用顺序

关键词先变 A、后变 B，B 请求可能先回来。若 A 随后覆盖结果，界面就展示旧查询。

```js
import { ref, watch } from 'vue';
const keyword = ref('');
const results = ref([]);
const error = ref('');

watch(keyword, async (value, _oldValue, onCleanup) => {
  const controller = new AbortController();
  let current = true;
  onCleanup(() => { current = false; controller.abort(); });
  error.value = '';
  results.value = [];
  if (!value.trim()) return;
  try {
    const response = await fetch(`/api/search?q=${encodeURIComponent(value)}`, {
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (current) results.value = data.items;
  } catch (cause) {
    if (current && cause.name !== 'AbortError') error.value = cause.message;
  }
});
```

这是组件 setup 中的请求片段。清理既取消可取消的工作，也让旧结果失去提交资格。只取消网络不等于取消所有后续异步加工；只维护一个 loading 布尔值也不能解决过期结果覆盖。

## 五、watchEffect自动收集什么

```js
import { ref, watchEffect } from 'vue';
const title = ref('房间列表');
watchEffect(() => { document.title = title.value; });
```

它主动运行并跟踪同步执行时读取的响应式依赖。异步函数在第一次 `await` 后才访问的值，不要假定会自动成为该次依赖。

watch 让触发源更明确，watchEffect 在依赖与动作天然紧密时更简洁。不是“watchEffect 更高级，所以一律替换 watch”。

## 六、观察一次副作用的清理

::: sandpack#vue3 切换输入，只保留最后一次延迟任务

@file /src/App.vue [active]

```vue
<script setup>
import { ref, watch } from 'vue';
const query = ref('');
const result = ref('等待输入');
watch(query, (value, _old, onCleanup) => {
  result.value = value ? '处理中' : '等待输入';
  if (!value) return;
  const timer = setTimeout(() => { result.value = `结果：${value}`; }, 500);
  onCleanup(() => clearTimeout(timer));
});
</script>
<template>
  <label>关键词 <input id="query" v-model="query"></label>
  <p id="result">{{ result }}</p>
</template>
```

:::

这里用延迟任务模拟副作用，演示清理时机，不伪装成真实网络请求。

## 七、组件结束以后谁停止侦听

在 setup 中同步创建并关联到组件的侦听器，通常会随组件卸载停止；在异步回调里脱离这个时机新建侦听器，就需要明确保留停止函数并管理它的生命周期。

`watch()` 返回的停止函数可以主动调用。停止追踪不等于外部资源都自动消失，回调里创建的资源仍需要相应清理。这是侦听器最容易被忽略的另一半职责。
