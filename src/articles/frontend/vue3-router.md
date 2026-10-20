---
title: Vue Router：URL怎样成为界面状态
icon: code
---

# Vue Router：URL怎样成为界面状态

仅把 `currentPage` 从 home 改成 detail，也能切换组件，但地址栏、刷新、书签和返回键并不知道变化。路由把可导航状态映射到 URL，让界面不只存在于当前内存中。

## 一、前端路由与服务端路由处理的位置不同

服务端路由根据请求路径返回资源或内容；前端路由在当前应用内匹配地址并更新组件。首次打开和刷新仍会请求服务器，前端路由不能让服务器凭空认识所有业务路径。

| 模式 | 地址示意 | 部署关注点 |
| --- | --- | --- |
| Hash | `/#/rooms/12` | hash部分通常不作为HTTP路径发送 |
| History | `/rooms/12` | 服务器需要按应用规则处理深层页面请求 |

History API 改变地址不等于主动发起整页导航，也不等于自带框架路由匹配；Vue Router 将这些能力组织起来。

## 二、先建立最小路由表

```js
// src/router/index.js
import { createRouter, createWebHistory } from 'vue-router';
export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', redirect: '/rooms' },
    { path: '/rooms', name: 'rooms', component: () => import('../views/Rooms.vue') },
    { path: '/rooms/:id', name: 'room', component: () => import('../views/RoomDetail.vue'), props: true },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('../views/NotFound.vue') },
  ],
});
```

```js
// src/main.js
import { createApp } from 'vue';
import App from './App.vue';
import { router } from './router/index.js';
createApp(App).use(router).mount('#app');
```

```vue
<!-- App.vue -->
<template>
  <nav><RouterLink to="/rooms">房间</RouterLink></nav>
  <RouterView />
</template>
```

RouterLink 负责符合路由规则的链接导航，RouterView 是匹配组件的显示出口。懒加载函数返回页面模块，构建器据依赖图组织分块。

## 三、params与query不要混成一个对象

```js
// 组件setup内
import { useRouter } from 'vue-router';
const router = useRouter();
await router.push({ name: 'room', params: { id: '12' }, query: { from: 'search' } });
```

params 对应路由路径中的具名片段，query 对应查询参数。按 name 导航时由路由器构造路径；同时传 path 和 params，不要期待任意 params 都自动附加进 path。

URL 输入不可信，读取后要验证。数字 ID 往往以字符串出现，query 还可能为空、为数组或不存在，不能直接拿去做算术或权限判断。

## 四、参数改变不一定创建新组件

从 `/rooms/12` 进入 `/rooms/13`，相同路由组件可能复用实例。只在 onMounted 读取一次 ID，可能导致 URL 更新而数据仍是 12。

```js
import { useRoute } from 'vue-router';
import { watch } from 'vue';
const route = useRoute();
watch(() => route.params.id, id => {
  // 验证id后，交给具备取消和过期保护的数据加载流程
  console.log('需要加载：', id);
}, { immediate: true });
```

监听需要的参数，而不是深度监听整个 route。详情请求的旧结果问题要由 [侦听清理](./vue3-watch.md) 或专门的数据层处理。

## 五、push、replace和back表达不同意图

push 通常新增历史记录，replace 替换当前条目；筛选条件连续微调可能更适合 replace，打开一条详情则通常需要保留返回路径。

`router.back()` 不保证一定回到应用列表：用户可能直接从外站进入详情。需要兜底时由应用记录来源或采用明确的内部导航策略，不用随意的大负数 go 来“保证返回首页”。

## 六、嵌套路由需要嵌套显示出口

父路由页面负责共享壳层，子路由记录匹配内部内容，父组件里需要相应 RouterView。仅在配置写 children 而不放显示出口，不会自动把页面拼到某个 div。

路由应该表达可分享、可恢复的页面状态，弹窗草稿、瞬时 loading 则不一定都要进入 URL。边界清晰，刷新与返回才有可预测行为。

## 七、在隔离环境观察参数与导航

下面为了不改变外层文章地址，使用内存历史。它演示路由匹配和组件复用，不模拟浏览器刷新与后退按钮；真实部署仍需选择前面介绍的模式。

::: sandpack#vue3 同一详情组件，切换不同参数

@file /package.json

```json
{
  "name": "router-demo",
  "version": "1.0.0",
  "private": true,
  "main": "/src/main.js",
  "scripts": { "serve": "vue-cli-service serve", "build": "vue-cli-service build" },
  "dependencies": { "vue": "^3.5.0", "vue-router": "^4.0.0", "core-js": "^3.30.2" },
  "devDependencies": { "@vue/cli-service": "^5.0.8", "@vue/cli-plugin-babel": "^5.0.8" }
}
```

@file /src/main.js

```js
import { createApp } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import App from './App.vue';
import Detail from './Detail.vue';
const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/rooms/:id', component: Detail }],
});
router.push('/rooms/1');
router.isReady().then(() => createApp(App).use(router).mount('#app'));
```

@file /src/Detail.vue

```vue
<script setup>
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
const route = useRoute();
const visits = ref(0);
watch(() => route.params.id, () => { visits.value += 1; }, { immediate: true });
</script>
<template><p id="result">房间：{{ route.params.id }}；参数读取次数：{{ visits }}</p></template>
```

@file /src/App.vue [active]

```vue
<template>
  <nav>
    <RouterLink id="room1" to="/rooms/1">房间1</RouterLink>
    <RouterLink id="room2" to="/rooms/2">房间2</RouterLink>
  </nav>
  <RouterView />
</template>
```

:::
