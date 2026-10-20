---
title: 城市与日期选择：跨页面状态和接口参数怎样保持一致
icon: code
---

# 城市与日期选择：跨页面状态和接口参数怎样保持一致

在城市页选择杭州，返回首页仍显示广州；工具栏显示新日期，搜索却发旧日期。这些问题通常不是控件没响应，而是同一份业务事实被复制到了不同位置。

## 一、共享条件与临时草稿分开

已确认的城市、入住日期和离店日期，可以由统一搜索状态持有。选择器打开后的临时选择则可以是局部草稿，取消时丢弃，确认时一次提交。

```js
// stores/search.js
import { defineStore } from 'pinia';
export const useSearchStore = defineStore('search', {
  state: () => ({ city: null, checkIn: '', checkOut: '' }),
  actions: {
    selectCity(city) { this.city = { id: String(city.id), name: city.name }; },
    confirmDates(checkIn, checkOut) {
      const nights = calendarNights(checkIn, checkOut);
      if (nights < 1) throw new Error('离店日期必须晚于入住日期');
      this.checkIn = checkIn;
      this.checkOut = checkOut;
    },
  },
});

function dateDay(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('日期格式应为YYYY-MM-DD');
  const [year, month, day] = value.split('-').map(Number);
  if (year < 1000) throw new Error('日期超出示例支持范围');
  const time = Date.UTC(year, month - 1, day);
  const date = new Date(time);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new Error('日期不存在');
  }
  return time / 86400000;
}
export function calendarNights(start, end) { return dateDay(end) - dateDay(start); }
```

这里计算的是两个日历日期的天数差，用 UTC 只是建立一致的日序号，不表示住宿业务按 UTC 时区营业。真实日期范围和酒店所在地规则应由业务确定。

## 二、为什么不能简单除以本地24小时

当地时间可能存在夏令时切换，两个本地午夜不一定恰好相差固定的 24 小时。先区分“日历日期”与“时间瞬间”，住宿晚数通常是前者。

展示可以格式化成“10月16日”，提交仍保留完整日期。不要从展示文本反向拼装接口参数，跨年时会丢年份。

## 三、城市分组应该随当前选择派生

```js
import { computed, ref } from 'vue';
const activeGroup = ref('domestic');
const groups = ref({});
const currentGroup = computed(() => groups.value[activeGroup.value] ?? { hotCities: [], cities: [] });
const indexes = computed(() => currentGroup.value.cities.map(group => group.letter));
```

只在 setup 中执行一次 `const currentGroup = groups.value[activeGroup.value]`，得到的不是自动重算表达式。数据异步回来、选项随后切换时，需要派生连接，而不是某次取值。

索引栏来自实际分组数据。不要写死 A 到 Z 再让用户点击不存在的组；热门分组也要与索引和实际锚点保持一致。

## 四、回显读取共享状态，不靠历史事件重放

选择动作先更新共享条件，再按应用导航策略返回。首页重新显示时读取 store 的当前城市，不依赖“刚才发过一个选择事件”才能恢复。

路由返回栈不一定存在，因此直接进入城市页后完成选择，也要有合理兜底去向。

## 五、定位只能辅助，不能阻断手工选择

```js
export function locate() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('当前环境不支持定位'));
    navigator.geolocation.getCurrentPosition(
      position => resolve({ latitude: position.coords.latitude, longitude: position.coords.longitude }),
      error => reject(error),
      { timeout: 8000, maximumAge: 60000 },
    );
  });
}
```

定位需要环境支持与用户授权，可能超时或被拒绝。得到经纬度不等于得到业务城市 ID，仍需适当转换；用户拒绝后应能继续手工选城。

## 六、点击搜索时创建一次参数快照

```js
function buildSearchQuery(search) {
  if (!search.city) throw new Error('请先选择城市');
  if (calendarNights(search.checkIn, search.checkOut) < 1) throw new Error('请选择有效日期');
  return { cityId: search.city.id, checkIn: search.checkIn, checkOut: search.checkOut };
}
```

参数对象明确后，再交给路由或接口层。让请求使用本次确认的条件，而不是在请求异步过程的不同阶段反复读取随时变化的共享对象。

刷新恢复、URL分享和本地持久化属于额外策略：恢复时同样要校验，不能因为数据曾由自己的页面保存就默认永远有效。
