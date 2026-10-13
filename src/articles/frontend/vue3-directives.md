---
title: 自定义指令、Teleport与插件：扩展能力放在哪里
icon: code
---

# 自定义指令、Teleport与插件：扩展能力放在哪里

焦点、弹层、全局配置都可以“封装”，但它们需要的边界不同。组件负责可复用界面，组合函数负责有状态逻辑，指令适合直接涉及元素的低层行为，插件负责应用级安装。

## 一、焦点行为为什么适合指令

```vue
<script setup>
const vFocus = {
  mounted(element) { element.focus(); },
};
</script>
<template><input v-focus aria-label="自动聚焦输入"></template>
```

`script setup` 中符合规则的 `vFocus` 可用于模板指令。焦点要在元素挂载后设置，直接在 setup 中找节点通常太早。

输入、按钮和复合组件不同，给组件根节点套指令不一定能命中真正的输入元素。需要组件提供 focus 方法时，公开方法比猜内部结构更可靠。

## 二、指令参数、修饰符和值不要混淆

`v-example:argument.modifier="value"` 中，binding.arg 是参数，binding.modifiers 表达修饰符，binding.value 是绑定值。它们可共同定义一个明确接口，但不要把一切字符串都塞进 value 再手工解析。

```js
export const vFormatTime = {
  mounted(element, binding) { renderTime(element, binding.value); },
  updated(element, binding) { renderTime(element, binding.value); },
};
function renderTime(element, value) {
  const date = new Date(value);
  element.textContent = Number.isNaN(date.getTime()) ? '时间无效' : date.toLocaleString('zh-CN');
}
```

这个示例只处理明确传入的时间值，跨时区产品还要规定格式和时区。仅在 mounted 格式化，后续绑定值变化会留下旧文本；需要订阅与计时的指令还要在相应卸载阶段清理。

格式化文本若 computed 或普通函数已经足够，不必为了使用指令而强行通过 DOM 写入。

## 三、Teleport只移动渲染位置，不改逻辑归属

弹层放在深层组件内，可能受到祖先裁切或层叠关系影响。Teleport 可以把实际 DOM 渲染到另一个目标，而组件的逻辑关系、状态和注入关系仍按原组件树组织。

::: sandpack#vue3 把提示区域渲染到另一处

@file /src/App.vue [active]

```vue
<script setup>
import { ref } from 'vue';
const open = ref(false);
</script>
<template>
  <button id="open" type="button" @click="open = true">显示提示</button>
  <Teleport to="body">
    <section v-if="open" id="notice" role="status">
      <p>这块内容的DOM位于body下，状态仍属于原组件。</p>
      <button id="close" type="button" @click="open = false">关闭</button>
    </section>
  </Teleport>
  <p id="result">显示：{{ open }}</p>
</template>
```

:::

这是传送位置示例，不是完整模态对话框。真实模态还要处理焦点进入和恢复、键盘关闭、背景交互限制等，不能只把一个 div 搬到 body 就宣告完成。

目标节点需要按所选版本规则准备好。服务端渲染、延迟挂载和多个 Teleport 共享目标都需要额外考虑。

## 四、Suspense不是所有请求的统一Loading

Suspense 处理组件树内相应的异步依赖，可以提供后备内容；普通 onMounted 发出的任意业务请求，不会仅因存在 Suspense 就自动被接管。

它的版本状态与相关限制需要谨慎评估。清晰区分异步组件、async setup 与页面接口状态，不要把 API 加载失败都归入同一个隐式边界。

## 五、插件安装为应用提供能力

```js
// app-plugin.js
export const AppPlugin = {
  install(app, options = {}) {
    app.provide('app-config', Object.freeze({ title: options.title ?? '应用' }));
    app.directive('focus', { mounted: element => element.focus() });
  },
};
```

通过 `app.use(AppPlugin, { title: '房间应用' })` 安装到指定应用。提供配置、注册组件和指令是不同能力，不代表都必须由一个插件完成。

插件若创建外部资源，还要有对应清理策略；应用级不等于永生，测试和多应用共存时尤其容易暴露单例污染。
