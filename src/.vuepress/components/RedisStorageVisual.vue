<script setup>
import {computed, ref} from 'vue'

const props = defineProps({
  view: {type: String, default: ''},
  model: {type: Object, default: null},
  title: {type: String, default: ''},
  steps: {type: Array, default: null},
})

const expanded = ref(false)
const trace = ref(0)
const activeStep = computed(() => props.steps?.[trace.value])
const logicalViews = {
  'string-logic': {key: 'order:42:status', type: 'String', items: ['paid']},
  'hash-logic': {
    key: 'order:42:detail',
    type: 'Hash',
    items: ['status → paid', 'amount_cents → 9900', 'currency → CNY']
  },
  'list-logic': {key: 'shipment:queue', type: 'List', items: ['LPOP ←', 'order:42', 'order:43', 'order:44', '← RPUSH']},
  'set-logic': {
    key: 'promo:visitors',
    type: 'Set',
    items: ['1001', '1002'],
    note: '重复写入 1001 后，集合仍只有两个成员。'
  },
  'zset-logic': {
    key: 'product:hot',
    type: 'Sorted Set',
    items: ['第 1 名 · product:42 · 25 分', '第 2 名 · product:43 · 20 分']
  },
  'stream-logic': {
    key: 'order:events',
    type: 'Stream',
    items: ['1710000000000-0 · 订单 42 paid', '1710000000001-0 · 订单 43 paid'],
    note: 'ID 为示意值。真实 ID 以 XADD 响应为准。'
  },
}
const logical = computed(() => props.model ?? logicalViews[props.view])
const traceSteps = [
  '从最高层的头节点出发。下一项是 40，已经超过 30，先下降一层。',
  '中间层可以跳到 20。下一跳是 40，于是从 20 下降到底层。',
  '底层从 20 走到 25，再走到 30，命中目标。实际定位成员还需考虑同分成员的字典序。',
]

const fields = [
  {key: 'status', value: 'paid'},
  {key: 'amount_cents', value: '9900'},
  {key: 'currency', value: 'CNY'},
]
</script>

<template>
  <figure class="storage">
    <template v-if="activeStep">
      <figcaption>{{ title }}</figcaption>
      <div class="blocks" role="group" :aria-label="title">
        <button
            v-for="(step, index) in steps"
            :key="step.label"
            type="button"
            :aria-pressed="trace === index"
            @click="trace = index"
        >
          {{ step.label }}
        </button>
      </div>
      <div aria-live="polite">
        <div class="layers">
          <div v-for="row in activeStep.rows" :key="row[0]" class="layer">
            <strong>{{ row[0] }}</strong>
            <code v-for="(cell, index) in row.slice(1)" :key="index" class="cell">{{ cell }}</code>
          </div>
        </div>
        <p>{{ activeStep.note }}</p>
      </div>
    </template>

    <template v-else-if="logical">
      <figcaption><code>{{ logical.key }}</code> · {{ logical.type }} 逻辑视图</figcaption>
      <div class="blocks">
        <code v-for="item in logical.items" :key="item" class="cell">{{ item }}</code>
      </div>
      <p v-if="logical.note">{{ logical.note }}</p>
    </template>

    <template v-else-if="view === 'string'">
      <figcaption>String 对象如何存下数字和字节串</figcaption>
      <div class="layers">
        <div class="layer"><strong>int</strong><span class="cell">对象头</span><span class="cell">整数值 1</span></div>
        <div class="layer"><strong>embstr · 一次分配</strong><span class="cell">对象头</span><span class="cell">SDS 头 · 长度 4</span><span
            class="cell">p a i d</span></div>
        <div class="layer"><strong>raw · 分开分配</strong><span class="cell">对象头</span><span
            aria-hidden="true">→</span><span class="cell">SDS 头与字节内容</span></div>
      </div>
    </template>

    <template v-else-if="view === 'hash'">
      <figcaption>同一个 Hash 的两种内存布局</figcaption>
      <button type="button" :aria-pressed="expanded" @click="expanded = !expanded">
        {{ expanded ? '恢复初始示意' : '模拟加入 80 字节的 note' }}
      </button>
      <div aria-live="polite">
        <strong>{{ expanded ? 'hashtable · 按字段名定位桶' : 'listpack · 字段名和值交替排列' }}</strong>
        <div v-if="!expanded" class="pack">
          <div v-for="field in fields" :key="field.key" class="pair">
            <code>{{ field.key }}</code><span>{{ field.value }}</span>
          </div>
        </div>
        <div v-else class="buckets">
          <div v-for="field in [...fields, { key: 'note', value: '80 字节' }]" :key="field.key" class="bucket">
            <code>{{ field.key }}</code><span aria-hidden="true">→</span><span>{{ field.value }}</span>
          </div>
        </div>
        <p v-if="!expanded"><code>[总字节数 | 条目数] → [编码与内容 | backlen] × N → [结束标记]</code></p>
        <p>{{
            expanded ? '布局已转换，TYPE 仍返回 hash。桶位置仅作示意。' : '查找 currency 时，Redis 可在这段连续内存里逐项比较字段名。'
          }}</p>
      </div>
    </template>

    <template v-else-if="view === 'list'">
      <figcaption>Quicklist 把长队列分成多个块</figcaption>
      <div class="blocks">
        <div class="node"><strong>头节点</strong><code>order:42</code><code>order:43</code></div>
        <span class="link" aria-label="双向链接">↔</span>
        <div class="node"><strong>中间节点</strong><code>order:44</code><code>order:45</code></div>
        <span class="link" aria-label="双向链接">↔</span>
        <div class="node"><strong>尾节点</strong><code>order:46</code><code>order:47</code></div>
      </div>
      <p><code>LPOP</code> 在头节点取走 <code>order:42</code>。<code>RPUSH</code> 优先把任务加入尾端，尾块容量不足时再增加节点。
      </p>
    </template>

    <template v-else-if="view === 'set'">
      <figcaption>整数集合怎样存放用户 ID</figcaption>
      <div class="blocks">
        <span class="cell">头部：整数宽度、成员数</span>
        <span class="cell">1001</span><span class="cell">1002</span><span class="cell">1005</span>
      </div>
      <p>成员从小到大连续排列。查 1002 时先看中间项；插入 1003 时给它腾出位置，把 1005
        后移。图中补了一个成员用于展示移动。</p>
    </template>

    <template v-else-if="view === 'zset'">
      <figcaption>跳表如何定位 30 分</figcaption>
      <div class="blocks" role="group" aria-label="选择查找步骤">
        <button v-for="(step, index) in traceSteps" :key="step" type="button" :aria-pressed="trace === index"
                @click="trace = index">
          {{ ['从最高层开始', '跳到 20', '下到底层'][index] }}
        </button>
      </div>
      <div class="skip-grid" aria-label="跳表各层示意">
        <div class="skip-row" :class="{ 'current-layer': trace === 0 }">
          <strong>高层</strong><span class="cell">头</span><span class="skip-arrow across">⟶</span><span
            class="cell">40</span>
        </div>
        <div class="skip-row" :class="{ 'current-layer': trace === 1 }">
          <strong>中层</strong><span class="cell">头</span><span class="skip-arrow to-middle">⟶</span><span
            class="cell">20</span><span class="skip-arrow from-middle">⟶</span><span class="cell">40</span>
        </div>
        <div class="skip-row" :class="{ 'current-layer': trace === 2 }">
          <strong>底层</strong><span class="cell">头</span><span>→</span><span class="cell">10</span><span>→</span><span
            class="cell">20</span><span>→</span><span class="cell">25</span><span>→</span><span
            class="cell">30</span><span>→</span><span class="cell">40</span>
        </div>
      </div>
      <p aria-live="polite">{{ traceSteps[trace] }}</p>
    </template>

    <template v-else-if="view === 'stream'">
      <figcaption>Stream 的数据块和待确认记录</figcaption>
      <div class="blocks">
        <div class="node"><strong>基数树索引</strong><code>1710000000000-0</code><code>1710000000100-0</code></div>
        <span class="link" aria-hidden="true">→</span>
        <div class="node">
          <strong>相邻消息共用数据块</strong><span>块一：订单 42、43 支付</span><span>块二：订单 44 支付</span></div>
      </div>
      <div class="pending"><strong>shipping 组的待确认记录</strong><span><code>worker-1</code> 已领取订单 42，等待 <code>XACK</code></span>
      </div>
      <p>确认操作移除待确认记录。订单 42 的消息仍在数据块中，由保留策略决定何时裁剪。</p>
    </template>
  </figure>
