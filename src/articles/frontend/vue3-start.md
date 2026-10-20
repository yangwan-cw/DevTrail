---
title: Vue入门：从手动更新DOM到声明式界面
icon: code
---

# Vue入门：从手动更新DOM到声明式界面

认识 Vue，不必先背框架定义。先解决一个具体问题：**同一个数字出现在三处，点击按钮改变数字后，谁负责让三个位置保持一致？**

## 一、原生代码为什么越写越像同步程序

```html
<span id="count">0</span>
<button id="increase" type="button">加一</button>
<script>
  let count = 0;
  document.querySelector('#increase').addEventListener('click', () => {
    count += 1;
    document.querySelector('#count').textContent = count;
  });
</script>
```

这段没有问题。但如果又增加总价、按钮禁用态、空状态，你需要在每条修改路径上同步更新相关 DOM。漏掉一个分支，就出现数据正确、界面过期。

命令式代码告诉浏览器“找哪个节点、怎样改”；声明式模板描述“当前状态下界面应该是什么”。Vue 跟踪依赖并组织更新，你仍然负责设计状态和业务规则。

## 二、用完整HTML认识createApp

```html
<!DOCTYPE html>
<html lang="zh-CN">
  <meta charset="UTF-8">
  <title>第一个Vue页面</title>
  <div id="app">
    <p>数量：{{ count }}</p>
    <button type="button" @click="increase">加一</button>
  </div>
  <script src="https://unpkg.com/vue@3/dist/vue.global.js"></script>
  <script>
    Vue.createApp({
      data() { return { count: 0 }; },
      methods: {
        increase() { this.count += 1; },
      },
    }).mount('#app');
  </script>
</html>
```

这个地址用于学习演示，正式交付应锁定明确版本并选择合适构建。也可以把匹配的浏览器构建保存到本地再引入，前提是路径和文件类型正确，不是随便一个 Vue 包文件都能作为全局脚本。

`createApp` 创建应用，传入对象定义根组件，`mount` 将应用挂到已有元素。挂载范围外的普通 HTML 不会自动成为这个应用的模板。

## 三、data为什么返回对象

`data()` 返回该组件实例的状态，使多个实例能够分别拥有自己的数据。不要把所有实例都指向一个外部可变对象，却又期待它们彼此隔离。

`methods` 中需要使用组件实例的函数，使用普通方法，不写成依赖词法 `this` 的箭头函数：

```js
const options = {
  data() { return { count: 0 }; },
  methods: {
    increase() { this.count += 1; },
    // increase: () => { this.count += 1; } 不会得到预期的组件this
  },
};
```

这里的 `this` 规则来自 JavaScript 调用与 Vue 的实例绑定，不是 `methods` 创造了新的语言关键字。

## 四、MVVM适合帮助理解，不适合强行对号入座

可以把状态看作 Model、模板对应的界面看作 View，框架连接两者的机制帮助我们理解 ViewModel 思想。但 Vue 并不是要求每个文件机械分成三个同名部分。

“双向绑定”也不意味着所有状态都可以互相随意修改。组件之间仍应明确所有权，后面会通过 props、事件和 `v-model` 建立边界。

## 五、进入单文件组件之后，职责仍然相同

下面的示例使用 Options API，先观察状态和模板的关系。

::: sandpack#vue3 一份状态驱动多个界面位置

@file /src/App.vue [active]

```vue
<script>
export default {
  data() { return { count: 0 }; },
  methods: {
    increase() { this.count += 1; },
    reset() { this.count = 0; },
  },
};
</script>

<template>
  <main>
    <h2>计数：{{ count }}</h2>
    <p id="result">两倍：{{ count * 2 }}</p>
    <button id="increase" type="button" @click="increase">加一</button>
    <button id="reset" type="button" :disabled="count === 0" @click="reset">重置</button>
  </main>
</template>
```

:::

改动只有 `count`，数字、两倍结果和禁用态都随依赖更新。不要再用手动 DOM 修改维护第二份相同信息。

## 六、响应式更新不是同步重画屏幕

状态赋值之后，JavaScript 读取状态可以得到新值；DOM 更新通常被调度和批处理，屏幕显示还要经过浏览器渲染。需要等待 Vue 完成相关 DOM 更新时用 `nextTick()`，不能把“状态已经改变”与“像素已经显示”画等号。

接下来先掌握 [模板与绑定](./vue3-template.md)，再讨论组件拆分。没有稳定的状态表达，拆出更多组件只会让同步问题跨文件传播。
