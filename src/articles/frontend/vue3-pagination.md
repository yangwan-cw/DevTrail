---
title: 加载更多：分页、重复触发与旧请求的完整状态机
icon: code
---

# 加载更多：分页、重复触发与旧请求的完整状态机

滚动到底部只是一种触发方式。真正困难的是：多次触发不能重复请求，失败不能跳页，切换城市后旧数据不能回来，末页不能无限加载。

## 一、先写清四个状态

| 状态 | 是否允许下一次加载 |
| --- | --- |
| 空闲且还有数据 | 允许 |
| 正在加载 | 拒绝重复触发 |
| 加载失败 | 允许重试同一页 |
| 已无更多 | 拒绝继续加载，除非重置条件 |

页码只有成功接纳结果后才推进。请求发起时先 page++，失败后重试就可能跳过一页；多个触底事件并发时还可能乱序追加。

![分页结果只有在属于当前条件版本且请求成功时，才追加并推进页码](./assets/vue3/pagination-state.png)

## 二、把分页事务封装起来

下面的组合函数以 `fetchPage({ page, signal })` 为输入，返回值约定为 `{ items, hasMore }`，条目具有稳定 id。它解决状态协调，不假定后端一定使用相同分页协议。

::: sandpack#vue3 连续点击、失败重试和重新开始

@file /src/usePagedList.js

```js
import { onScopeDispose, ref } from 'vue';

export function usePagedList(fetchPage) {
  const items = ref([]);
  const loading = ref(false);
  const hasMore = ref(true);
  const error = ref('');
  const nextPage = ref(1);
  let version = 0;
  let controller;

  function reset() {
    version += 1;
    controller?.abort();
    items.value = [];
    loading.value = false;
    hasMore.value = true;
    error.value = '';
    nextPage.value = 1;
  }

  async function loadMore() {
    if (loading.value || !hasMore.value) return false;
    const ticket = version;
    const page = nextPage.value;
    controller = new AbortController();
    const signal = controller.signal;
    loading.value = true;
    error.value = '';
    try {
      const data = await fetchPage({ page, signal });
      if (ticket !== version || signal.aborted) return false;
      if (!data || !Array.isArray(data.items) || typeof data.hasMore !== 'boolean'
          || data.items.some(item => item.id == null)) {
        throw new Error('分页响应格式不正确');
      }
      const merged = new Map(items.value.map(item => [item.id, item]));
      for (const item of data.items) merged.set(item.id, item);
      items.value = [...merged.values()];
      hasMore.value = data.hasMore;
      nextPage.value = page + 1;
      return true;
    } catch (cause) {
      if (ticket === version && !signal.aborted) error.value = cause.message;
      return false;
    } finally {
      if (ticket === version) loading.value = false;
    }
  }

  onScopeDispose(() => { version += 1; controller?.abort(); });
  return { items, loading, hasMore, error, nextPage, reset, loadMore };
}
```

@file /src/App.vue [active]

```vue
<script setup>
import { usePagedList } from './usePagedList.js';
let failNext = false;
async function fetchPage({ page, signal }) {
  await new Promise((resolve, reject) => {
    const abort = () => { clearTimeout(timer); reject(new DOMException('已取消', 'AbortError')); };
    const timer = setTimeout(() => { signal.removeEventListener('abort', abort); resolve(); }, 250);
    signal.addEventListener('abort', abort, { once: true });
  });
  if (failNext) { failNext = false; throw new Error('模拟加载失败，请重试'); }
  return {
    items: Array.from({ length: 3 }, (_, index) => ({ id: (page - 1) * 3 + index + 1 })),
    hasMore: page < 3,
  };
}
const { items, loading, hasMore, error, nextPage, reset, loadMore } = usePagedList(fetchPage);
function restart() { reset(); loadMore(); }
function fail() { failNext = true; }
loadMore();
</script>
<template>
  <button id="more" type="button" :disabled="loading || !hasMore" @click="loadMore">加载更多</button>
  <button id="fail" type="button" @click="fail">下次模拟失败</button>
  <button id="reset" type="button" @click="restart">重新开始</button>
  <p v-if="error" role="alert">{{ error }}</p>
  <ul><li v-for="item in items" :key="item.id">房间{{ item.id }}</li></ul>
  <pre id="result">条数：{{ items.length }}；下一页：{{ nextPage }}；加载中：{{ loading }}；还有更多：{{ hasMore }}</pre>
</template>
```

:::

## 三、为什么finally也要检查版本

旧城市请求 A 发出后，用户切换城市启动 B。A 随后失败并进入 finally，如果它无条件把 loading 设为 false，B 的加载锁就被错误解除。

不只是成功结果要判断归属，错误和收尾也必须属于当前请求版本。版本号控制业务提交资格，AbortController 尽可能减少无用工作，两者互补。

## 四、滚动只是调用loadMore的入口

触底可以用滚动距离或观察哨兵元素实现，最终仍调用同一个受保护动作。手工滚动判断通常类似：`scrollTop + clientHeight >= scrollHeight - threshold`，注意对应同一个滚动容器。

内容不足一屏时，用户可能根本无法触发滚动。初始加载后要考虑继续填充、显式按钮或观察器再次检查，不应让“没有滚动事件”变成永久卡住。

## 五、重复数据和服务端分页协议

示例按 id 去重可抵御部分重叠页，但不能修复所有分页一致性。数据持续变化时，偏移分页可能漏项；游标分页则要按后端游标提交与推进，不能自行转换成 page++。

hasMore 的判断应依接口契约。不要仅因为“返回条数不足期望数量”就通用地宣告结束，也不要空数组但 hasMore=true 时无限自动重试。

## 六、测试要控制完成顺序

至少验证重复触发、失败后页码不变、重置后旧响应不追加、末页停止、销毁后不再提交，以及旧请求 finally 不影响新请求。只测试网络很快的正常顺序，会漏掉这类页面最常见的问题。
