---
title: Vue项目分层：页面、组件、接口与Store各管什么
icon: code
---

# Vue项目分层：页面、组件、接口与Store各管什么

首页往往同时包含导航、城市、日期、分类、列表和加载反馈。如果所有请求和交互都放进一个页面文件，后续每次修改都要理解整页。分层的价值是缩小改动范围，而不是提前制造复杂目录。

## 一、先按职责给文件一个位置

- `src/`
  - `main.js`
  - `App.vue`
  - `router/index.js`
  - `services/client.js`
  - `services/city.js`
  - `services/rooms.js`
  - `stores/search.js`
  - `composables/usePagedList.js`
  - `components/AppTabBar.vue`
  - `views/home/HomeView.vue`
  - `views/home/components/SearchBox.vue`
  - `views/city/CityView.vue`
  - `views/detail/DetailView.vue`
  - `assets/images/`
  - `assets/styles/`

页面负责组织一次用户任务，业务组件表达某个区域的交互，services 描述接口契约，store 持有确实跨页面共享的事实，组合函数封装有状态的可复用逻辑。

文件较少时不用机械复制所有目录。边界随真实变化建立，比空目录层级更有价值。

## 二、导航高亮不要维护第二份路由状态

```vue
<script setup>
const tabs = [{ path: '/home', title: '首页' }, { path: '/favorites', title: '收藏' }];
</script>
<template>
  <nav aria-label="主导航">
    <RouterLink v-for="tab in tabs" :key="tab.path" :to="tab.path">{{ tab.title }}</RouterLink>
  </nav>
</template>
```

点击时单独设置 currentIndex，浏览器返回时却没更新它，就会出现高亮和页面不一致。优先让导航状态从当前路由派生。

是否显示底部栏，也可以由路由 meta 表达，而不是把所有页面路径散落在 App 中逐个比较。布局属于壳层，页面不必反复手动通知底部栏“现在该隐藏”。

## 三、资源引用应让构建工具看得见

```js
import homeIcon from './assets/images/home.png';
const tabs = [{ id: 'home', icon: homeIcon }];
```

Vite 中不要照搬依赖 Webpack 特定转换的动态 require。少量资源用显式导入，批量资源可以按构建工具支持的 glob 等机制组织。任意运行时字符串不一定能让构建器推断出所有文件。

## 四、引入组件库之前先判断公开接口

移动组件库能减少基础交互的重复工作，但版本、引入方式、样式依赖和无障碍行为都需要核对。Vant 等库不同主版本的模型名字和组件参数不应混抄。

优先用组件 props、公开插槽与主题变量；其次才是在局部范围内使用 `:deep()` 调整确有必要的内部样式。深度覆盖依赖内部类名，升级时更容易失效。

```css
/* 主题变量示意，具体变量名由选用的组件库版本决定 */
.app-theme { --brand-color: #087f5b; }
```

基础重置应克制，避免全局规则破坏表单焦点、语义元素和第三方组件。重置的目的不是把浏览器可用行为全部清零。

## 五、数据什么时候应该进入Store

城市和日期被首页、搜索页、工具栏共同使用，可以评估一个搜索条件 store。仅详情页内部展开的说明，不需要因为“数据来自接口”就进入全局 store。

接口层返回可预期的数据结构；页面层表达 loading、空、失败和成功；Store 的动作再负责确实跨页面共享的流程。不要让一个底层请求函数直接操作任意弹窗和路由。

## 六、组件抽取先找变化轴

房间卡片可以按明确的展示类型拆分，公共标题组件可以用 props 与插槽表达变化。不要为每个字段都生成一层组件，也不要把完全不同的业务区域塞进几十个布尔开关的“万能卡片”。

组件是否通用，要看接口是否稳定，而不是名称是否叫 common。真正项目级共享和跨项目基础能力，应当有不同的依赖边界。

## 七、用工具验证状态流向

开发工具里检查：谁持有状态，props 是否变化，事件是否发出，store 动作是否执行。Network 检查真实参数和响应。编辑器警告则要区分版本配置与真实模板错误，不应通过关闭全部模板检查来获得“没有红线”的工程。