</template>

<style scoped>
.storage {
  --border: var(--vp-c-divider, #d8dde4);
  --surface: var(--vp-c-bg-alt, #f5f7fa);
  margin: 1.25rem 0;
  padding: 1rem;
  border: 1px solid var(--border);
  border-radius: .8rem;
  background: var(--surface);
}

figcaption {
  margin-bottom: .75rem;
  font-weight: 700;
}

button {
  margin-bottom: .75rem;
  padding: .35rem .65rem;
  border: 1px solid var(--border);
  border-radius: .4rem;
  background: var(--vp-c-bg, white);
  color: inherit;
  font: inherit;
  cursor: pointer;
}

button[aria-pressed="true"] {
  border-color: var(--vp-c-accent, #2a61a6);
}

.pack, .buckets, .blocks, .layer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: .45rem;
  margin-top: .45rem;
}

.pair, .bucket, .node, .pending, .layer {
  padding: .5rem .65rem;
  border: 1px solid var(--border);
  border-radius: .45rem;
  background: var(--vp-c-bg, white);
}

.pair, .bucket {
  display: flex;
  flex-wrap: wrap;
  gap: .45rem;
  align-items: center;
}

.pack {
  gap: 0;
}

.pack .pair {
  border-radius: 0;
}

.pack .pair:first-child {
  border-start-start-radius: .45rem;
  border-end-start-radius: .45rem;
}

.pack .pair:last-child {
  border-start-end-radius: .45rem;
  border-end-end-radius: .45rem;
}

.node, .pending {
  display: grid;
  gap: .3rem;
}

.node {
  flex: 1 1 8rem;
}

.link {
  color: var(--vp-c-text-mute, #465264);
}

.cell {
  padding: .3rem .45rem;
  border: 1px solid var(--border);
  border-radius: .35rem;
  background: var(--vp-c-bg, white);
}

.skip-grid {
  display: grid;
  gap: .4rem;
  overflow-x: auto;
}

.skip-row {
  display: grid;
  grid-template-columns: 2.4rem repeat(5, minmax(1.8rem, 1fr) .8rem) minmax(1.8rem, 1fr);
  align-items: center;
  min-width: 20rem;
  gap: .12rem;
  padding: .35rem;
  border: 1px solid var(--border);
  border-radius: .4rem;
  text-align: center;
}

.skip-row .cell {
  padding-inline: .15rem;
}

.skip-arrow {
  color: var(--vp-c-text-mute, #465264);
}

.across {
  grid-column: 3 / 12;
}

.to-middle {
  grid-column: 3 / 6;
}

.from-middle {
  grid-column: 7 / 12;
}

.current-layer {
  border-color: var(--vp-c-accent, #2a61a6);
}

.pending {
  margin-top: .65rem;
}

.storage p {
  margin-bottom: 0;
}
</style>
