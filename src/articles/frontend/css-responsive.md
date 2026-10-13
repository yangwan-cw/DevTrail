---
title: CSS响应式与单位：从参照对象到布局策略
icon: code
---

# CSS响应式与单位：从参照对象到布局策略

响应式不是把所有 px 换成 rem，也不是准备几个手机宽度就结束。真正的目标是：内容、布局和操作在可用空间变化时仍然成立。

## 不同单位解决不同的参照问题

| 单位 | 常见计算依据 | 容易出现的误解 |
| --- | --- | --- |
| px | CSS 像素 | 不是所有设备上一颗固定物理像素 |
| em | 与元素字号有关；字号属性自身参考父字号 | 所有属性都按父字号计算 |
| rem | 根元素字号 | 天生自动完成移动适配 |
| vw/vh | 相关视口宽高的百分之一 | 始终等于当前可见内容区域 |
| % | 由当前属性定义依据 | 永远相对父元素同名尺寸 |

选择单位前先说清希望“跟谁变化”。文字与局部字号联动可考虑 em；全局排版尺度可用 rem；确实需要跟随视口宽度的尺寸可用 vw。

## em 为什么会越嵌套越大

```css
.parent { font-size: 20px; }
.child { font-size: 1.2em; padding: 1em; }
```

child 字号为 24px，padding 按它自己的字号得到 24px，不是 20px。若后代又显式写 font-size: 1.2em，会继续乘以 1.2；仅继承字号则不会每嵌套一层自动乘一次。

rem 将依据改为根字号，减少层级之间的连乘。但这不意味着任何地方都该用 rem：有些局部组件就是希望间距跟随自己的字号。

## CSS 像素、DPR 与 PPI 不能混用

CSS 像素服务页面布局，物理像素来自显示硬件。DPR 描述两者之间的比例关系，PPI 描述每英寸像素密度。图片资源清晰度与页面几何宽度不是同一个问题。

一台物理宽度 1170 像素的设备，并不要求页面宽度写 1170px。浏览器缩放与设备环境也会影响观察结果，不能只用某台设备的分辨率推导全部布局。

## 百分比必须按属性解释

width 百分比、字号百分比、定位偏移与 translate 百分比有不同依据。普通水平书写模式中，padding 的百分比常按包含块宽度计算，上下 padding 也不能简单当成父高度的百分比。

```css
.ratio { width: 300px; }
.ratio-inner { padding-top: 50%; }
```

这里 padding-top 可为 150px。它解释了一类按宽度建立比例区域的写法，但不能把它推广为任何布局模式和尺寸条件都相同。

## viewport 不是完整适配方案

```html
<meta name="viewport" content="width=device-width, initial-scale=1">
```

此设置帮助移动浏览器建立合适的布局视口。布局视口用于排布，视觉视口描述用户当前看到的区域，缩放或键盘可能改变它们的关系。

设置 viewport 后，固定 1200px 内容仍可能超出手机。它只是入口条件，不会自动改变内部盒模型、长文本和列数。

## rem 与 vw 两套换算的数学关系

375px 设计宽度下，75px 对应 `75 / 375 × 100 = 20vw`。

若 rem 方案约定根字号为“视口宽度 / 10”，375px 下根字号为 37.5px，则 75px 对应 2rem。根字号随宽度线性变化时，2rem 与 20vw 可以具有同样的几何结果。

区别在于变化链路：vw 直接依赖视口；rem 依赖根字号，而根字号又由媒体查询或脚本控制。rem 本身不会主动根据屏幕变化。

### 为什么媒体查询 rem 方案可能阶梯变化

在 375px 与 414px 两个断点设置根字号，只会在跨过断点时变更。中间宽度不自动线性插值。脚本实时计算根字号，才是另一种连续变化方案。

换算插件也只是替换数值，它不知道哪些文本、边框或控件应保留独立约束。全页面机械等比缩放，可能让宽屏文字过大或窄屏操作区域过小。

## 媒体查询应该看内容在哪放不下

```css
.layout { display: flex; gap: 24px; }
.sidebar { flex: 0 0 200px; }
.content { flex: 1; min-width: 0; }
@media (max-width: 700px) {
  .layout { flex-direction: column; }
}
```

700px 不意味着它永远代表“手机”。应依据侧栏、正文最小可读宽度、间距与边框总成本判断何时换布局。

同一个断点前后，还要继续检查内容的最大宽度与溢出。响应式既包括缩小，也包括限制宽屏的过度扩张。

媒体查询中的 em/rem 与普通元素属性不是同一计算环境，相关相对长度依据初始字号等规则计算，不要以为修改页面根字号会按同样方式反向改写断点。

### 实验：同一单位随谁变化

::: sandpack#static 根字号与视口单位的独立变化

@file /index.html [active]

```html
<!DOCTYPE html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>响应式单位实验</title>
<style>
html { font-size: 16px; }
body { margin: 16px; font: 16px/1.6 sans-serif; }
.sample { height: 38px; margin: 8px 0; background: #d9eee5; }
#fixed { width: 160px; }
#root { width: 10rem; background: #f7e6b5; }
#viewport { width: 40vw; background: #e7d9e8; }
output { display: block; }
</style>
<label>根字号 <select id="size"><option>16</option><option>20</option><option>24</option></select> px</label>
<div id="fixed" class="sample">160px</div><div id="root" class="sample">10rem</div><div id="viewport" class="sample">40vw</div>
<output id="result"></output>
<script type="module">
const size = document.querySelector('#size');
function update() {
  document.documentElement.style.fontSize = `${size.value}px`;
  const widths = ['fixed', 'root', 'viewport'].map(id => document.getElementById(id).getBoundingClientRect().width.toFixed(1));
  document.querySelector('#result').textContent = `三个宽度：${widths.join(' / ')}px；视口：${innerWidth}px`;
}
size.addEventListener('change', update);
window.addEventListener('resize', update);
update();
</script></html>
```

:::

修改根字号，只有 rem 区域跟着改变；调整预览窗口宽度，vw 区域改变。px 区域的 CSS 尺寸保持声明值，但页面缩放后的物理显示不能据此认为永远不变。

## 验收时不要只看几个截图

在断点前后连续拖动宽度，检查长标题、宽图片、缺项与输入控件；再测试横竖屏、页面缩放和文字放大。先处理内容约束，再调整单位，避免用 overflow: hidden 把真实问题藏起来。
