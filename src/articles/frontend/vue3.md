---
title: Vue3知识主线：从模板到状态、路由与项目交付
icon: code
---

# Vue3知识主线：从模板到状态、路由与项目交付

学习 Vue 的主线不是记住多少 API，而是把四件事连接起来：状态由谁持有，界面怎样依赖它，变化如何跨组件传播，资源什么时候创建和回收。

![组件、路由、共享状态和接口围绕用户任务协作，最终形成可部署产物](./assets/vue3/application-flow.png)

## 一、基础：先用状态准确表达界面

| 文章 | 重点问题 |
| --- | --- |
| [声明式界面与应用入口](./vue3-start.md) | 为什么不再到处手动同步DOM |
| [模板语法与绑定](./vue3-template.md) | 文本、属性、HTML和表达式分别有什么边界 |
| [事件与条件渲染](./vue3-events-conditions.md) | 隐藏与移除为什么影响输入和实例状态 |
| [列表与key](./vue3-lists.md) | 排序后备注为什么跟错对象 |
| [computed与派生状态](./vue3-computed.md) | 缓存怎样工作，为什么getter不做请求 |
| [watch与副作用清理](./vue3-watch.md) | 新旧值、深度监听、调度和过期请求 |
| [表单与v-model](./vue3-forms.md) | 双向绑定背后的输入输出契约 |
| [购物车状态设计](./vue3-cart.md) | 数量、删除、总价与空状态怎样保持一致 |

## 二、组件与组合：建立明确边界

| 文章 | 重点问题 |
| --- | --- |
| [单文件组件与工程入口](./vue3-components.md) | 编译版、运行时、注册与工程路径 |
| [Props与自定义事件](./vue3-props-events.md) | 谁拥有数据，子组件怎样提出修改意图 |
| [插槽与作用域](./vue3-slots.md) | 父级内容怎样使用子级提供的数据 |
| [跨层通信](./vue3-provide.md) | Provide/Inject、事件总线与Store怎样选择 |
| [生命周期与模板Ref](./vue3-lifecycle.md) | DOM什么时候存在，外部资源谁来清理 |
| [动态组件与KeepAlive](./vue3-keepalive.md) | 实例缓存、异步加载与后台任务如何区分 |
| [ref与reactive](./vue3-reactivity.md) | 响应式连接在哪里，解构和替换怎样影响它 |
| [Composition API与组合函数](./vue3-composables.md) | 复用逻辑时怎样同时管理副作用与销毁 |

## 三、路由与数据：处理共享和异步边界

| 文章 | 重点问题 |
| --- | --- |
| [Vue Router基础](./vue3-router.md) | URL、历史、参数与实例复用 |
| [守卫与动态路由](./vue3-router-guards.md) | 导航控制、循环跳转与真实授权边界 |
| [Vuex状态管理](./vue3-vuex.md) | 维护既有工程的state、mutation、action和模块 |
| [Pinia状态管理](./vue3-pinia.md) | storeToRefs、动作、重置与实例隔离 |
| [Axios请求分层](./vue3-axios.md) | 实例、拦截器、取消、并发与错误传播 |

## 四、实战与原理：把机制放回真实问题

| 文章 | 重点问题 |
| --- | --- |
| [项目分层与组件库接入](./vue3-project-structure.md) | 页面、组件、接口、Store怎样分工 |
| [城市与日期状态](./vue3-search-state.md) | 选择回显、定位、日历差与参数快照 |
| [分页加载状态机](./vue3-pagination.md) | 重复触发、失败重试、切换条件和旧响应 |
| [详情与滚动联动](./vue3-detail-scroll.md) | 数据适配、区域定位、地图与返回恢复 |
| [指令、Teleport与插件](./vue3-directives.md) | 扩展行为怎样选择合适入口 |
| [Render函数与JSX](./vue3-render.md) | VNode和模板背后的渲染表达 |
| [Transition与列表动画](./vue3-transitions.md) | 进入、离开、移动和结束时机 |
| [响应式原理](./vue3-reactivity-principles.md) | 对象属性依赖、分支清理与调度层次 |
| [移动适配与部署验收](./vue3-deployment.md) | 产物路径、深层刷新、缓存与交付检查 |

## 五、代码阅读约定

基础先用 Options API 认识状态和模板，后续以 Composition API 与单文件组件组织逻辑。代码中的“片段”需要放入相应上下文；交互示例则提供完整的运行文件。

Vue 示例以 Vue 3.5 系列验证，路由采用 Vue Router 4，状态管理同时解释 Vuex 4 与 Pinia。涉及新版本编译宏的地方会说明前提，不把旧版本规则当作永久结论。

教学用的微型响应式模型只解释机制，不替代生产库。接口请求、地图SDK和服务器配置也分别写明环境前提，不把模拟效果当成真实外部服务。

掌握每一篇时，都试着回答：这里有几份事实，谁能修改，谁依赖它，失败和离开页面时会发生什么。能回答这些问题，比机械复制配置和代码更接近独立开发。
