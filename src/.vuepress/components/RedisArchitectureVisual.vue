<script setup>
import {computed, ref} from 'vue'

defineProps({
  view: {type: String, required: true},
})

const retained = ref(true)
const phase = ref(0)

const shards = [
  {key: 'A', label: '槽 0–5460'},
  {key: 'B', label: '槽 5461–10922'},
  {key: 'C', label: '槽 10923–16383'},
]

const failover = [
  {
    title: '正常运行',
    roles: ['主节点', '副本 → 6390', '副本 → 6390'],
    tones: ['active', 'replica', 'replica'],
    detail: '订单服务写入 6390，6391 和 6392 接收复制数据。',
  },
  {
    title: '主节点下线',
    roles: ['不可达', '等待晋升', '副本，旧上游不可达'],
    tones: ['danger', 'warning', 'replica'],
    detail: '6390 和 S1 停止。S2、S3 都认定 6390 下线，一方获得两票授权。',
  },
  {
    title: '副本接管',
    roles: ['不可达', '新主节点', '副本 → 6391'],
    tones: ['danger', 'active', 'replica'],
    detail: '6391 晋升。应用向 Sentinel 查询 shop，重连 6391 后恢复写入。',
  },
  {
    title: '旧主恢复',
    roles: ['副本 → 6391', '主节点', '副本 → 6391'],
    tones: ['replica', 'active', 'replica'],
    detail: '6390 重新上线，Sentinel 将它配置为 6391 的副本。',
  },
]

const current = computed(() => failover[phase.value])
</script>

<template>
  <figure v-if="view === 'capacity'" class="redis-visual">
    <figcaption>30 GB 数据在单主和三主下如何放置</figcaption>
    <div class="capacity-card card">
      <strong>单主 · 容量 16 GB</strong>
      <div class="meter danger" aria-hidden="true"><span style="width: 100%"></span></div>
      <span>需要 30 GB，超出容量 14 GB</span>
    </div>
    <div class="arrow" aria-hidden="true">↓</div>
    <div class="cards">
      <div v-for="port in [7000, 7001, 7002]" :key="port" class="capacity-card card">
        <strong>{{ port }} · 容量 16 GB</strong>
        <div class="meter active" aria-hidden="true"><span style="width: 62.5%"></span></div>
        <span>存储约 10 GB</span>
      </div>
    </div>
    <p class="note">示意按三片均匀分布。实际用量取决于各槽中 Key 的数量和大小。</p>
  </figure>

  <figure v-else-if="view === 'placement'" class="redis-visual">
    <figcaption>复制与分片如何放置数据</figcaption>
    <div class="comparison">
      <div class="card group">
        <strong>复制 · 每个节点保存同一份数据</strong>
        <div v-for="node in ['主节点 6390', '副本 6391', '副本 6392']" :key="node" class="data-node">
          <span>{{ node }}</span>
          <div class="blocks">
            <span v-for="shard in shards" :key="shard.key" class="block" :data-shard="shard.key">{{ shard.key }}</span>
          </div>
        </div>
      </div>
      <div class="card group">
        <strong>分片 · 每个主节点负责一部分数据</strong>
        <div v-for="(shard, index) in shards" :key="shard.key" class="data-node">
          <span>主节点 {{ 7000 + index }}</span>
          <div class="blocks">
            <span class="block" :data-shard="shard.key">{{ shard.key }} · {{ shard.label }}</span>
          </div>
        </div>
      </div>
    </div>
    <p class="note">A、B、C 表示三块数据。集群中每块数据还可以单独配置副本。</p>
  </figure>

  <figure v-else-if="view === 'backlog'" class="redis-visual">
    <figcaption>副本缺少 1001–1200，主节点还保留哪些字节？</figcaption>
    <div class="controls" aria-label="选择主节点保留范围" role="group">
      <button type="button" :aria-pressed="retained" @click="retained = true">保留 901–1200</button>
      <button type="button" :aria-pressed="!retained" @click="retained = false">只保留 1101–1200</button>
    </div>
    <div class="cards byte-ranges" aria-label="示意字节范围">
      <div class="card" :class="retained ? 'replica' : 'muted'">
        <strong>901–1000</strong><span>{{ retained ? '副本已经收到' : '已覆盖，副本已收到' }}</span></div>
      <div class="card" :class="retained ? 'active' : 'danger'">
        <strong>1001–1100</strong><span>{{ retained ? '可补发' : '已覆盖，无法补发' }}</span></div>
      <div class="card active"><strong>1101–1200</strong><span>可补发</span></div>
    </div>
    <p class="note" aria-live="polite">{{
        retained ? 'CONTINUE：缺失字节仍完整保留，只补发 1001–1200。' : 'FULLRESYNC：缺失范围中有一段已经被覆盖，重新发送快照和后续变更。'
      }}</p>
  </figure>

  <figure v-else-if="view === 'sentinel'" class="redis-visual">
    <figcaption>Sentinel 切换时，三个 Redis 节点各自是什么角色？</figcaption>
    <div class="controls" aria-label="选择故障阶段" role="group">
      <button v-for="(entry, index) in failover" :key="entry.title" type="button" :aria-pressed="phase === index"
              @click="phase = index">{{ entry.title }}
      </button>
    </div>
    <div class="cards" aria-live="polite">
      <div v-for="(role, index) in current.roles" :key="index" class="card state" :class="current.tones[index]">
        <strong>{{ 6390 + index }}</strong>
        <span>{{ role }}</span>
      </div>
    </div>
    <p class="note">{{ current.detail }}</p>
  </figure>
