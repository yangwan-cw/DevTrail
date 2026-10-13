---
title: Render函数与JSX：模板背后的VNode表达
icon: code
---

# Render函数与JSX：模板背后的VNode表达

模板易读，适合大多数界面。需要按复杂规则组合节点时，渲染函数可以直接使用 JavaScript 表达结构。它不是更高级的默认写法，而是另一种描述界面的方式。

## 一、h返回VNode，不直接插入DOM

```js
import { h } from 'vue';
const node = h('button', { type: 'button', onClick: () => console.log('点击') }, '确认');
```

VNode 描述节点类型、属性和内容；后续由渲染过程处理。`h` 是常用创建入口，不能把它理解成 `document.createElement` 的简单别名，也不应认为它与所有内部 createVNode 调用方式完全等价。

常见形式是 `h(type, props, children)`。children 可以是文本、VNode数组等符合规则的内容；组件插槽则通常以函数对象表达。

## 二、setup返回渲染函数，更新时重新读依赖

::: sandpack#vue3 不用template写一个计数界面

@file /src/App.vue [active]

```vue
<script>
import { h, ref } from 'vue';
export default {
  setup() {
    const count = ref(0);
    return () => h('main', null, [
      h('h2', null, '渲染函数'),
      h('button', { id: 'increase', type: 'button', onClick: () => { count.value += 1; } }, '加一'),
      h('p', { id: 'result' }, `计数：${count.value}`),
    ]);
  },
};
</script>
```

:::

关键是返回函数。若在 setup 里只创建一次带当时数字的 VNode，再一直返回同一份快照，就没有按当前状态重新生成描述。

## 三、属性、事件与列表要显式表达

```js
import { h } from 'vue';
function renderRows(items, select) {
  return h('ul', null, items.map(item => h('li', { key: item.id }, [
    h('button', { type: 'button', onClick: () => select(item.id) }, item.title),
  ])));
}
```

列表仍需要稳定 key。onClick 是事件属性，class/style 采用 Vue 支持的形态，不要未经判断复制其他框架的属性约定。

组件参数与插槽也分开传，例如 `h(Panel, props, { default: () => ... })`。插槽函数有自己的执行时机，不要在不合适的位置提前求值，丢掉依赖追踪的上下文。

## 四、JSX需要Vue对应的编译转换

```jsx
import { ref } from 'vue';
export default {
  setup() {
    const count = ref(0);
    return () => <button type="button" onClick={() => count.value++}>{count.value}</button>;
  },
};
```

JSX 看起来像标签，但属于要转换的语法，不是把 HTML 字符串直接传给浏览器。使用 Vite 时可引入匹配版本的 Vue JSX 插件：

```js
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import vueJsx from '@vitejs/plugin-vue-jsx';
export default defineConfig({ plugins: [vue(), vueJsx()] });
```

安装插件并使用合适后缀或语言配置后再验证。Vue JSX 与 React JSX 的组件和响应式运行模型不同，不能仅按标签形式相似就互换约定。

## 五、VNode不能当作任意可共享的静态数据

同一个渲染结果中，多个位置不应复用同一 VNode 实例来冒充不同节点。需要重复节点就分别创建，框架还可能提供特定克隆能力，不能靠对象浅拷贝模拟全部内部状态。

模板编译器可以利用静态结构做优化，手写 render 不会自动更快。选择它是为了表达复杂组合逻辑；如果只是普通表单与列表，模板通常更容易维护。
