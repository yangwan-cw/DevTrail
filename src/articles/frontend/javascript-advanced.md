---
title: JavaScript高级知识主线
icon: code
---

# JavaScript高级知识主线

高级 JavaScript 的重点，不是认识更多生僻语法，而是能够解释代码为什么这样运行，并为状态、异步、对象关系和资源生命周期设计清楚的边界。

基础语法和 DOM 操作可先从 [JavaScript知识主线](./javascript.md) 开始。下面按运行模型、对象组织、异步协作与工程工具展开，每个主题都包含代码推演和可操作的实验。

## 十个核心难点

这些主题需要连起来理解：作用域决定读取哪份状态，this决定调用接收者，原型决定属性查找；Promise定义完成契约，事件循环决定就绪工作何时执行；模块、绑定和可达性又决定数据何时可用、由谁持有。

| 重点专题 | 核心疑问 | 深度文章 |
| --- | --- | --- |
| 作用域与闭包 | 函数执行完了，为什么变量还在？ | [名字查找、共享绑定与状态存活](./javascript-advanced-scope.md) |
| this的指向 | 同一函数换一种调用，为什么接收者变化？ | [调用表达式、箭头、bind与构造调用](./javascript-advanced-this.md) |
| 原型与原型链 | `class`、`prototype`与`__proto__`是什么关系？ | [属性查找、遮蔽、实例链与静态链](./javascript-advanced-prototypes.md) |
| 异步与事件循环 | 为什么有时then先执行，有时定时器先执行？ | [就绪时机、入队与渲染边界](./javascript-advanced-event-loop.md) |
| Promise与async/await | 为什么await了，任务仍没等完？ | [结果与错误传播](./javascript-advanced-promises.md)、[完成契约与循环等待](./javascript-advanced-async.md) |
| 类型转换与相等比较 | 为什么空数组宽松等于false，却又是真值？ | [转换分支与逐步推演](./javascript-advanced-coercion.md) |
| 对象引用与拷贝 | 为什么改了副本，原对象也变化？ | [参数、共享身份、对象图与草稿隔离](./javascript-advanced-clone.md) |
| 变量提升与暂时性死区 | 为什么var得到undefined，let却报错？ | [声明、初始化、赋值与遮蔽](./javascript-advanced-hoisting.md) |
| 模块机制 | 导入变量是副本吗，循环依赖为什么报错？ | [实时绑定、模块求值与CommonJS对照](./javascript-advanced-modules.md) |
| 内存与垃圾回收 | 组件已经卸载，为什么旧数据还在？ | [保留路径、资源清理与堆快照定位](./javascript-advanced-memory.md) |

每篇按问题、机制、代码推演、工程场景与边界展开。遇到异步旧状态问题，可以从闭包一路追到完成契约；遇到循环依赖错误，可以从模块链接一路追到暂时性死区，而不是孤立背输出。

## 交互与异步可靠性

| 重点专题 | 核心疑问 | 深度文章 |
| --- | --- | --- |
| 事件传播与事件委托 | 点内部图标为什么父容器也收到，停止传播能取消导航吗？ | [传播路径、默认动作与组件归属](./javascript-advanced-events.md) |
| DOM操作与渲染时机 | DOM已经改了为什么屏幕没更新，读取尺寸为什么可能同步计算？ | [状态、几何、渲染机会与读写分组](./javascript-advanced-dom-render.md) |
| 请求竞态与取消 | 旧结果、旧错误与旧finally为什么会影响新页面？ | [最新意图、提交凭证与取消](./javascript-advanced-request-races.md) |
| 防抖与节流 | 首尾怎么执行，参数和this怎样保存，取消与flush有何区别？ | [完整实现与调用生命周期](./javascript-advanced-debounce.md) |

搜索功能会同时用到这四项：输入事件建立新意图，防抖延迟启动，请求拥有者检查提交资格，DOM更新再进入浏览器渲染流程。它们不是四个互相替代的优化技巧。

## 运行模型与函数能力

