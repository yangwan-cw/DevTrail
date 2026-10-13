---
title: 动态组件、KeepAlive与异步加载：三种不同的复用
icon: code
---

# 动态组件、KeepAlive与异步加载：三种不同的复用

动态组件决定“此处显示谁”，KeepAlive 决定“切走时是否保留实例”，异步加载决定“代码何时获取”。三者可以协作，但不能用一个概念解释全部行为。

## 一、动态组件不自动缓存局部状态

```vue
<template>
  <component :is="currentView" />
</template>
```

currentView 可以是已导入的组件定义等受支持值。普通切换会涉及旧实例卸载与新实例创建，输入、局部计数等可能重新初始化。

## 二、直接观察缓存效果

::: sandpack#vue3 切走再回来，状态是否还在

@file /src/CounterView.vue

```vue
<script setup>
import { ref } from 'vue';
const count = ref(0);
</script>
<template>
  <button id="increase" type="button" @click="count++">加一</button>
  <p id="result">计数：{{ count }}</p>
</template>
```

@file /src/OtherView.vue

```vue
<template><p id="other">另一个页面</p></template>
```

@file /src/App.vue [active]

```vue
<script setup>
import { ref } from 'vue';
import CounterView from './CounterView.vue';
import OtherView from './OtherView.vue';
const current = ref('counter');
const cached = ref(true);
</script>
<template>
  <label><input id="cached" v-model="cached" type="checkbox">保留实例</label>
  <button id="counter-view" type="button" @click="current = 'counter'">计数页</button>
  <button id="other-view" type="button" @click="current = 'other'">其他页</button>
  <KeepAlive v-if="cached" :max="2">
    <component :is="current === 'counter' ? CounterView : OtherView" />
  </KeepAlive>
  <component v-else :is="current === 'counter' ? CounterView : OtherView" />
</template>
```

:::

开启缓存时增加计数，切走再返回，计数保留。切换“保留实例”开关会改变容器结构，从而重建这一部分，适合重新开始实验。

## 三、缓存不等于页面暂停运行

实例失活不一定卸载，定时器与外部订阅也不会因为节点暂时离开显示位置就自动暂停。需要在 `onDeactivated` 暂停的资源，不应只依赖 `onUnmounted` 清理。

```js
import { onActivated, onDeactivated, onUnmounted } from 'vue';
let timer;
function stop() { clearInterval(timer); timer = undefined; }
onActivated(() => {
  stop();
  timer = setInterval(() => console.log('可见页面检查'), 1000);
});
onDeactivated(stop);
onUnmounted(stop);
```

启动前先停掉旧任务，避免重复激活叠加。缓存被淘汰、容器被销毁时仍需要正确处理最终卸载。

## 四、include匹配的是组件名称，不是路由路径

通过 `include/exclude` 控制哪些组件参与缓存，通过 max 限制缓存实例数。文件名推断出的组件名与手动 name 要保持可理解，别拿 `/home` 路径去匹配组件名 `HomeView`。

给详情页每个 ID 都设置不同 key，可能产生多份缓存实例；不设置不同 key 又可能复用实例并需要监听参数变化。缓存策略必须考虑业务身份、内存和数据新鲜度。

## 五、异步组件解决代码获取，不保存业务状态

```js
import { defineAsyncComponent } from 'vue';
const DetailPanel = defineAsyncComponent(() => import('./DetailPanel.vue'));
```

定义的应是加载函数，不是随便把一个 Promise 当作组件。生产构建可能为动态导入生成分块，实际加载由依赖图和构建策略决定；开发 Network 的文件数量不等于生产 chunk 结构。

可为异步组件配置 loadingComponent、errorComponent、delay、timeout 等处理加载体验，但代码加载超时与业务接口返回错误是两层问题。

## 六、路由懒加载还有自己的接口

路由记录一般直接使用 `component: () => import('./views/Home.vue')`，不必机械包成 defineAsyncComponent。路由负责页面组件加载，普通异步组件负责页面内部的延迟组件。

KeepAlive、接口缓存、浏览器HTTP缓存分别保存实例、数据或响应。排查“为什么还是旧内容”时，先确定旧状态到底来自哪一层。
