---
title: Axios请求分层：实例、拦截器、错误与取消
icon: code
---

# Axios请求分层：实例、拦截器、错误与取消

请求封装不是包一层同名 get/post。它应该让地址、公共策略、业务接口与页面状态分别承担职责，而不是把所有行为藏进一个万能拦截器。

## 一、先固定实例边界

```js
// services/client.js
import axios from 'axios';
export const client = axios.create({
  baseURL: '/api',
  timeout: 10000,
});
```

不同后端、认证范围或数据协议可以使用不同实例。浏览器请求仍受同源、跨源等环境规则约束，换成 Axios 不会绕过浏览器安全模型。

## 二、业务接口明确整理参数和响应

```js
// services/rooms.js
import { client } from './client.js';
export async function getRooms({ cityId, page }, signal) {
  const response = await client.get('/rooms', {
    params: { cityId, page },
    signal,
  });
  const data = response.data;
  if (!data || !Array.isArray(data.items)) throw new Error('房间列表响应格式不正确');
  return data;
}
```

页面依赖 getRooms，而不是知道每个请求的 baseURL 和响应包装层数。HTTP 200 只说明传输状态，不自动证明业务字段完整正确。

## 三、拦截器做公共策略，不吞掉错误

```js
import { client } from './client.js';
const interceptorId = client.interceptors.response.use(
  response => response,
  error => Promise.reject(error),
);
// 插件或测试结束时可移除：
// client.interceptors.response.eject(interceptorId);
```

成功和失败都需要保持明确的返回契约。如果拦截器已经返回 `response.data`，接口层又读取 `.data`，就会多拆一层；不要让不同调用方猜当前对象是哪一层。

错误处理里只打印、不 throw 或 reject，可能把失败变成成功完成的 undefined。组件收到 undefined 后再报错，会把真正原因掩盖。

## 四、取消请求与禁止旧结果提交要配合

```js
import axios from 'axios';
import { ref, watch } from 'vue';
import { getRooms } from './services/rooms.js';
const cityId = ref('hz');
const items = ref([]);
const error = ref('');

watch(cityId, async (id, _previous, onCleanup) => {
  const controller = new AbortController();
  let current = true;
  onCleanup(() => { current = false; controller.abort(); });
  error.value = '';
  items.value = [];
  try {
    const data = await getRooms({ cityId: id, page: 1 }, controller.signal);
    if (current) items.value = data.items;
  } catch (cause) {
    if (current && !axios.isCancel(cause)) error.value = cause.message;
  }
}, { immediate: true });
```

这里使用 signal，不把旧的 CancelToken 作为新代码默认方案。网络取消不能替代业务版本判断：请求完成后可能还有不能被 abort 的异步处理。

## 五、并发请求为什么不能共用一个简单Loading开关

A、B 同时开始，A 先结束把 loading 设为 false，B 仍在进行。页面全局进度若代表“是否还有请求”，可用计数模型：

```js
import { computed, ref } from 'vue';
const pending = ref(0);
export const loading = computed(() => pending.value > 0);
export async function tracked(task) {
  pending.value += 1;
  try { return await task(); }
  finally { pending.value -= 1; }
}
```

将参与统计的动作交给 `tracked(() => getRooms(...))`。它统计这组动作，不声称统计全浏览器所有网络。重试、取消、同步抛错都要能成对结束，不能让计数只增不减。

## 六、并发与重试都需要业务语义

独立请求可以用 Promise.all 并发，失败策略不同则考虑 allSettled；不必为了并发再依赖特定库的专用 all 帮助函数。

GET 失败也不能无限重试；创建订单等写操作更不能无条件重发。重试次数、退避、幂等和身份刷新流程都应明确设计，避免拦截器递归调用自身。

## 七、封装越厚，越要能看清真实请求

日志应保留必要的请求定位、状态和错误原因，但不能输出令牌等秘密。一个小型函数实例加业务接口层已经足够时，不必为几种 HTTP 方法先设计庞大继承体系。
