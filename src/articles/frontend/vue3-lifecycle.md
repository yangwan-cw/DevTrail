---
title: 生命周期与模板Ref：在正确时机访问和释放资源
icon: code
---

# 生命周期与模板Ref：在正确时机访问和释放资源

“组件创建了”和“输入框已经挂到页面上”不是同一时刻。生命周期让我们把初始化、DOM 接入和资源回收放到合适阶段，而不是靠延迟几百毫秒碰运气。

## 一、先按资源需要的条件选择时机

| 需求 | 合适的关注点 |
| --- | --- |
| 建立本地响应式状态 | setup或相应初始化阶段 |
| 读取组件已挂载的DOM | onMounted |
| 等待某次状态修改对应的DOM更新 | nextTick或合适的更新后时机 |
| 清理监听、计时器、第三方实例 | onUnmounted等回收阶段 |
| 缓存页面暂时离开或重新进入 | onDeactivated、onActivated |

发请求如果不依赖 DOM，不一定必须等 mounted。页面数据从哪一层启动，要结合路由、缓存、服务端渲染等设计。

## 二、模板Ref在节点不存在时就是空的

```vue
<script setup>
import { onMounted, ref } from 'vue';
const input = ref(null);
onMounted(() => { input.value?.focus(); });
</script>
<template><input ref="input"></template>
```

ref 既可存响应式值，也可连接模板节点，两种用途别混淆。初次挂载前、被 `v-if` 移除后，都要允许模板 ref 为空。

`onMounted` 不保证异步子组件、图片和外部字体全部准备好，更不保证页面已经完成最终绘制。资源有自己的完成事件，不要把 mounted 当成所有等待条件的替代品。

## 三、状态改变后立刻访问新节点为什么失败

::: sandpack#vue3 显示输入框以后再聚焦

@file /src/App.vue [active]

```vue
<script setup>
import { nextTick, ref } from 'vue';
const editing = ref(false);
const input = ref(null);
const result = ref('尚未编辑');
async function edit() {
  editing.value = true;
  const before = !!input.value;
  await nextTick();
  input.value?.focus();
  result.value = `更新前节点存在：${before}；更新后：${!!input.value}`;
}
</script>
<template>
  <button id="edit" type="button" @click="edit">编辑</button>
  <input v-if="editing" id="editor" ref="input" aria-label="编辑内容">
  <p id="result">{{ result }}</p>
</template>
```

:::

第一次点击时，赋值先发生，DOM 更新在调度过程中完成。`nextTick` 等待相关 Vue 更新，不是“保证下一帧像素已经显示”。不要用 `setTimeout(..., 100)` 代替对正确时机的等待。

## 四、子组件实例不是任意读取内部状态的后门

```vue
<!-- FocusInput.vue -->
<script setup>
import { ref } from 'vue';
const element = ref(null);
function focus() { element.value?.focus(); }
defineExpose({ focus });
</script>
<template><input ref="element"></template>
```

父组件通过模板 ref 调用公开的 `focus()`，比直接摸到子组件内部 DOM 层级更稳定。`script setup` 组件应通过明确公开能力建立实例接口；普通数据通信仍优先 props 和事件。

## 五、建立资源时同时写下回收动作

```js
import { onMounted, onUnmounted } from 'vue';
let timer;
const onResize = () => console.log(window.innerWidth);
onMounted(() => {
  window.addEventListener('resize', onResize);
  timer = setInterval(() => console.log('检查'), 1000);
});
onUnmounted(() => {
  window.removeEventListener('resize', onResize);
  clearInterval(timer);
});
```

卸载组件不会自动清除你给 window 注册的每一个监听，也不会自动销毁所有第三方库实例。事件函数要保留同一引用，实例销毁调用要遵守对应 SDK 接口。

## 六、更新钩子不适合无条件修改自身状态

`onUpdated` 可以观察组件完成 DOM 更新，但在里面无条件修改会导致更新循环。需要对指定状态做副作用，先考虑 watch；需要派生值，先考虑 computed。

生命周期注册通常在 setup 的同步执行中完成，便于关联当前组件。把注册动作放进不受控的异步回调，会失去可靠的归属与清理关系。
