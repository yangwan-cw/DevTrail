---
title: CSS单位、预处理器与移动视口
icon: code
---

# CSS单位、预处理器与移动视口

长度单位先看计算依据，预处理器先看编译结果，移动布局先看视口。把这三层关系分清，才能避免尺寸换算正确、页面却仍然不符合预期。

## 先问单位参考什么

| 单位 | 常见参考 |
| --- | --- |
| `px` | CSS 像素 |
| `em` | 与元素字体有关，字号自身的计算要特别分析 |
| `rem` | 根元素字号 |
| `vw` | 视口宽度的百分之一 |
| `vh` | 相应视口高度的百分之一 |
| `%` | 由属性定义参考对象，不总是父元素同名尺寸 |

```css
html { font-size: 16px; }
.title { font-size: 1.5rem; }
.panel { width: 80vw; padding: 1rem; }
```

例如根字号为 16px 时，1.5rem 对应 24px；视口宽度为 375px 时，80vw 对应 300px。换算前先明确参照对象。

## CSS 像素、物理像素、DPR 与 PPI

CSS 像素是页面布局单位，设备像素与显示硬件有关。DPR 描述设备像素与 CSS 像素之间的比例关系，PPI 描述每英寸的像素密度。

缩放和设备环境会影响观察结果，不能把某台手机的物理分辨率直接写成页面内容宽度。资源清晰度与页面几何尺寸是两个问题。

## Less 需要编译，不是直接给浏览器换语言

Less 提供变量、嵌套和混入等写法，需要先编译成 CSS，再让页面引用生成文件。检查生成结果，可以直接判断最终选择器和声明是否符合预期。

```less
@accent: #176b5b;
@space: 16px;
.card {
  color: @accent;
  padding: @space;
  .title { font-weight: 700; }
  &:hover { background-color: #e8f4ef; }
}
```

编译后对应的核心 CSS：

```css
.card { color: #176b5b; padding: 16px; }
.card .title { font-weight: 700; }
.card:hover { background-color: #e8f4ef; }
```

`&` 引用当前选择器，不是固定表示父 DOM。嵌套层级过多会扩大耦合和优先级，应控制复杂度。

## 混入与参数

```less
.rounded(@radius: 6px) { border-radius: @radius; }
.card { .rounded(4px); }
.button { .rounded(); }
```

混入复用声明，变量复用值。不能因为可以混入就让每个样式都依赖一串看不见的公共规则。

运算语法要结合 Less 版本，除法等场景可使用明确的括号：

```less
@space: 16px;
.small { padding: (@space / 2); }
```

## 继承、导入与作用域

```less
.base { border: 1px solid #cccccc; }
.card:extend(.base) { padding: 16px; }
```

extend 和 mixin 的生成结果不同，应看编译产物理解选择器复用与声明复制。导入文件还要检查顺序、作用域、重复输出和依赖环，不能只在源文件里看起来简洁。

Sass 也提供预处理能力。SCSS 使用大括号语法，Sass 还提供缩进语法，两者不能按文件扩展名随意混用。浏览器最终仍接收 CSS。

## 移动端视口

```html
<meta name="viewport" content="width=device-width, initial-scale=1">
```

布局视口用于排布文档，视觉视口描述用户当前看到的区域。缩放、键盘和浏览器界面都会让二者关系变化，不能认为每台设备默认都是固定的 980px。

viewport 声明是页面入口设置，不是完整适配方案。不要为了让页面符合某张设计图而禁止用户缩放。

## 练习

同一元素分别用 px、rem 和 vw 设置尺寸，观察根字号和窗口变化；写一个 Less 混入并对照编译产物；最后打开移动模拟器与真实设备检查布局视口、缩放与输入键盘。