</template>

<style scoped>
.redis-visual {
  --line: var(--vp-c-divider, #d8dde4);
  --surface: var(--vp-c-bg-alt, #f7f8fa);
  --quiet: var(--vp-c-text-mute, #596574);
  margin: 1.25rem 0 1.5rem;
  padding: clamp(.75rem, 3vw, 1.15rem);
  border: 1px solid var(--line);
  border-radius: .85rem;
  background: var(--surface);
}

figcaption {
  font-weight: 700;
  margin-bottom: .85rem;
}

.cards, .comparison {
  display: grid;
  gap: .55rem;
}

.cards {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 8.5rem), 1fr));
}

.comparison {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
}

.card {
  padding: .7rem .8rem;
  border: 1px solid var(--line);
  border-radius: .6rem;
  background: var(--vp-c-bg, white);
}

.capacity-card, .state, .byte-ranges .card {
  display: grid;
  gap: .3rem;
}

.capacity-card > span, .state > span, .byte-ranges .card > span, .data-node > span {
  color: var(--quiet);
  font-size: .86rem;
}

.meter {
  height: .75rem;
  overflow: hidden;
  border-radius: .35rem;
  background: var(--surface);
}

.meter span {
  display: block;
  height: 100%;
  background: var(--status);
  border-radius: inherit;
}

.arrow {
  text-align: center;
  line-height: 1.8;
  color: var(--quiet);
}

.note {
  margin: .7rem 0 0;
  font-size: .86rem;
}

.group {
  display: grid;
  gap: .5rem;
}

.data-node {
  display: grid;
  gap: .25rem;
}

.blocks {
  display: flex;
  gap: .25rem;
}

.block {
  flex: 1;
  padding: .3rem;
  text-align: center;
  color: white;
  border-radius: .3rem;
}

.block[data-shard="A"] {
  background: #2256b8;
}

.block[data-shard="B"] {
  background: #08786f;
}

.block[data-shard="C"] {
  background: #9c4c00;
}

.active {
  --status: #16834a;
}

.replica {
  --status: #2e69bd;
}

.danger {
  --status: #cc3539;
}

.warning {
  --status: #b76a10;
}

.muted {
  --status: var(--quiet);
}

.state, .byte-ranges .card {
  border-top: .26rem solid var(--status);
}

.controls {
  display: flex;
  flex-wrap: wrap;
  gap: .4rem;
  margin-bottom: .65rem;
}

.controls button {
  padding: .4rem .65rem;
  border: 1px solid var(--line);
  border-radius: .45rem;
  background: var(--vp-c-bg, white);
  color: inherit;
  font: inherit;
  font-size: .86rem;
  cursor: pointer;
}

.controls button[aria-pressed="true"] {
  border-color: var(--vp-c-accent, #2256b8);
  box-shadow: inset 0 0 0 1px var(--vp-c-accent, #2256b8);
  font-weight: 700;
}
</style>
