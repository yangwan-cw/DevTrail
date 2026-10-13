---
title: 跨层通信：Provide、Inject与事件总线的取舍
icon: code
---

# 跨层通信：Provide、Inject与事件总线的取舍

祖先配置要传给很深的后代，如果每层都只负责转发同一个 prop，组件接口就会被与自身无关的数据占满。Provide/Inject 解决的是沿组件树传递依赖，不是创建一个无边界全局变量。

## 一、先限定查找范围

祖先 provide，后代 inject，遇到同名键通常使用最近祖先的提供值。兄弟组件之间不能仅靠彼此 inject 直接取值，它们需要共同祖先提供，或其他共享机制。

字符串容易撞名，规模变大时可以把 Symbol 键放进独立文件：

```js
// keys.js
export const selectionKey = Symbol('selection');
```

## 二、传普通值和传响应式引用不是一回事

```js
import { provide, readonly, ref } from 'vue';
import { selectionKey } from './keys.js';
const selectedId = ref('hot');
function select(id) { selectedId.value = id; }
provide(selectionKey, { selectedId: readonly(selectedId), select });
```

传入 `selectedId.value` 是当时的字符串；传入 ref 才保留与后续变化的连接。把读取能力设为只读，再提供修改函数，能把状态写入集中在拥有者一侧。

```js
import { inject } from 'vue';
import { selectionKey } from './keys.js';
const selection = inject(selectionKey);
if (!selection) throw new Error('当前组件必须放在选择器提供者内部');
selection.select('new');
```

这个片段在组件 setup 中运行。依赖是必须的就明确报错，可选依赖再设计合理默认值，避免缺失时悄悄造出一份彼此隔离的假状态。

## 三、为什么它适合成组组件

表单与表单项、选项组与选项、主题容器与内部控件，天然沿组件树共享上下文。Provide/Inject 让中间结构组件无需理解全部上下文。

但仍应写清提供的字段、更新入口和生命周期。一个名为 `context` 的巨大对象不是好接口，只是把 prop 列表隐藏了。

## 四、事件总线表达通知，不表达可查询事实

```js
// bus.js；先安装mitt
import mitt from 'mitt';
export const bus = mitt();
```

```js
// 组件setup中的订阅示例
import { onUnmounted } from 'vue';
import { bus } from './bus.js';
const onRefresh = payload => console.log('刷新范围：', payload.scope);
bus.on('refresh', onRefresh);
onUnmounted(() => bus.off('refresh', onRefresh));
```

发布 `bus.emit('refresh', { scope: 'rooms' })` 是通知当前订阅者。后来才挂载的组件不会自动收到以前的事件，也不能像读 store 那样查询“当前刷新状态”。

移除时使用同一个函数引用，不要换一个长得一样的箭头函数。也不要为了一个组件卸载就清除整个总线，影响其他订阅者。

## 五、三种关系对应三种选择

| 情况 | 优先考虑 |
| --- | --- |
| 明确的父子输入和输出 | props、emit |
| 组件树内的一组上下文依赖 | provide、inject |
| 多页面可查询的共享业务状态 | store |
| 短暂、明确且允许不回放的通知 | 受控事件总线 |

总线最容易隐藏调用链。排错时难以知道谁发、谁听、是否漏清理，所以不要为了少写几层转发，把所有业务事实变成事件名称。

## 六、应用级提供与模块单例也有边界

`app.provide()` 适合应用范围服务；模块顶层创建的单例则可能跨组件甚至跨服务端请求共享。服务端渲染时尤其要按请求隔离有用户状态的服务，不能把客户端单例习惯直接搬过去。

通信机制应该跟数据关系匹配，而不是先选一个“全局方案”，再让所有组件迁就它。
