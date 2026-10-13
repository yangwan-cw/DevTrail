---
title: Transition与TransitionGroup：进入、离开和移动如何协调
icon: code
---

# Transition与TransitionGroup：进入、离开和移动如何协调

`v-if=false` 通常意味着移除节点，但若要先淡出再移除，就需要协调节点生命周期与动画完成时机。Transition 处理的是这段协调，不是自己凭空生成所有动画样式。

## 一、进入与离开是两个阶段集合

以 `name="fade"` 为例：

| 阶段 | 相关类 |
| --- | --- |
| 进入起点 | fade-enter-from |
| 进入过程 | fade-enter-active |
| 进入终点 | fade-enter-to |
| 离开起点 | fade-leave-from |
| 离开过程 | fade-leave-active |
| 离开终点 | fade-leave-to |

起点和终点表达状态，active 表达过渡如何进行。离开期间节点可以暂时还在 DOM 中，等过渡完成再处理移除；不能在切换当下看到节点仍存在就认为 v-if 失效。

## 二、完整的淡入淡出与列表移动

::: sandpack#vue3 观察离开节点与列表顺序

@file /src/App.vue [active]

```vue
<script setup>
import { ref } from 'vue';
const visible = ref(true);
const items = ref([{ id: 1, title: 'A' }, { id: 2, title: 'B' }, { id: 3, title: 'C' }]);
</script>
<template>
  <button id="toggle" type="button" @click="visible = !visible">切换说明</button>
  <Transition name="fade">
    <p v-if="visible" id="notice">这段内容先淡出，再移除。</p>
  </Transition>
  <button id="reverse" type="button" @click="items.reverse()">倒序</button>
  <TransitionGroup name="rows" tag="ul">
    <li v-for="item in items" :key="item.id">{{ item.title }}</li>
  </TransitionGroup>
  <p id="result">显示：{{ visible }}；顺序：{{ items.map(item => item.title).join(',') }}</p>
</template>
<style scoped>
.fade-enter-active, .fade-leave-active { transition: opacity 0.3s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
.rows-move { transition: transform 0.3s ease; }
@media (prefers-reduced-motion: reduce) {
  .fade-enter-active, .fade-leave-active, .rows-move { transition-duration: 0.01s; }
}
</style>
```

:::

减少动态效果偏好的用户不必承受同样时长的动画。动画是反馈，不应成为完成操作的额外门槛。

## 三、切换两块内容时，谁先离开

默认进入和离开可以同时进行；`mode="out-in"` 先完成离开再进入，`in-out` 则表达另一种协调顺序。不同元素或同类型内容切换时，必要的 key 用来区分身份，不能一边要求复用同一节点，一边又期待完整的离开重建效果。

`appear` 控制初次出现是否也参与相应进入效果，不等于之后每次都重新创建实例。

## 四、CSS animation也能接入，但完成条件要明确

只使用 transition 或 animation 时，框架能按相应规则判断完成；两者并存或内部有更长的嵌套动画时，需要评估 type、duration 或显式钩子来表达真实结束条件。

不要把随手写的固定延时当成可靠同步机制。用户降低动态效果、样式被覆盖、某段动画取消，都可能改变实际过程。

## 五、TransitionGroup需要稳定身份

列表移动动画需要知道哪个节点从旧位置到了新位置。索引 key 在重排时表达的是位置身份，不是业务项身份，会破坏预期的移动关系。

进入、离开和移动是不同效果；`rows-move` 主要表达位置变化。移除项时若采用绝对定位配合其他项移动，还需正确的容器定位与尺寸约束，不能只复制一个 position 声明。

## 六、性能仍然由浏览器渲染规则约束

Vue 负责生命周期与类名协调，动画属性的成本仍取决于布局、绘制和合成。优先选择适合目标效果的属性，避免无差别 `transition: all`，并在真实设备上观察。

过渡节点保留期间，也要考虑焦点与交互是否应继续存在。好看的离开动画，不应该让隐藏中的控件继续意外接收用户操作。
