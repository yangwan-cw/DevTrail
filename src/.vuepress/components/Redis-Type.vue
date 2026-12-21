<script setup>
const dataTypes = ['String', 'Hash', 'List', 'Set', 'ZSet']
const dataStructures = ['SDS', 'Hashtable', 'Listpack', 'Quicklist', 'Intset', 'Skiplist']
</script>

<template>
  <figure class="redis-type" aria-label="Redis 数据类型与底层数据结构">
    <div class="redis-type__node redis-type__root">数据类型</div>

    <ul class="redis-type__types" aria-label="五种常用数据类型">
      <li v-for="type in dataTypes" :key="type" class="redis-type__node">
        {{ type }}
      </li>
    </ul>

    <div class="redis-type__encoding">
      <span class="redis-type__arrow" aria-hidden="true"></span>
      <span>通过对象编码选择具体实现</span>
    </div>

    <ul class="redis-type__structures" aria-label="底层实现示例">
      <li v-for="structure in dataStructures" :key="structure" class="redis-type__node">
        {{ structure }}
      </li>
    </ul>
  </figure>
</template>

<style scoped>
.redis-type {
  --diagram-surface: var(--vp-c-bg, white);
  --diagram-grid: var(--vp-c-divider, #e5e7eb);
  --diagram-ink: var(--vp-c-text, #30363d);

  margin: 1.5rem 0;
  padding: 2rem clamp(0.5rem, 3vw, 1.5rem);
  border: 1px solid var(--diagram-grid);
  color: var(--diagram-ink);
  background-color: var(--diagram-surface);
  background-image:
    linear-gradient(to right, var(--diagram-grid) 1px, transparent 1px),
    linear-gradient(to bottom, var(--diagram-grid) 1px, transparent 1px);
  background-size: 1rem 1rem;
  font-size: clamp(0.75rem, 2vw, 1rem);
}

.redis-type__node {
  display: grid;
  min-height: 3.25rem;
  place-items: center;
  box-sizing: border-box;
  border: 1px solid var(--diagram-ink);
  background: var(--diagram-surface);
  text-align: center;
}

.redis-type__root {
  position: relative;
  width: 7rem;
  margin: 0 auto 2.5rem;
}

.redis-type__root::after,
.redis-type__types > li::before {
  position: absolute;
  left: 50%;
  border-left: 1px solid;
  content: '';
}

.redis-type__root::after {
  top: 100%;
  height: calc(1.25rem + 1px);
}

.redis-type__types,
.redis-type__structures {
  display: grid;
  padding: 0;
  list-style: none;
}

.redis-type__types {
  position: relative;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0.5rem;
  margin: 0;
}

.redis-type__types::before {
  position: absolute;
  top: -1.25rem;
  inset-inline: calc((100% - 2rem) / 10);
  border-top: 1px solid;
  content: '';
}

.redis-type__types > li {
  position: relative;
}

.redis-type__types > li::before {
  bottom: 100%;
  height: calc(1.25rem + 1px);
}

.redis-type__types > li::after,
.redis-type__arrow::after {
  position: absolute;
  bottom: 100%;
  left: 50%;
  border: 0.25rem solid transparent;
  border-top: 0.4rem solid var(--diagram-ink);
  border-bottom: 0;
  transform: translateX(-50%);
  content: '';
}

.redis-type__encoding {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 0.65rem;
  margin: 1rem 0;
}

.redis-type__encoding > span:last-child {
  width: fit-content;
  padding: 0 0.2em;
  background: var(--diagram-surface);
}

.redis-type__arrow {
  position: relative;
  grid-column: 2;
  width: 1px;
  height: 3.5rem;
  background: var(--diagram-ink);
}

.redis-type__arrow::after {
  bottom: 0;
}

.redis-type__structures {
  max-width: 26rem;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.75rem;
  margin: 0 auto;
}
</style>
