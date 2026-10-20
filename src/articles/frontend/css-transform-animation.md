---
title: CSS变换、动画与行盒对齐
icon: code
---

# CSS变换、动画与行盒对齐

变换改变元素的呈现，过渡连接两个状态，关键帧描述一段变化过程。把它们分清，才能判断一个效果需要哪种机制，以及它会不会影响周围布局。

## 变换不会像普通尺寸变更那样推动兄弟元素

```css
.card { transform: translate(12px, 8px) scale(1.05) rotate(2deg); }
```

变换影响呈现，正常流中的原始布局位置不会因此按变换后的外观重新占位。相邻内容可能被遮挡，不能把 scale 当作真实扩展周围布局尺寸。

多个变换的顺序会影响结果。分别交换 translate 和 rotate，观察坐标系统变化，不要假定顺序可任意交换。

## 百分比与变换原点

```css
.host { position: relative; min-height: 240px; }
.centered {
  position: absolute;
  left: 50%; top: 50%;
  transform: translate(-50%, -50%);
}
.rotating { transform-origin: left top; transform: rotate(15deg); }
```

在普通盒元素例子中，定位百分比参考包含块，translate 百分比通常参考自身的变换参考盒，因此可以组合成居中方案。这不是所有布局都必须采用的写法；Flex 居中往往更直接。

## transition 在状态之间插值

```css
.card {
  transform: translateY(0);
  transition: transform 180ms ease, box-shadow 180ms ease;
}
.card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 20px rgb(0 0 0 / 15%);
}
```

过渡需要属性的值发生改变，且该变化能按相应规则处理。显式列出过渡属性，避免 `all` 把后来增加的布局变化也变成动画。

duration 是持续时间，delay 是延迟，timing-function 控制进度。过渡不等于自行循环播放。

## animation 使用关键帧

```css
@keyframes pulse {
  from { transform: scale(1); }
  to { transform: scale(1.06); }
}
.indicator { animation: pulse 900ms ease-in-out infinite alternate; }
```

name 关联关键帧，duration 决定一轮时间，iteration-count 决定次数，direction 决定方向。fill-mode 控制动画前后样式的参与方式，不表示源样式被永久写入。

## 序列帧需要正确资源和 steps

```css
@keyframes frames { to { background-position-x: -600px; } }
.sprite-animation {
  width: 100px; height: 100px;
  background-image: url("../images/six-frames.png");
  animation: frames 600ms steps(6) infinite;
}
```

这段要求一张横向排列六帧、每帧 100px 的资源。资源尺寸与步数必须一致；普通 ease 插值不能代替离散帧跳转。

## vertical-align 处理的是哪一种对齐

```html
<p class="line"><img src="./images/avatar.png" alt="头像"><span>作者名称</span></p>
```

```css
.line img { width: 32px; height: 32px; vertical-align: middle; }
```

默认 baseline 对齐可以导致行内图片下方有空间。middle 也不等于对任意父级做几何中心对齐；它有自己的行内对齐定义。table-cell 也支持相应对齐，但普通块容器不会因为写一条 vertical-align 就让所有子盒居中。

需要消除图片作为行内内容的基线空间时，可以按需求使用 `display: block`，但同时会改变布局参与方式。

## 练习

观察变换前后兄弟元素是否移动；做一个可聚焦的卡片过渡；为提示元素加入关键帧；用图片加文字检查 baseline。动画要服务反馈，不应让操作目标持续移动。
