---
title: 前端-Css-知识目录
icon: code
---

# 前端-Css-知识目录

CSS 学习可以分成三条主线：规则怎样生效，元素怎样排布，页面怎样组合。先理解计算与布局，再进入动画、适配和项目实践，知识之间会更容易建立联系。

## 课程总览

### 深入主线

| 主题 | 要能解释的问题 |
| --- | --- |
| [层叠、优先级与继承](./css-cascade-box.md) | 为什么匹配规则没有获胜，继承值是否携带父级权重 |
| [盒模型与尺寸计算](./css-box-sizing.md) | 声明宽度与测量宽度为什么不同，auto与百分比怎样求解 |
| [普通流与布局上下文](./css-normal-flow.md) | 什么参与占位，内部与外部布局怎样区分 |
| [浮动与清浮动](./css-position-float.md) | 行盒为什么避让，清除节点的位置怎样影响高度 |
| [BFC 与布局边界](./css-bfc.md) | 哪些影响被隔离，为什么浮动与绝对定位高度规则不同 |
| [外边距折叠](./css-margin-collapse.md) | 哪些关系会折叠，正负值怎样计算 |
| [定位与包含块](./css-containing-block.md) | 偏移和百分比相对谁，fixed为什么不一定相对视口 |
| [层叠上下文与 z-index](./css-stacking-context.md) | 内部高数值为什么跨不过外部父级排序 |
| [Flex 布局](./css-flex-projects.md) | 基准尺寸、加权收缩、最小尺寸怎样共同决定结果 |
| [Grid 布局](./css-grid.md) | 轨道与区域怎样组织，fr与内容下限怎样相互约束 |
| [响应式与单位](./css-responsive.md) | 单位随谁变化，断点与内容约束怎样配合 |
| [渲染与动画性能](./css-rendering-animation.md) | 变化影响哪些阶段，怎样用实际记录验证成本 |

每篇都包含问题场景、计算或规则推导、反例和可修改实验。布局图用于观察机制，性能结论则需结合实际页面测量。

### 基础与应用

| 章节 | 重点 |
| --- | --- |
| [基础语法](./css.md) | 规则组成、引入方式、颜色与调试 |
| [文字与选择器](./css-text-selectors.md) | 字体、行高、文本对齐与元素关系 |
| [层叠与继承](./css-cascade-box.md) | 伪元素、覆盖关系、显示类型与继承 |
| [间距与背景](./css-spacing-background.md) | 外边距折叠、居中、阴影与背景图片 |
| [列表表格与表单](./css-lists-forms-tables.md) | 结构、继承、列表标记与控件样式 |
| [结构选择器与资源](./css-structure-fonts-position.md) | 结构伪类、字体、图标与精灵图 |
| [定位与浮动](./css-position-float.md) | 包含块、层叠顺序、环绕与清浮动 |
| [BFC 与布局边界](./css-bfc.md) | 自动高度、外边距折叠、浮动隔离与方案选择 |
| [Flex 布局](./css-flex-projects.md) | 轴向、对齐、空间分配与长文本 |
| [变换与动画](./css-transform-animation.md) | 变换原点、过渡、关键帧与行盒对齐 |
| [页面结构](./css-project-structure.md) | 区域拆分、公共样式与首屏布局 |
| [内容组件](./css-project-content.md) | 分类状态、公告省略与卡片覆盖层 |
| [页面整合](./css-project-integration.md) | 样式入口、菜单、模块尺寸与整页检查 |
| [函数与响应式](./css-functions-bfc-media.md) | 自定义属性、计算函数、BFC 与媒体查询 |
| [单位与预处理器](./css-units-less-viewport.md) | 长度单位、像素、Less 与移动视口 |
| [移动适配与 Grid](./css-mobile-grid-project.md) | rem、vw、行列布局与移动页面 |

## 怎样检验理解

能写出属性只是第一步。进一步要能解释它的参照对象、适用元素、是否影响正常流，以及它与其他规则共同作用时怎样计算结果。

每章完成一个小练习，再主动改变内容长度、容器尺寸或父子结构。出现变化后能说清原因，才说明知识可以迁移到真实页面。
