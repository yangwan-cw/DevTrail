---
title: 插槽与作用域：谁提供数据，谁决定怎样显示
icon: code
---

# 插槽与作用域：谁提供数据，谁决定怎样显示

导航栏中间有时是标题，有时是搜索框。如果组件为每一种内容都增加一个布尔 prop，很快就会变成组合开关。插槽让组件保留共同结构，把可变内容交给使用者。

## 一、Props传数据，插槽传渲染内容

```vue
<!-- Panel.vue -->
<template>
  <section>
    <header><slot name="header">默认标题</slot></header>
    <slot>暂无内容</slot>
    <footer><slot name="footer" /></footer>
  </section>
</template>
```

```vue
<!-- 父组件模板片段 -->
<template>
  <Panel>
    <template #header><h2>订单</h2></template>
    <p>这是默认插槽内容。</p>
    <template #footer><button type="button">确认</button></template>
  </Panel>
</template>
```

`#header` 是 `v-slot:header` 的简写；未提供该插槽时才使用对应后备内容。多个区域采用明确名称，比约定“第一个子节点代表头部”可靠。

## 二、内容放进子组件，不代表变量变成子组件的

父模板中写 `{{ title }}`，解析的仍是父作用域的 title。子组件内部同名变量不会自动被这段内容访问。

可以把插槽理解成父组件提供的渲染函数：**函数放到哪里调用，不会因此改写它定义时的词法作用域。** 子组件要把内部数据交给它，就要明确传参数，这就是作用域插槽。

## 三、作用域插槽把“取数据”与“定样式”分开

::: sandpack#vue3 列表提供条目，父级决定内容

@file /src/ItemList.vue

```vue
<script setup>
defineProps({ items: { type: Array, default: () => [] } });
</script>
<template>
  <ul>
    <li v-for="(item, index) in items" :key="item.id">
      <slot :item="item" :index="index">{{ item.title }}</slot>
    </li>
  </ul>
</template>
```

@file /src/App.vue [active]

```vue
<script setup>
import { ref } from 'vue';
import ItemList from './ItemList.vue';
const prefix = ref('推荐');
const rooms = [{ id: 1, title: '湖景房' }, { id: 2, title: '家庭房' }];
</script>
<template>
  <label>父级文案 <input id="prefix" v-model="prefix"></label>
  <ItemList :items="rooms">
    <template #default="{ item, index }">
      <strong>{{ prefix }} {{ index + 1 }}：{{ item.title }}</strong>
    </template>
  </ItemList>
  <p id="result">条目：{{ rooms.length }}</p>
</template>
```

:::

`prefix` 来自父作用域，`item/index` 来自子组件调用插槽时提供的参数。两种来源可以同时使用，并没有把整个子组件实例泄露给父组件。

## 四、作用域插槽不是另一种任意双向修改

传进来的 item 若是共享对象，父级可能技术上修改它，但数据所有权仍需设计。列表如果内部管理选择，可以把 `selected` 与 `select` 等明确能力通过 slot props 暴露，而不是让外部猜内部字段。

不要把整个组件实例作为插槽参数交出去，以免使用者依赖私有实现，导致内部重构变成破坏性升级。

## 五、动态插槽名有适用范围

```vue
<template>
  <Panel>
    <template #[position]><span>可变位置内容</span></template>
  </Panel>
</template>
```

position 由父组件提供。适合少量明确位置切换，不适合靠不受控字符串暴露任意内部结构。默认插槽和多个具名插槽混用时，使用完整 template 写法，更容易读清各个作用域。

## 六、插槽带来的真正复用

子组件复用结构、遍历或交互规则，父组件复用自己的业务表达；不是把所有内容都“开放自定义”就一定更好。只在变化确实存在的区域留接口，组件边界才能既灵活又可理解。
