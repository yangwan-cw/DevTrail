---
title: 事件与条件渲染：显示隐藏背后的实例生命周期
icon: code
---

# 事件与条件渲染：显示隐藏背后的实例生命周期

“点击以后隐藏一块内容”看起来简单，但隐藏后输入是否保留、监听是否仍运行、组件是否重新创建，取决于你选择的机制。

## 一、事件表达意图，不在模板堆业务流程

```vue
<script setup>
import { ref } from 'vue';
const count = ref(0);
function increase(step, event) {
  count.value += step;
  console.log(event.type);
}
</script>
<template>
  <button type="button" @click="increase(2, $event)">加二</button>
  <p>{{ count }}</p>
</template>
```

`@click` 是 `v-on:click` 的简写。直接传方法时可接收事件；有自己的业务参数时，用 `$event` 明确传入原生事件。不要把“商品 ID”与“数组索引”混成同一种参数。

## 二、修饰符没有改变浏览器事件模型

```vue
<template>
  <form @submit.prevent="submit">
    <input @keyup.enter="search">
    <button type="submit">提交</button>
  </form>
  <div @click="openDetail">
    <button type="button" @click.stop="collect">收藏</button>
  </div>
</template>
```

这是由组件提供方法的模板片段。`.prevent` 阻止默认行为，`.stop` 阻止继续传播，二者不互相替代。`.self` 只在 `target` 是监听元素本身时执行；`.capture` 改变监听阶段；`.once` 限制监听触发次数，不等于请求防重。

修饰符顺序影响生成逻辑，`.self.prevent` 和 `.prevent.self` 对子元素点击的默认行为不一定等价。`.passive` 表示不主动阻止默认行为，不能又要求它配合 `.prevent` 完成相反任务。

## 三、v-if描述是否存在，v-show描述是否显示

| 行为 | `v-if` | `v-show` |
| --- | --- | --- |
| 初始为false | 不创建该分支内容 | 仍创建，再通过display隐藏 |
| 从true变false | 移除分支，组件会卸载 | 元素和实例继续存在 |
| 再次显示 | 可能重新创建并初始化 | 使用保留的内容 |
| 支持else分支 | 支持 | 不支持 |

频繁切换且希望保留实例时可以评估 `v-show`；内容昂贵且初期不需要时可以评估 `v-if`。不是只按“频率高低”做机械选择，还要考虑资源占用与生命周期。

## 四、用输入框观察差别

::: sandpack#vue3 移除与隐藏不是同一件事

@file /src/App.vue [active]

```vue
<script setup>
import { ref } from 'vue';
const visible = ref(true);
</script>
<template>
  <button id="toggle" type="button" @click="visible = !visible">切换</button>
  <p id="result">显示：{{ visible }}</p>
  <section v-if="visible">
    <label>v-if <input id="if-input" placeholder="输入后隐藏再显示"></label>
  </section>
  <section v-show="visible">
    <label>v-show <input id="show-input" placeholder="输入后隐藏再显示"></label>
  </section>
</template>
```

:::

在两个框里输入文字，隐藏再显示：第一个原生输入节点被移除后重新创建，内容丢失；第二个节点还在，内容保留。这里特意没用 `v-model`，观察的是 DOM 本地状态。

如果把输入内容放在组件外部的响应式状态中，通过 `v-model` 重新绑定，新节点也可以恢复输入值。**DOM 销毁与业务状态是否丢失，取决于状态由谁持有。**

## 五、多个节点共用条件时用template

```vue
<template>
  <template v-if="user">
    <h2>{{ user.name }}</h2>
    <p>{{ user.description }}</p>
  </template>
  <p v-else>尚未加载用户。</p>
</template>
```

结构分组用的 `template` 不额外生成包装元素。`v-else` 要与前面的条件分支对应相邻；`v-show` 需要作用于能设置显示样式的实际元素，不适合放在这样的分组模板上。

## 六、隐藏不代表停止后台工作

`v-show` 隐藏的组件仍可能保持计时器、请求与订阅。若业务要求隐藏时暂停，需要显式监听状态或设计激活生命周期。不要把一个 CSS 显示变化当作资源回收指令。
