---
title: Props与事件：把组件通信设计成明确契约
icon: code
---

# Props与事件：把组件通信设计成明确契约

一个子组件既接收数量，又能偷偷改父对象，还自己保存另一份数量，接口看似灵活，实际拥有三个相互竞争的数据源。组件通信最重要的问题是：**这份状态最终由谁决定？**

## 一、Props表达输入，事件表达意图

父组件提供当前状态，子组件发出“希望选择某项”“希望增加数量”等意图，父组件决定怎样更新。这让状态变化有明确入口，而不是沿组件树四处寻找写入点。

![状态由拥有者向下传入，子组件通过事件请求变化，再由拥有者更新](./assets/vue3/component-contract.png)

## 二、声明类型不等于业务校验已经完成

```vue
<script setup>
const props = defineProps({
  count: { type: Number, required: true },
  items: { type: Array, default: () => [] },
});
const emit = defineEmits({
  increase: step => Number.isInteger(step) && step > 0,
});
function increase() {
  if (!Number.isInteger(props.count)) return;
  emit('increase', 1);
}
</script>
<template><button type="button" @click="increase">当前：{{ count }}</button></template>
```

对象和数组默认值使用工厂，避免实例共享同一个可变默认对象。Props 与 emits 验证主要帮助开发诊断；验证失败不应被当成安全拦截机制，业务仍需主动校验。

## 三、单向数据流限制的是所有权

直接 `props.count++` 违反只读输入约定。对象 prop 的内部属性仍可能通过共享引用被改变，但“技术上能改”不等于“接口上合理”。

若子组件要编辑草稿，可以显式复制到局部状态，再通过保存事件提交。但也必须决定父输入随后变化时，是覆盖草稿、提示冲突，还是保留编辑；不要用两个 watch 相互覆盖来假装问题不存在。

## 四、完整的受控Tab组件

::: sandpack#vue3 父组件持有选中项，子组件只提出选择

@file /src/Tabs.vue

```vue
<script setup>
const props = defineProps({
  items: { type: Array, default: () => [] },
  modelValue: { type: String, default: '' },
});
const emit = defineEmits(['update:modelValue']);
</script>
<template>
  <div>
    <button v-for="item in props.items" :key="item.id" type="button"
      :aria-pressed="item.id === modelValue"
      @click="emit('update:modelValue', item.id)">{{ item.title }}</button>
  </div>
</template>
```

@file /src/App.vue [active]

```vue
<script setup>
import { ref } from 'vue';
import Tabs from './Tabs.vue';
const selected = ref('hot');
const items = [{ id: 'hot', title: '热门' }, { id: 'new', title: '最新' }];
</script>
<template>
  <Tabs v-model="selected" :items="items" />
  <button id="reset" type="button" @click="selected = 'hot'">父级重置</button>
  <p id="result">当前：{{ selected }}</p>
</template>
```

:::

如果子组件自己再保存一个 `currentIndex`，父级重置后可能只改了外部状态，内部高亮仍停留原处。受控组件让一份事实同时决定高亮与内容。

例子使用普通切换按钮和 `aria-pressed`。若实现真正的 tablist，还应补齐对应角色、面板关系与键盘操作，不只给容器加一个角色名字。

## 五、自定义事件不会像DOM事件那样自动冒泡

孙组件 emit 的自定义事件，不会自动穿透所有祖先。中间层可以明确转发，或者根据关系改用 provide/inject、store 等合适机制。

声明 `emits` 还能帮助区分组件事件与透传监听器。不要让同一原生点击既被根节点透传监听，又被手动 emit 为同名事件，造成一次点击处理两次。

## 六、非Props属性怎样落到正确节点

`class`、`id` 等未声明为 props 的属性可能作为 fallthrough attributes 透传到根节点。多根组件没有天然唯一落点，需要明确绑定。

```vue
<script setup>
defineOptions({ inheritAttrs: false });
</script>
<template>
  <label>名称 <input v-bind="$attrs"></label>
</template>
```

这是输入封装组件示意。把 `id`、`aria-*` 和监听器透给输入，而不是套在外层 label 上，才能符合使用者预期。自动透传不等于无需设计组件公开接口。
