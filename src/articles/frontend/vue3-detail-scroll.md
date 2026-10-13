---
title: 详情页与滚动联动：数据适配、地图实例和位置恢复
icon: code
---

# 详情页与滚动联动：数据适配、地图实例和位置恢复

详情页真正复杂的地方，不是区域多，而是这些区域在不同时间准备好：接口先回来，组件随后挂载，图片继续加载，地图还在初始化。滚动位置与选项高亮依赖的布局也会随之变化。

## 一、先把接口结构转换为页面模型

```js
export function groupPictures(pictures = []) {
  const groups = new Map();
  for (const picture of pictures) {
    const key = String(picture.category);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(picture);
  }
  return [...groups].map(([category, items]) => ({ category, items }));
}
```

轮播当前索引、分类名称、分类内计数都可以从明确模型派生。不要在 template 的每个角落重复拆多层接口路径，接口改字段时会变成满页修改。

可选字段采用合理后备值，必需字段缺失则进入明确错误状态。到处加可选链只能避免部分异常，不能证明页面显示的业务内容正确。

## 二、统一详情分区，但不要抹平业务差异

标题、分隔、更多入口可以由区域组件处理，内容通过 slot 注入。设施、房东、评论、须知仍应有各自的数据接口，不必硬塞进同一份万能 schema。

轮播指示器使用组件公开的插槽参数，不要通过查询内部 DOM 类名猜当前页。空图片列表时也要处理，不能直接访问 `pictures[active].category`。

## 三、滚动到底是谁在滚动

| 滚动主体 | 位置读取 | 可视区域 |
| --- | --- | --- |
| 页面窗口 | window.scrollY等 | window.innerHeight等 |
| 内部容器 | element.scrollTop | element.clientHeight |

监听了内部容器，却从 document 读位置，通常会得到一直不变或含义错误的值。点击跳转时也必须操作同一个滚动主体。

## 四、先统一坐标，再查当前区域

对内部容器，可把分区顶部转换到该容器的滚动内容坐标：

```js
export function sectionTop(container, section) {
  return section.getBoundingClientRect().top
    - container.getBoundingClientRect().top
    - container.clientTop
    + container.scrollTop;
}

export function activeSection(tops, scrollTop, headerHeight = 0) {
  let active = -1;
  const position = scrollTop + headerHeight;
  for (let index = 0; index < tops.length; index += 1) {
    if (tops[index] > position) break;
    active = index;
  }
  return active;
}
```

tops 按分区顺序升序排列。返回 -1 表示还没到第一个区域；越过最后一个区域则保留最后索引。不能在前置区域还没到达时，错误地默认选中最后一项。

偏移方式的前提是普通布局关系；涉及变换缩放等场景还应重新确认坐标换算。`offsetTop` 相对的是 offsetParent，不一定是你正在滚动的容器。

## 五、点击选项和滚动监听不要互相触发跳转

```js
function jumpTo(container, section, headerHeight) {
  const max = Math.max(0, container.scrollHeight - container.clientHeight);
  const target = Math.min(max, Math.max(0, sectionTop(container, section) - headerHeight));
  container.scrollTo({ top: target, behavior: 'smooth' });
}
```

用户点击触发 jumpTo；滚动监听只更新 active，不反过来再调用 jumpTo。否则平滑滚动经过中间区域时，高亮变化可能不断引发新跳转。

若产品要求滚动过程中保持目标选项高亮，需要明确区分“用户选择目标”与“当前观察区域”，并考虑中断、触底与滚动结束，不能只依赖一个固定几百毫秒计时器。

## 六、分区位置会变，不能只测量一次

接口、图片、折叠内容、字体和窗口尺寸都会改变布局。DOM 更新后可重新测量，必要时结合 ResizeObserver，并在结束时断开观察。

滚动事件中反复交错读布局与写样式，会引入性能问题。使用明确的调度或节流策略，将测量和更新分批处理，且取消未完成的回调。

## 七、地图属于组件拥有的外部实例

下面以已经加载好、版本匹配的百度地图 GL SDK 为前提；不包含 SDK 下载与密钥配置，也不应复制他人的访问密钥：

```vue
<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
const props = defineProps({ longitude: Number, latitude: Number });
const container = ref(null);
const error = ref('');
let map;
onMounted(() => {
  const sdk = window.BMapGL;
  if (!sdk || !Number.isFinite(props.longitude) || !Number.isFinite(props.latitude)) {
    error.value = '地图尚未准备好或坐标无效';
    return;
  }
  map = new sdk.Map(container.value);
  map.centerAndZoom(new sdk.Point(props.longitude, props.latitude), 15);
});
onUnmounted(() => {
  // 按选用SDK的实例释放接口清理，同时移除自己注册的监听
  if (typeof map?.destroy === 'function') map.destroy();
  map = undefined;
});
</script>
<template>
  <p v-if="error" role="status">{{ error }}</p>
  <div ref="container" style="height: 280px" aria-label="房间位置地图"></div>
</template>
```

真实应用还要处理 SDK 异步就绪、加载失败、坐标系转换与 props 更新。地图容器存在但高度为 0、SDK 尚未加载、坐标不匹配，都可能表现为空白，不能一概归因于 Vue 没更新。

## 八、返回列表时恢复的是正确页面的位置

KeepAlive 保存实例，不自动保证所有滚动容器恢复到预期位置。记录对应列表的滚动值，返回后等数据与 DOM 足以承载该位置，再恢复。

初次进入、从详情返回和切换搜索条件应使用不同策略；切换城市通常不应沿用旧列表的深层滚动位置。窗口滚动可结合路由 scrollBehavior，内部容器则需要自己的生命周期管理。