| 文章 | 需要解决的问题 |
| --- | --- |
| [this绑定与调用适配](./javascript-advanced-this.md) | 方法取出为什么丢失接收者，bind与箭头函数如何选择 |
| [执行上下文与词法环境](./javascript-advanced-execution.md) | 调用顺序与变量查找为什么不是同一条链 |
| [作用域与闭包](./javascript-advanced-scope.md) | 名字查找、共享绑定与快照如何区分 |
| [变量提升与暂时性死区](./javascript-advanced-hoisting.md) | 名字已属于作用域，为什么还不能读取 |
| [内存与垃圾回收](./javascript-advanced-memory.md) | 如何沿保留路径定位生命周期失配 |
| [纯函数柯里化与函数组合](./javascript-advanced-functional.md) | 如何拆出可测试的规则，再按需要复用计算 |

## 对象模型与语言表达

| 文章 | 需要解决的问题 |
| --- | --- |
| [属性描述符与对象约束](./javascript-advanced-descriptors.md) | 可写、可枚举和可配置分别控制什么 |
| [原型查找与继承设计](./javascript-advanced-prototypes.md) | 共享方法、属性遮蔽与实例数据如何安排 |
| [class继承与super语义](./javascript-advanced-classes.md) | 实例和静态能力沿哪条链继承 |
| [现代语法与数据边界](./javascript-advanced-modern-syntax.md) | 默认值与可选链如何保留合法的0和false |
| [类型转换与相等比较](./javascript-advanced-coercion.md) | 运算符怎样选择转换分支 |
| [模块机制与实时绑定](./javascript-advanced-modules.md) | 导入、解构、默认导出与循环依赖如何运行 |
| [SetMap与弱引用集合](./javascript-advanced-collections.md) | 对象身份、业务唯一性与元数据持有如何区分 |
| [ProxyReflect与接收者语义](./javascript-advanced-proxy.md) | 拦截入口与receiver如何影响访问器内部行为 |

## 异步与调度

| 文章 | 需要解决的问题 |
| --- | --- |
| [Promise状态与链式传播](./javascript-advanced-promises.md) | 返回值、跟随关系与错误如何决定下一段 |
| [Promise并发聚合与失败策略](./javascript-advanced-promise-composition.md) | 全部可用、逐项展示与首个可用分别选什么 |
| [迭代协议与生成器](./javascript-advanced-iterators.md) | 如何统一遍历并按需生产值 |
| [async与await的控制流](./javascript-advanced-async.md) | 顺序表达如何避免无意串行和遗漏错误 |
| [事件循环与微任务顺序](./javascript-advanced-event-loop.md) | 回调何时就绪，微任务何时入队 |
| [事件传播与委托](./javascript-advanced-events.md) | 捕获、冒泡、默认行为与组件边界如何组织 |
| [DOM操作与渲染时机](./javascript-advanced-dom-render.md) | 写入DOM、读取几何与看到画面为何不同步 |
| [请求竞态与取消](./javascript-advanced-request-races.md) | 旧操作何时失去提交结果与收尾的资格 |

## 数据与工程工具

| 文章 | 需要解决的问题 |
| --- | --- |
| [WebStorage与缓存边界](./javascript-advanced-storage.md) | 存储失败、结构版本与缓存可信度如何处理 |
| [正则匹配与结构提取](./javascript-advanced-regexp.md) | 查找、校验、提取如何分工 |
| [防抖节流与调用生命周期](./javascript-advanced-debounce.md) | 高频触发保留哪次调用，如何取消与收尾 |
| [深拷贝与对象图](./javascript-advanced-clone.md) | 环、共享关系与特殊类型如何约定 |
| [事件总线与订阅清理](./javascript-advanced-event-bus.md) | 解耦之后如何管理契约、异常与注销 |
| [HTTP语义与XHR请求生命周期](./javascript-advanced-http-xhr.md) | 传输、HTTP与业务结果为何要分层判断 |
| [Fetch响应处理与取消](./javascript-advanced-fetch.md) | 响应体消费、解析、超时和取消如何衔接 |

## 把知识放回实际问题

搜索建议需要防抖，但还要处理响应乱序；组件状态可以由闭包保留，但卸载时要结束订阅和计时器；接口能返回 JSON，但仍要分辨 HTTP 状态和业务协议。这些知识不是各自独立的题目，而是在同一个功能里共同决定正确性。
