---
title: 模板语法与绑定：文本、属性和表达式的边界
icon: code
---

# 模板语法与绑定：文本、属性和表达式的边界

Vue 模板不是在 HTML 中任意插入 JavaScript。文本、属性、事件有各自的入口；理解这些边界，比背缩写更重要。

## 一、插值用来输出文本

```vue
<script setup>
import { ref } from 'vue';
const name = ref('小林');
const count = ref(2);
</script>

<template>
  <p>{{ name }}</p>
  <p>{{ count * 3 }}</p>
  <p>{{ count > 0 ? '有库存' : '已售罄' }}</p>
</template>
```

插值位置接受表达式，不是任意语句块。赋值、请求、修改数组等副作用不应藏在渲染表达式里，因为重渲染不等于一次明确的用户操作。

这里先使用 `ref` 创建可变状态；模板会在相应规则下解包它，脚本中的 `.value` 等细节见 [ref与reactive](./vue3-reactivity.md)。

## 二、属性绑定不能使用双花括号

```vue
<template>
  <a :href="detailUrl">查看详情</a>
  <button type="button" :disabled="loading">提交</button>
  <img :src="coverUrl" :alt="title">
</template>
```

这是模板片段，变量由组件提供。`v-bind:href` 可缩写成 `:href`。`href="{{ detailUrl }}"` 不会按预期建立动态属性绑定。

`disabled` 是布尔属性，应用应传布尔状态，不要用字符串 `'false'` 冒充 `false`。字符串存在往往仍表达“启用禁用属性”的效果。

## 三、class和style表达状态，不拼接一切

```vue
<template>
  <button
    type="button"
    class="tab"
    :class="{ active: selected, loading: pending }"
    :style="{ fontSize: size + 'px' }"
  >标签</button>
</template>
```

静态类和动态类可以合并。数组适合组合多个类来源，对象适合表达“某个条件对应某个类”。样式对象的属性名通常使用驼峰，也可以使用带引号的 CSS 原始属性名。

一组属性也可以整体绑定：`v-bind="attrs"`。但不要直接把不受控的接口对象全部透给元素，先挑选允许的字段，避免行为属性或 URL 被意外注入。

## 四、v-text和v-html不是同一种安全边界

```vue
<script setup>
const text = '<strong>订单已提交</strong>';
</script>

<template>
  <p>{{ text }}</p>
  <p v-text="text"></p>
  <!-- 只演示可信的固定HTML，不可直接换成任意用户输入 -->
  <p v-html="text"></p>
</template>
```

前两种按文本处理，第三种按 HTML 插入。`v-html` 不会再把内容当作 Vue 模板编译，也不是富文本净化工具。用户输入或接口内容应先经过符合产品安全要求的处理，不能以“来自后端”为由信任任意 HTML。

## 五、低频指令解决特定问题

| 指令 | 合适用途 | 不要误解成什么 |
| --- | --- | --- |
| `v-once` | 首次渲染后不再更新这块内容 | 冻结其引用的全部业务数据 |
| `v-pre` | 跳过该区域的模板编译，原样展示插值等内容 | 隐藏元素 |
| `v-cloak` | 在无构建模板编译前配合样式隐藏插值闪烁 | 异步请求的Loading状态 |
| `v-memo` | 按明确依赖条件复用子树，处理已识别的性能热点 | 给所有元素加上就更快 |

`v-memo` 漏掉真正影响输出的依赖，会留下过期界面。先保证状态和依赖正确，再使用优化指令。

## 六、从一次输入观察绑定

::: sandpack#vue3 文本、属性和动态状态

@file /src/App.vue [active]

```vue
<script setup>
import { ref } from 'vue';
const name = ref('前端');
const locked = ref(false);
</script>
<template>
  <label>名称 <input id="name" v-model="name"></label>
  <label><input id="lock" v-model="locked" type="checkbox">锁定</label>
  <button id="submit" type="button" :disabled="locked || !name.trim()">提交</button>
  <p id="result">你好，{{ name }}；状态：{{ locked ? '锁定' : '可编辑' }}</p>
</template>
```

:::

同一个 `locked` 同时控制文本和按钮属性。实际开发应该维护一份状态再派生界面，而不是分别维护“显示的状态文字”和“按钮是否禁用”两份容易冲突的数据。
