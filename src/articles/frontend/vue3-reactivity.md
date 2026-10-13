---
title: ref与reactive：响应式连接怎样建立，又怎样丢失
icon: code
---

# ref与reactive：响应式连接怎样建立，又怎样丢失

Vue 不是周期性检查所有 JavaScript 变量。响应式需要在读取和写入经过受追踪的入口时建立连接。变量名没变，不代表这条连接始终存在。

## 一、普通变量不会因写在setup里就自动响应

```js
import { ref, reactive } from 'vue';
let plainCount = 0;
const count = ref(0);
const form = reactive({ name: '', agreed: false });
plainCount += 1;
count.value += 1;
form.name = '小林';
```

ref 用 `.value` 作为访问入口，既可以保存基本值，也可以保存对象；reactive 返回对象的代理。不要把它们概括成“ref只能放基本类型，reactive才能放对象”。

## 二、为什么ref需要value

数字本身不是可代理属性集合。一个稳定的容器让“读取当前值”和“替换整个值”都能经过追踪入口。

```js
import { ref } from 'vue';
const rooms = ref([]);
rooms.value = [{ id: 1, title: '湖景房' }];
```

这是接口结果整体替换时很自然的模型。`const` 限制的是变量绑定，修改它指向对象的 `.value` 并不违反 JavaScript 的 const 规则。

## 三、代理对象与原对象不是同一个身份

```js
import { reactive } from 'vue';
const raw = { count: 0 };
const state = reactive(raw);
console.log(state === raw); // false
```

通过代理读写，才能正常接入相应追踪。绕开代理修改原对象，不应期待它自动产生与代理写入完全相同的触发效果。

同理，把局部 `state` 重新指向新对象，不会自动更新所有仍持有旧代理的消费者。需要整体替换的业务实体常用 ref 表达，或者保持稳定对象身份并明确更新字段。

## 四、普通解构为什么只留下数字

```js
import { reactive, toRef, toRefs } from 'vue';
const state = reactive({ count: 0, name: '小林' });
const { count: snapshot } = state;
const count = toRef(state, 'count');
const { name } = toRefs(state);
state.count += 1;
console.log(snapshot, count.value); // 0 1
name.value = '小李';
console.log(state.name);           // 小李
```

snapshot 只是取值时复制出的数字；toRef 建立属性访问连接。toRefs 方便返回一组能安全解构的 ref，但它也不是给任意历史快照“恢复响应式”。

对象类型属性解构后仍可能拿到同一个代理对象，内部读写可以继续被追踪，但与外层属性替换的连接已经不同。不能用“解构必定深度失效”一个结论覆盖所有情况。

## 五、用界面比较实时引用和快照

::: sandpack#vue3 同一个字段，三种读取方式

@file /src/App.vue [active]

```vue
<script setup>
import { reactive, toRef } from 'vue';
const state = reactive({ count: 0 });
const { count: snapshot } = state;
const linked = toRef(state, 'count');
</script>
<template>
  <button id="increase" type="button" @click="state.count++">加一</button>
  <pre id="result">代理：{{ state.count }}；属性ref：{{ linked }}；快照：{{ snapshot }}</pre>
</template>
```

:::

## 六、自动解包是有场景限制的便利

模板中的顶层 ref 常可直接用，不必写 `.value`；普通 JavaScript 仍要明确访问。响应式数组或集合里的 ref，以及普通对象的嵌套 ref，不能一概按顶层模板规则推断。

```js
import { reactive, ref } from 'vue';
const list = reactive([ref(1)]);
console.log(list[0].value); // 1
```

## 七、readonly、shallowRef和判断工具各有用途

readonly 提供受约束的访问视图，不意味着原始拥有者再也不能更新数据。shallowRef 适合大型外部实例等只追踪顶层替换的场景，内部深层修改不会自动获得完整深度响应。

`isRef`、`isReactive`、`isReadonly` 用于辨认，`unref` 用于统一读取普通值或 ref；它们不能替代数据所有权设计。`toRaw` 更不是让代码长期绕开追踪写入的通行证。

## 八、Props解构要考虑编译器版本

普通 reactive 对象解构的规则，与新版 `script setup` 中对 `defineProps()` 解构的编译转换不同。Vue 3.5 及之后支持相应响应式 Props 解构，不能拿旧版本经验断言所有 props 解构必定失去响应式。

但向外部函数传递一个已经取出的普通值，仍不会自动变成可追踪来源。需要持续观察时，传 getter 或明确的 ref，并确认项目实际版本及编译环境。
