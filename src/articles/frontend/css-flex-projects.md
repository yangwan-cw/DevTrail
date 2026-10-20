---
title: CSS Flex与网页布局实战
icon: code
---

# CSS Flex与网页布局实战

Flex 的关键不是背属性表，而是先确定主轴和交叉轴，再分清容器与子项各管什么。掌握这些关系后，导航、内容列表和操作栏就能用同一套布局思路处理。

## 从浮动转向 Flex

浮动适合理解旧页面布局和图文环绕。常规一维排列可以使用 Flex，让容器管理对齐、间距与剩余空间。

```html
<div class="toolbar"><span>订单列表</span><button type="button">刷新</button></div>
```

```css
.toolbar { display: flex; justify-content: space-between; align-items: center; gap: 16px; }
```

设置 `display: flex` 的元素是 flex container，直接参与其布局的子项是 flex items，不是所有深层后代都变成伸缩项。

## 主轴与交叉轴

```css
.row { display: flex; flex-direction: row; }
.column { display: flex; flex-direction: column; }
```

主轴由 `flex-direction` 决定，所以它不是永远水平。`justify-content` 管理主轴上的空间分配，`align-items` 管理交叉轴上项目的对齐。

| 容器属性 | 主要作用 |
| --- | --- |
| `flex-direction` | 主轴方向 |
| `flex-wrap` | 是否允许换行 |
| `flex-flow` | 方向与换行缩写 |
| `justify-content` | 主轴分布 |
| `align-items` | 项目交叉轴对齐 |
| `align-content` | 多行整体在交叉轴中的分布 |

`align-content` 不能代替 `align-items`。它用于可换行的 Flex 容器，对行整体进行分布；需要交叉轴存在可分配空间才能观察明显效果。

## flex item 怎样伸缩

### 先确定基准尺寸，再分配空间

Flex 不是看到 flex: 1 就把所有元素直接等分。它先确定主轴基准尺寸，再比较容器可用空间，决定增长还是收缩，之后还要处理最小、最大尺寸约束。

例如容器内容宽度 500px，两个子项基准分别为 200px、400px，没有 gap、外边距、边框内边距干扰，且 min-width: 0。总需求 600px，缺少 100px，所以进入收缩，而不是增长。

### shrink 为什么不是按数字等分

两个子项 flex-shrink 都为 1，但收缩权重还乘以它们的内部基准尺寸。权重是 200 与 400，所以分别承担约 33.33px 和 66.67px，最终约为 166.67px、333.33px。

若简单各减 50px，会得到 150px、350px，不符合这个无额外限制的例子。大的项目分担更多负空间，正是比例收缩的关键。

### grow 分配的是剩余部分

若容器改为 800px，同样的基准尺寸总共 600px，就有 200px 正剩余空间。grow 为 1:2 时，这 200px 按 1:2 分配，结果约为 266.67px 与 533.33px。

这个例子最终恰好也是 1:2，因为基准尺寸本身同样是 1:2，不能据此认为 grow 总是决定最终宽度比例。若基准改为 200px、200px，同样在 800px 容器中按 1:2 增长，结果约为 333.33px、466.67px，并不是 1:2。

必须把原有基准尺寸一起算进去。若增长因子之和不足 1，还有可能只分配部分自由空间，不能把所有取值都理解成总会铺满。

### 约束会让项目冻结，再重新分配

如果第一项有 min-width: 190px，它不能按刚才的目标缩到 166.67px。布局需要尊重下限，相关项目受约束后，再把剩余负空间分配给尚可收缩的项目。

这解释了为什么有时公式看起来没错，最终宽度却不同：你忽略了最小尺寸、最大尺寸、内容最小宽度或其他盒模型成本。

![Flex负空间按基准尺寸加权分配，基准400px的子项比200px的子项承担更多收缩](./assets/css-layout/flex-space-allocation.png)

图中没有 gap 和边框成本，专门保留最纯粹的数字关系。实际项目要先扣除间距，再把约束纳入推导。

```css
.workspace { display: flex; gap: 16px; }
.sidebar { flex: 0 0 200px; }
.content { flex: 1 1 0; min-width: 0; }
```

三个值依次对应 grow、shrink、basis。`grow` 参与分配正剩余空间，`shrink` 参与负剩余空间处理，`basis` 提供主轴初始尺寸依据。

收缩不是只按 shrink 数字等分，还会结合项目的基准尺寸等因素。内容的最小尺寸限制也会影响结果，所以文本区域经常需要审慎设置 `min-width: 0`。

### basis、width 与 flex: 1

当 flex-basis 是明确的非 auto 值，它提供主轴基准；auto 会进一步参考主轴尺寸属性和内容等条件。flex-direction: column 时主轴变为纵向，不能继续只盯 width。

flex: 1 是缩写，常见浏览器展开为 1 1 0%。它与 flex: auto 的 1 1 auto 不同，也不是 width: 100%。百分比 basis 在主轴尺寸不确定时，还可能与明确的长度 0 表现不同。

日常排查把三个子属性分别展开，往往比反复尝试 flex: 1 更容易看懂。

### 为什么长文本会让 shrink 看起来失效

Flex 子项默认的自动最小尺寸可能保留内容最小宽度。长而不可断的文本让这个下限很大，即使 shrink 允许收缩，也会被下限拦住。

