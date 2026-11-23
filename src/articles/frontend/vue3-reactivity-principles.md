---
title: 响应式原理：从函数收集到按对象属性追踪依赖
icon: code
---

# 响应式原理：从函数收集到按对象属性追踪依赖

执行一次 `console.log(price * count)`，以后改变 price，原来的函数不会自己重新运行。响应式要补上的不是“自动计算数学”，而是**记录谁读过什么，并在变化后让相关工作重新执行**。

## 一、为什么收集一个全局函数数组还不够

把所有函数存在数组，任意状态变化就全部重跑，能做出最初的演示，却不知道某个函数究竟依赖 price、count 还是另一个对象的 title。

所以依赖要细分到“对象 + 属性”，并且同一函数重复读取同一属性时不应被重复登记。

<figure class="devtrail-structure-diagram" aria-label="结构示意"><pre v-pre>WeakMap&#10;  原始商品对象 → Map&#10;    price → Set(总价计算)&#10;    count → Set(总价计算, 库存提示)&#10;  原始用户对象 → Map&#10;    name  → Set(欢迎文案)</pre></figure>

![读取属性时建立依赖连接，写入时找到相关函数，重新执行时更新连接](./assets/vue3/reactivity-graph.png)

## 二、依赖收集为什么发生在读取时

仅看函数源码很难可靠推断实际使用了哪些字段，条件分支还会改变访问路径。执行相关函数时，把它登记为当前活跃工作；代理 get 发现某个属性被读取，就建立连接。

执行结束要恢复原来的上下文。否则普通代码后来读一个字段，也可能错误地被登记到上一个函数名下；嵌套执行还需要恢复外层活跃工作，而不只是粗暴设为 null。

## 三、一个可运行的浅层教学模型

以下代码是解释 get/track、set/trigger 的小模型，**不是 Vue 源码，也不能代替 Vue 响应式系统用于生产**。它只覆盖普通对象的浅层属性读写、依赖清理与停止。

```js
// mini-reactivity.js
const bucket = new WeakMap();
const cache = new WeakMap();
let activeEffect;

function cleanup(runner) {
  for (const dependency of runner.deps) dependency.delete(runner);
  runner.deps.length = 0;
}

function track(target, key) {
  if (!activeEffect) return;
  let keys = bucket.get(target);
  if (!keys) bucket.set(target, keys = new Map());
  let dependency = keys.get(key);
  if (!dependency) keys.set(key, dependency = new Set());
  if (!dependency.has(activeEffect)) {
    dependency.add(activeEffect);
    activeEffect.deps.push(dependency);
  }
}

function trigger(target, key) {
  const dependency = bucket.get(target)?.get(key);
  if (!dependency) return;
  for (const runner of new Set(dependency)) {
    if (runner !== activeEffect && runner.active) runner();
  }
}

export function reactive(target) {
  if (cache.has(target)) return cache.get(target);
  const proxy = new Proxy(target, {
    get(target, key, receiver) {
      track(target, key);
      return Reflect.get(target, key, receiver);
    },
    set(target, key, value, receiver) {
      const previous = target[key];
      const success = Reflect.set(target, key, value, receiver);
      if (success && !Object.is(previous, value)) trigger(target, key);
      return success;
    },
  });
  cache.set(target, proxy);
  return proxy;
}

export function effect(fn) {
  const runner = () => {
    cleanup(runner);
    const parent = activeEffect;
    activeEffect = runner;
    try { fn(); }
    finally { activeEffect = parent; }
  };
  runner.deps = [];
  runner.active = true;
  runner();
  return () => { runner.active = false; cleanup(runner); };
}
```

```js
import { reactive, effect } from './mini-reactivity.js';
const state = reactive({ enabled: true, left: 1, right: 10 });
let result;
const stop = effect(() => { result = state.enabled ? state.left : state.right; });
state.left = 2;
console.log(result); // 2
state.enabled = false;
state.left = 3;
console.log(result); // 10，当前分支不再依赖left
stop();
state.right = 20;
console.log(result); // 10，已停止
```

## 四、为什么重新执行前要清理旧依赖

条件为 true 时读取 left，为 false 时读取 right。如果只增加连接，不移除旧分支，后来修改 left 仍会触发已经不用它的工作。

清理后重新执行，依赖按本次实际读取建立。trigger 复制 Set 再遍历，也是为了避免执行期间清理、重新加入依赖干扰当前遍历过程。

## 五、用真正的Vue观察分支依赖

::: sandpack#vue3 改动未使用的分支，不重跑这份副作用

@file /src/App.vue [active]

```vue
<script setup>
import { ref, watchEffect } from 'vue';
const enabled = ref(true);
const left = ref(1);
const right = ref(10);
const report = ref('');
let runs = 0;
watchEffect(() => {
  const value = enabled.value ? left.value : right.value;
  runs += 1;
  report.value = `结果：${value}；执行次数：${runs}`;
});
</script>
<template>
  <label><input id="enabled" v-model="enabled" type="checkbox">使用左侧</label>
  <button id="left" type="button" @click="left++">左侧加一</button>
  <button id="right" type="button" @click="right++">右侧加一</button>
  <p>左侧：{{ left }}；右侧：{{ right }}</p>
  <p id="result">{{ report }}</p>
</template>
```

:::

这里观察的是这份 watchEffect，不是声称整个组件对未选中字段没有任何依赖。模板本身也读取了左右值，会建立自己的渲染依赖。

## 六、Proxy不是全部原理

Vue 2 的属性访问器方案、Vue 3 的 Proxy 方案，都是接入读取与写入的一部分。真正的系统还要处理数组、集合、深浅层代理、只读视图、迭代、删除、调度、计算属性、作用域和组件更新。

上面的模型不覆盖这些行为；例如删除属性、数组长度联动不能按普通 set 示例推断。ref 的访问器机制也不能概括成“Vue 3 所有响应式都只靠 Proxy”。

## 七、响应式变化与DOM更新中间还有调度

教学模型立即执行函数，Vue 的组件更新通常还会排队、去重和批处理。连续多次写状态，不意味着每次都立即完成一次屏幕绘制。

从状态追踪到渲染函数生成 VNode，再到 DOM 更新和浏览器绘制，是多个层次。理解这条链，就能把“数据没被追踪”“组件尚未更新”“浏览器还没绘制”区分开来。
