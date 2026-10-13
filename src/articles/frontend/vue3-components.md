---
title: 单文件组件与工程入口：把界面边界变成代码边界
icon: code
---

# 单文件组件与工程入口：把界面边界变成代码边界

组件不是“把一段 HTML 换个文件名”。它把输入、输出、局部状态和生命周期组合成一个边界。拆分的目标是让职责更清楚，而不是让文件数量更多。

## 一、一个组件的三个部分

```vue
<!-- ProductItem.vue -->
<script setup>
import { ref } from 'vue';
const expanded = ref(false);
</script>
<template>
  <article>
    <h2>房间信息</h2>
    <button type="button" @click="expanded = !expanded">切换说明</button>
    <p v-if="expanded">这里展示当前组件的局部信息。</p>
  </article>
</template>
<style scoped>
article { border-bottom: 1px solid #ddd; }
</style>
```

script 表达逻辑，template 描述界面，style 表达相关样式。`.vue` 需要构建工具处理，浏览器不会仅因文件扩展名是 vue 就原生执行它。

## 二、局部注册让依赖更明确

```vue
<!-- App.vue -->
<script setup>
import ProductItem from './ProductItem.vue';
</script>
<template>
  <ProductItem />
  <ProductItem />
</template>
```

两个实例各有自己的 `expanded`。Options API 则可以通过 `components: { ProductItem }` 声明局部使用。`app.component()` 注册的是当前应用范围的全局组件，不是所有应用进程的全局变量。

少量通用基础组件可以全局注册；业务组件倾向明确导入，便于追踪依赖和进行构建分析。

## 三、入口怎样把根组件接起来

```js
// src/main.js
import { createApp } from 'vue';
import App from './App.vue';
createApp(App).mount('#app');
```

```html
<!-- Vite项目根目录的index.html -->
<!DOCTYPE html>
<html lang="zh-CN">
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Vue应用</title>
  <div id="app"></div>
  <script type="module" src="/src/main.js"></script>
</html>
```

组件里再写一份 `createApp` 通常不是正常的嵌套方式，嵌套关系用模板表达。组件实例与应用实例不是一回事。

## 四、新项目与维护旧项目使用不同工具背景

新建项目可通过官方脚手架生成基于 Vite 的工程，按交互提示选择 Router 等能力：

```bash
npm create vue@latest
cd 你创建的项目目录
npm install
npm run dev
```

Vue CLI 维护的是另一套常见的既有工程，配置与命令不应直接混入 Vite。接手项目先看 `package.json` 的 scripts、锁文件和配置文件，不要只因为它是 Vue 就套用同一组命令。

Node 版本要求随工具版本变化，按所选脚手架与 Vite 的要求确定，不在文档中长期写死某个过时版本。

## 五、jsconfig不是构建器配置

`jsconfig.json` 可帮助编辑器理解工程范围和别名；Vite 的 alias 则影响实际构建解析。编辑器能跳转，不代表浏览器构建一定能找到模块。

```js
// vite.config.js
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'node:url';
export default defineConfig({
  plugins: [vue()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
});
```

## 六、编译版与运行时版为什么需要区分

SFC 的 template 可在构建时编译为渲染函数，浏览器只需要执行结果。若运行时传入一段 template 字符串，就需要支持对应运行时编译的构建，不能把两种前提混用。

不要把“浏览器收到的是编译产物”误解成“整个 Vue 框架都不需要下载”，应用仍需要相应运行时代码。

## 七、scoped是选择器约束，不是绝对隔离

scoped 通常通过编译标记与选择器配合限制样式范围，不是 Shadow DOM。继承、根节点、外部全局规则仍可能参与样式结果；父组件对子组件内部结构的深度修改应谨慎，优先使用公开属性和主题能力。

组件抽取是否成功，要看它是否减少理解一个功能需要同时修改的地方，而不是看 template 行数是否刚好低于某个数字。
