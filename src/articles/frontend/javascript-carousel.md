---
title: JavaScript轮播与交互状态设计
icon: code
---

# JavaScript轮播与交互状态设计

上一项、下一项、指示器与自动切换如果各写一套规则，很容易出现内容、标题和选中标记不同步。轮播的核心不是定时器，而是一份统一的当前状态。

## 为什么先保存索引再统一渲染

index 表达当前数据项，所有入口只改变 index，然后由同一个 render 更新内容与指示状态。图片、文本和标题都应该从同一项数据取值，而不是各自维护一个当前位置。

![上一项下一项指示器与定时器都更新同一索引，再统一更新内容与选中状态](./assets/javascript/carousel-state.png)

这也适用于标签切换、消息展示和其他单项浏览。多个入口共享状态，才能明确解释“现在是哪一项”。

## 首尾边界怎样计算

```js
function normalize(index, count) {
  return ((index % count) + count) % count;
}
```

JavaScript 的余数可能为负，不能直接用 -1 % 3 作为最后一项索引。上述规范化将有效结果限制在 0 到 count - 1，但 count 为 0 时必须另行处理，不能先除以零再补救。

只有一项时通常不需要自动切换；空数据时应有明确空状态，避免访问不存在的 slide.title。

## 手动切换后如何安排自动节奏

如果用户刚点下一项，旧 interval 很快又触发下一项，阅读时间就不稳定。可以约定手动操作重置下一次调度，但必须清掉已有任务，避免越点越快。

进入区域或键盘焦点停留时暂停，离开后按规则恢复，有助于让用户稳定阅读和操作。不同暂停原因可能同时存在，不应只用一个模糊的 paused 来覆盖所有原因。

## 暂停原因与任务句柄分开

是否允许自动切换，由开关、悬停、焦点与页面可见性共同决定；timerId 则记录现在有没有一个实际任务。两种信息并不是同一个字段。

统一同步调度时，先清除旧任务，再在所有条件允许时启动新的一个。重复入口不会累积任务；页面不再需要轮播时，再清理监听与计时关系。

### 实验：所有入口保持同一份状态

::: sandpack#static 轮播索引与自动切换的统一状态

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>轮播状态实验</title><style>body{margin:16px;font:16px/1.6 sans-serif}button{font:inherit}#content{min-height:90px;background:#d9eee5;padding:16px;margin:12px 0}#dots button[aria-current=true]{font-weight:bold;background:#f7e6b5}output{display:block;margin-top:12px}</style>
<section id="carousel" aria-label="文章浏览">
  <label><input id="auto" type="checkbox">自动切换</label>
  <div id="content" aria-live="polite"></div>
  <button id="prev" type="button">上一项</button><button id="next" type="button">下一项</button><div id="dots"></div>
</section><output id="result"></output>
<script type="module">
const slides = [{ title: '作用域', text: '先找绑定，再解释读取结果。' }, { title: '事件', text: '区分目标、路径与处理责任。' }, { title: '状态', text: '让多个入口使用同一份数据。' }];
const root = document.querySelector('#carousel');
const auto = document.querySelector('#auto');
const dots = document.querySelector('#dots');
const pause = { hover: false, focus: false, hidden: document.hidden };
let index = 0, timerId = null;
for (let i = 0; i < slides.length; i += 1) {
  const button = document.createElement('button'); button.type = 'button'; button.textContent = String(i + 1); button.dataset.index = String(i); button.setAttribute('aria-label', `第${i + 1}项`); dots.append(button);
}
function render() {
  const slide = slides[index];
  document.querySelector('#content').textContent = slide ? `${slide.title}：${slide.text}` : '暂无内容';
  Array.from(dots.children).forEach((button, position) => button.setAttribute('aria-current', String(position === index)));
  document.querySelector('#result').textContent = `当前：${index + 1}/${slides.length}；自动任务：${timerId === null ? '停止' : '运行'}`;
}
function stop() { if (timerId !== null) clearInterval(timerId); timerId = null; }
function sync() {
  stop();
  if (auto.checked && !pause.hover && !pause.focus && !pause.hidden && slides.length > 1) {
    timerId = setInterval(() => { index = (index + 1) % slides.length; render(); }, 1500);
  }
  render();
}
function select(position) {
  if (slides.length === 0) return;
  index = ((position % slides.length) + slides.length) % slides.length; sync();
}
document.querySelector('#prev').addEventListener('click', () => select(index - 1));
document.querySelector('#next').addEventListener('click', () => select(index + 1));
dots.addEventListener('click', event => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest('button[data-index]');
  if (button && dots.contains(button)) select(Number(button.dataset.index));
});
auto.addEventListener('change', sync);
root.addEventListener('mouseenter', () => { pause.hover = true; sync(); });
root.addEventListener('mouseleave', () => { pause.hover = false; sync(); });
root.addEventListener('focusin', () => { pause.focus = true; sync(); });
root.addEventListener('focusout', event => { if (!root.contains(event.relatedTarget)) { pause.focus = false; sync(); } });
document.addEventListener('visibilitychange', () => { pause.hidden = document.hidden; sync(); });
window.addEventListener('pagehide', stop);
sync();
</script></html>
```

:::

第一项向前回到第三项，第三项向后回到第一项，指示器与正文同步。开启自动切换后，鼠标与键盘焦点留在区域内都会暂停；移开并失焦后按条件恢复。

代码使用文本内容来观察状态关系。换成图片数据时，仍由同一 index 选择资源与说明，并额外处理加载失败、替代文本和稳定尺寸；不要再给图片独立维护第二个索引。

## 动画不应该掩盖状态错误

先保证无动画时切换正确，再添加适合的过渡。连续操作需要定义是否取消、合并或限制变化，不能让旧动画结束后把新状态覆盖回去。

## 真正完成前还要检查

测试空数据、单项、首尾切换、连续操作、重复启动、悬停与焦点、页面隐藏恢复，以及资源失败。轮播体现的是状态协调能力，不是只会调用 setInterval。
