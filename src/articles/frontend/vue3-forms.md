---
title: 表单与v-model：双向绑定不是绕过数据流
icon: code
---

# 表单与v-model：双向绑定不是绕过数据流

表单有两条方向：状态变化要更新输入框，用户输入又要更新状态。`v-model` 把常见连接方式缩写了，但没有取消这两条方向，也没有自动完成业务校验。

## 一、文本输入可以先拆成两步

```vue
<script setup>
import { ref } from 'vue';
const name = ref('小林');
</script>
<template>
  <input :value="name" @input="name = $event.target.value">
</template>
```

对普通文本框，常用简写是 `<input v-model="name">`。但不能把所有原生控件都概括成 `value + input`：复选框、单选框、下拉框使用的属性和事件各有对应规则。

Vue 以绑定的 JavaScript 状态作为数据来源。写在 HTML 的初始 `value` 或 `checked`，不应与绑定状态争当第二个默认值。

## 二、不同控件对应不同数据形状

| 控件 | 常见模型 |
| --- | --- |
| 文本框、textarea | 字符串 |
| 单个checkbox | 布尔值，或明确配置的true-value/false-value |
| 多个checkbox共用数组 | 被选中项的value集合 |
| radio | 当前选中项的value |
| 多选select | 选中值的数组 |

`value="1"` 是字符串，`:value="1"` 可以绑定数字。对象也可以作为绑定值，但跨接口提交时要明确序列化字段，不要直接把整个组件状态发给服务端。

## 三、用一个完整表单观察结果

::: sandpack#vue3 文本、复选框和选择框

@file /src/App.vue [active]

```vue
<script setup>
import { computed, ref } from 'vue';
const name = ref('');
const agreed = ref(false);
const skills = ref([]);
const cityId = ref('');
const canSubmit = computed(() => !!name.value.trim() && agreed.value && !!cityId.value);
const submitted = ref(false);
</script>
<template>
  <form @submit.prevent="submitted = true">
    <p><label>姓名 <input id="name" v-model.trim="name"></label></p>
    <label><input id="vue" v-model="skills" type="checkbox" value="Vue">Vue</label>
    <label><input v-model="skills" type="checkbox" value="JavaScript">JavaScript</label>
    <p><label>城市
      <select id="city" v-model="cityId">
        <option disabled value="">请选择</option>
        <option value="hz">杭州</option>
        <option value="sz">深圳</option>
      </select>
    </label></p>
    <label><input id="agree" v-model="agreed" type="checkbox">同意提交</label>
    <button id="submit" type="submit" :disabled="!canSubmit">提交</button>
  </form>
  <pre id="result">{{ JSON.stringify({ name, skills, cityId, submitted }, null, 2) }}</pre>
</template>
```

:::

## 四、修饰符只处理输入过程的一部分

`.trim` 处理输入首尾空白，`.lazy` 改用相应 change 时机同步，`.number` 尝试转换数值。空输入或无法有效转换时，仍可能得到不是预期数字的值。

```js
function validateCount(value) {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 99;
}
```

给数量加 `.number`，不能替代这个验证。输入法组合输入时，文本同步行为也与普通逐键输入不同；不要一见界面暂未同步就再加一套互相竞争的事件监听。

## 五、组件v-model是一个明确的接口约定

父组件写 `<NameInput v-model="name" />`，常见契约是传入 `modelValue`，监听 `update:modelValue` 后更新父状态。不是子组件获得了直接修改父变量的特权。

```vue
<!-- NameInput.vue -->
<script setup>
defineProps({ modelValue: { type: String, default: '' } });
const emit = defineEmits(['update:modelValue']);
</script>
<template>
  <input :value="modelValue" @input="emit('update:modelValue', $event.target.value)">
</template>
```

命名模型如 `v-model:title` 对应 `title` 与 `update:title`。较新版本也可以用 `defineModel()` 声明模型，使用前应确认项目 Vue 版本；先理解展开后的契约，就不会把语法糖误解为双向共享任意数据。

## 六、提交边界必须再验证

按钮禁用、必填提示和格式化都属于客户端交互。服务端仍需验证身份、字段、范围和业务约束。提交时创建明确的请求对象，避免把加载状态、错误信息和临时选项一起发送。
