---
title: JavaScript知识主线
icon: code
---

# JavaScript知识主线

JavaScript 学习可以分成三条主线：语言怎样处理数据与行为，浏览器怎样连接文档与交互，页面怎样用状态组织实际功能。

## 语言与数据

| 主题 | 要解释的问题 |
| --- | --- |
| [基础语法与运行环境](./javascript-runtime.md) | 语言、引擎与环境的区别，声明与页面状态怎样连接 |
| [数据类型与数值边界](./javascript-types.md) | 类型正确为何不代表业务有效，NaN与浮点误差怎样处理 |
| [类型转换与运算符](./javascript-coercion.md) | 拼接、短路、宽松比较分别怎样决定结果 |
| [分支循环与算法思维](./javascript-control-flow.md) | 条件顺序、终止条件与边界怎样影响正确性 |
| [函数参数递归与回调](./javascript-functions.md) | 输入输出、副作用、递归返回与回调时机怎样约定 |
| [作用域闭包与循环绑定](./javascript-scope.md) | 查找沿哪条关系，函数读取共享绑定还是独立环境 |
| [对象引用与数据建模](./javascript-objects.md) | 对象身份、参数赋值与浅复制为什么不同 |
| [this与对象创建](./javascript-this-constructor.md) | 接收者由哪种调用决定，new改变了什么 |
| [包装类型字符串与数字工具](./javascript-builtins.md) | 方法是否改变输入，结果类型与失败边界是什么 |
| [数组与高阶函数](./javascript-arrays.md) | 列表修改、身份查找、排序与回调怎样组织 |
| [日期时间与倒计时](./javascript-date.md) | 时间戳、时区、单位与真实经过时间怎样区分 |

## 文档与交互

| 主题 | 要解释的问题 |
| --- | --- |
| [DOM节点模型与查询](./javascript-dom-query.md) | 文本节点为什么影响导航，集合是否跟随DOM变化 |
| [DOM属性表单与安全呈现](./javascript-dom-attributes.md) | 初始属性与当前状态为何不同，文本与HTML怎样区分 |
| [DOM变更几何与滚动](./javascript-dom-mutation.md) | 创建移动克隆有什么区别，尺寸与坐标如何测量 |
| [事件流与事件委托](./javascript-events.md) | target与currentTarget、传播与默认行为分别负责什么 |
| [鼠标键盘表单与加载事件](./javascript-browser-events.md) | 输入不等于按键，整体边界与文档时机怎样处理 |
| [定时器与生命周期](./javascript-timers.md) | 延迟为什么不精确，怎样避免重复任务与遗漏清理 |
| [BOM与JSON数据边界](./javascript-bom-json.md) | 地址历史与页面怎样一致，解析为何不等于校验 |

## 状态与实战

| 主题 | 要解释的问题 |
| --- | --- |
| [购物车与多条件筛选](./javascript-cart-filter.md) | 稳定身份、整数金额、交并关系与派生列表怎样维护 |
| [轮播与交互状态设计](./javascript-carousel.md) | 多个入口怎样共享索引，暂停原因与任务句柄为何分开 |

先阅读解释，预测实验输出，再修改边界条件。能说明为什么得到这个结果、怎样迁移到真实页面，比只记住某个API名字更重要。