min-width: 0 是允许横向项进一步收缩，不是自动给文本省略号。文本还要自己处理换行或溢出。纵向 Flex 场景常需要关注对应的 min-height，而不是永远只加 min-width。

### 实验：增长、加权收缩与下限

::: sandpack#static Flex先算基准再分配空间

@file /index.html [active]

```html
<!DOCTYPE html>
<html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Flex空间分配实验</title>
<style>
body { margin: 16px; font: 16px/1.6 sans-serif; }
select { max-width: 100%; }
.viewport { overflow: auto; margin-top: 12px; }
#row { display: flex; width: 500px; }
.item { min-width: 0; height: 70px; }
#a { flex: 1 1 200px; background: #d9eee5; }
#b { flex: 1 1 400px; background: #f7e6b5; }
output { display: block; margin-top: 12px; }
</style>
<label>条件 <select id="mode"><option value="shrink">500px：两个shrink为1</option><option value="grow">800px：grow为1和2</option><option value="limit">500px：第一项最小190px</option></select></label>
<div class="viewport"><div id="row"><div id="a" class="item">基准200px</div><div id="b" class="item">基准400px</div></div></div>
<output id="result"></output>
<script type="module">
const mode = document.querySelector('#mode');
const row = document.querySelector('#row');
const a = document.querySelector('#a');
const b = document.querySelector('#b');
function update() {
  row.style.width = mode.value === 'grow' ? '800px' : '500px';
  b.style.flexGrow = mode.value === 'grow' ? '2' : '1';
  a.style.minWidth = mode.value === 'limit' ? '190px' : '0';
  document.querySelector('#result').textContent = `最终宽度：${a.getBoundingClientRect().width.toFixed(2)}px / ${b.getBoundingClientRect().width.toFixed(2)}px`;
}
mode.addEventListener('change', update);
update();
</script></html>
```

:::

三种结果约为 166.67/333.33、266.67/533.33、190/310px。窄屏中实验区域允许内部滚动，避免为了适配屏幕而改变需要验证的固定数值条件。

## 对齐只处理相应轴上的可用空间

justify-content 不是任何时候都能看见效果。如果子项增长已经用完剩余空间，space-between 就没有同样的自由空间可分配。子项 auto margin 也会先吸收相应自由空间，影响之后的对齐。

align-items 管子项在所在行交叉轴上的对齐，align-content 管可换行容器里的行整体分布。设置容器高度却没有多余空间，或容器为 nowrap，都不能期待 align-content 像 align-items 一样工作。

stretch 也不是无条件拉伸任意子项：明确的交叉轴尺寸、上下限等会参与判断。先确认方向与自由空间，再看属性名。

`order` 改变视觉排列，不应借它让阅读顺序和键盘顺序与内容意义明显不一致。`align-self` 可让一个项目覆盖容器的默认交叉轴对齐。

## 长文本省略与 Flex

```html
<div class="song"><a class="song-title" href="/songs/1">一首名字非常长的歌曲</a><span>03:40</span></div>
```

```css
.song { display: flex; gap: 12px; }
.song-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
```

Flex 项目中的长文本可能撑开布局。省略号需要受约束的宽度、溢出与不换行等条件，单写 `text-overflow` 不会完成全部效果。

## 多列最后一行不要盲目 space-between

```css
.cards { display: flex; flex-wrap: wrap; gap: 16px; }
.card { flex: 0 0 calc((100% - 32px) / 3); }
```

如果最后一行项目不足，`space-between` 可能让它们分布到两边。固定列宽加 gap，或改用合适的 Grid，可以让布局目标更明确。窄屏还要改变列数，不应让三列一直硬挤。

## 网易云案例拆成哪些部分

| 区域 | 练习重点 |
| --- | --- |
| 顶部 logo、导航、右侧操作 | 内容宽度、Flex、文字和背景资源 |
| 轮播图片、指示器、左右按钮 | 图片尺寸、定位参考、按钮状态 |
| 主区域与侧栏 | 大布局、公共宽度、边界 |
| 歌手与推荐列表 | 公共列表项、长文本和图片 |
| 新碟与排行榜 | 重复组件、操作按钮、hover 状态 |

精灵图与分片背景按钮的坐标依赖实际资源，不能机械照抄。先用下面的代码观察布局关系，再替换图片和按钮素材。

```html
<section class="music-section">
  <header class="section-header"><h2>推荐歌曲</h2><a href="/songs">查看全部</a></header>
  <ol class="ranking">
    <li><a class="song-title" href="/songs/1">第一首歌</a><button type="button">播放</button></li>
    <li><a class="song-title" href="/songs/2">第二首歌</a><button type="button">播放</button></li>
  </ol>
</section>
```

```css
.section-header { display: flex; align-items: center; justify-content: space-between; }
.ranking { margin: 0; padding: 0; list-style: none; }
.ranking li { display: flex; align-items: center; gap: 12px; padding: 12px; }
.ranking li:nth-child(even) { background-color: #e8f4ef; }
.ranking .song-title { flex: 1; min-width: 0; }
```

按钮只是界面示例，播放和轮播需要后续脚本或已有播放器，CSS 不会自动实现真实播放。

## 练习

制作工具条、两栏正文和三列列表。插入非常长的名称，调整容器宽度，再改变 direction；观察对齐、收缩、最后一行及溢出。最后将重复标题和按钮样式集中维护。
