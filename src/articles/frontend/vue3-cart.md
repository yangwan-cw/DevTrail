---
title: 购物车状态设计：数量、删除与总价的一致性
icon: code
---

# 购物车状态设计：数量、删除与总价的一致性

购物车适合检验前面学到的机制是否真正连起来：循环负责展示，事件改变源状态，computed 得到总价，条件渲染表达空状态。每个知识点都有清晰职责。

## 一、先确定事实，其他信息尽量计算

每个条目的稳定 ID、单价、数量是源数据；总价、是否为空、能否继续减少是派生结果。把总价也写成可随处修改的状态，就需要为每个加减删路径维护同步逻辑。

金额以整数分存储，显示再格式化。示例数量上限只是交互规则，真实库存与价格由服务端确认。

## 二、操作按身份定位，不依赖当前显示位置

排序或过滤后，显示索引可能变化。事件传业务 ID，再查找对应条目，能减少“删除了另一项”的错误。

::: sandpack#vue3 数量变化、移除与空状态

@file /src/App.vue [active]

```vue
<script setup>
import { computed, ref } from 'vue';
const items = ref([
  { id: 'vue', title: 'Vue基础', price: 3900, count: 1 },
  { id: 'js', title: 'JavaScript进阶', price: 5900, count: 2 },
]);
const total = computed(() => items.value.reduce((sum, item) => sum + item.price * item.count, 0));
const money = cents => (cents / 100).toFixed(2);
function change(id, step) {
  const item = items.value.find(item => item.id === id);
  if (!item) return;
  const next = item.count + step;
  if (Number.isInteger(next) && next >= 1 && next <= 99) item.count = next;
}
function remove(id) { items.value = items.value.filter(item => item.id !== id); }
</script>
<template>
  <ul v-if="items.length">
    <li v-for="item in items" :key="item.id" :data-id="item.id">
      <strong>{{ item.title }}</strong> 单价{{ money(item.price) }}元
      <button class="minus" type="button" :disabled="item.count <= 1" @click="change(item.id, -1)">减少</button>
      <span class="count">{{ item.count }}</span>
      <button class="plus" type="button" :disabled="item.count >= 99" @click="change(item.id, 1)">增加</button>
      <button class="remove" type="button" @click="remove(item.id)">移除</button>
    </li>
  </ul>
  <p v-else id="empty">购物车为空</p>
  <p id="result">合计：{{ money(total) }}元</p>
</template>
```

:::

## 三、为什么禁用按钮以后还要在函数里判断

按钮禁用是界面提示，函数校验是状态边界。方法可能由别处复用，也可能在异步流程和状态变化之间收到不再有效的操作。

`change()` 检查目标是否仍存在、结果是否为整数、是否在范围内。界面与逻辑的约束一致，但不互相替代。

## 四、删除后不需要手动修正总价

删除改变 `items`，computed 依赖随之变化；空状态也由同一数组长度表达。没有单独维护 `isEmpty`，因此不会出现“列表已空，总价和空提示却没变”的多份状态问题。

## 五、排他选择也只需要一份当前身份

```js
import { ref } from 'vue';
const selectedId = ref(null);
function select(id) { selectedId.value = id; }
```

模板按 `selectedId === item.id` 派生选中状态。相比给每一项保存 `active`，不必遍历全表取消其他选中项，也更难形成多个项意外同时为 true 的状态。

如果允许多选，则明确使用 ID 集合，别继续拿单选模型强行扩展。

## 六、从本地练习走向真实购物车

接口提交前把数量、商品 ID 整理成明确载荷；等待服务端重新确认价格、库存和资格。乐观更新要有失败恢复策略，快速连续操作要考虑请求顺序。

拆组件时，父层或 store 持有购物车事实，条目组件接收数据并发出加减删意图。先把状态边界理顺，再拆出 [组件通信接口](./vue3-props-events.md)。
