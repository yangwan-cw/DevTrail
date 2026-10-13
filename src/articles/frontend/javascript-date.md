---
title: JavaScript日期时间与倒计时
icon: code
---

# JavaScript日期时间与倒计时

日期表示一个时刻，倒计时表示两个时刻之间的差。混淆时区、单位和计时回调，就会出现“时间差八小时”“越跑越不准”等问题。

## 为什么要用时间戳

“2026年10月14日中午”是面向人的描述；计算需要明确的时刻与单位。JavaScript Date 的时间值通常以毫秒表示与 Unix 纪元的距离，可以比较、相减和格式化。

```js
const start = new Date('2026-10-14T12:00:00+08:00');
console.log(start.getTime());
console.log(start.toISOString()); // 2026-10-14T04:00:00.000Z
```

两种字符串描述同一个时刻，只是时区表达不同。后端若传秒，需要在明确协议之后转换为毫秒；不要看到十位或十三位数字就靠猜测定义单位。

## 本地时间与 UTC 是两套观察方式

getHours 等读取本地时间字段，getUTCHours 读取 UTC 字段；Date 对象不是分别存了两个时刻。用户所在地、运行环境时区和输入偏移，会影响看到的日历字段。

字符串解析应尽量使用明确格式与偏移，避免依赖含糊的本地日期字符串。仅有日期、没有时间与时区的输入，也应先按业务规则解释，而不是期待所有使用者都得到相同显示。

## 构造参数有哪些边界

使用数值参数创建本地日期时，月份从 0 开始。某些越界字段会被规范化，例如超过当月天数可能进入下个月，而不是立即抛错。

Invalid Date 又可能保留为对象，其 getTime 得到 NaN。对象存在不代表日期有效，应检查时间值。

## 格式化不要改变计算层数据

```js
function pad2(value) { return String(value).padStart(2, '0'); }
function formatLocal(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}
```

显示字符串适合页面，时间戳适合相减。不要反复把展示文本解析回 Date，再继续计算，否则可能重新引入格式或时区歧义。

## 倒计时为什么不能只每秒减一

setInterval 的回调不保证每 1000ms 精确执行，页面忙碌或后台限制会导致延后。如果每次回调只把 remaining 减 1，就把回调次数误当成真实经过的秒数。

更稳妥的做法是保存截止时间，每次用截止时间减当前时间，得到新的剩余量。到期后归零并清理定时器，不让负值继续展示。

```js
const deadline = Date.now() + 60_000;
const remainingMs = Math.max(0, deadline - Date.now());
const seconds = Math.ceil(remainingMs / 1000);
```

ceil 让尚未结束的一部分秒显示为剩余一秒；floor 则适合统计完整经过的秒数。取整方式由含义决定，不是随意换一个整数函数。

系统时钟调整可能影响 Date.now。支付或活动截止应以服务端规则为准，前端倒计时只负责反馈，不是授权依据。

### 实验：将一段毫秒差拆成小时分钟秒

::: sandpack#static 时间差的单位与余数

@file /index.html [active]

```html
<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>时间差实验</title><style>body{margin:16px;font:16px/1.6 sans-serif}input{max-width:100%;font:inherit}output{display:block;margin-top:12px}</style>
<label>剩余毫秒 <input id="value" type="number" value="3661000"></label><output id="result"></output>
<script type="module">
const input = document.querySelector('#value');
function update() {
  const ms = Number(input.value);
  if (input.value === '' || !Number.isFinite(ms) || ms > 864000000 || ms < -864000000) {
    document.querySelector('#result').textContent = '请输入有限且合理的毫秒值'; return;
  }
  const total = Math.ceil(Math.max(0, ms) / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total / 60) % 60;
  const seconds = total % 60;
  document.querySelector('#result').textContent = `${hours}小时 ${minutes}分钟 ${seconds}秒`;
}
input.addEventListener('input', update);
update();
</script></html>
```

:::

3661000ms 得到 1小时1分钟1秒；1001ms 按剩余时间规则显示2秒；负值显示0。这里验证单位和取整，真实倒计时再结合 [定时器生命周期](./javascript-timers.md)。

## 日期功能的测试范围

至少覆盖非法日期、跨天、时区偏移、月份起点与结束后的归零。预约、日历和账单中的“天”，也不总等于任意时区下固定的24小时，应先明确业务日历规则。
