<script setup>
import {computed, useId} from 'vue'

const props = defineProps({
  direction: {type: String, required: true},
})

const arrowId = useId()
const radius = 27
const incoming = computed(() => props.direction === 'in')
const degree = computed(() => incoming.value ? '入度' : '出度')
const focus = computed(() => ({
  label: incoming.value ? 'D' : 'A',
  x: incoming.value ? 228 : 42,
  y: 100,
}))
const neighbors = computed(() => (incoming.value ? ['A', 'B', 'C'] : ['B', 'C', 'D'])
    .map((label, index) => ({label, x: incoming.value ? 42 : 228, y: 38 + index * 62})))

function endpoints(from, to) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const scale = (radius + 3) / Math.hypot(dx, dy)

  return {
    x1: from.x + dx * scale,
    y1: from.y + dy * scale,
    x2: to.x - dx * scale,
    y2: to.y - dy * scale,
  }
}
</script>

<template>
  <figure class="graph-degree">
    <svg
        viewBox="0 0 270 200"
        role="img"
        :aria-label="incoming ? 'A、B、C 分别指向 D' : 'A 分别指向 B、C、D'"
    >
      <defs>
        <marker :id="arrowId" viewBox="0 0 12 12" refX="12" refY="6"
                markerWidth="15" markerHeight="15" markerUnits="userSpaceOnUse" orient="auto">
          <path d="M0 0 L12 6 L0 12 Z"/>
        </marker>
      </defs>
      <line
          v-for="node in neighbors"
          :key="node.label"
          v-bind="incoming ? endpoints(node, focus) : endpoints(focus, node)"
          :marker-end="'url(#' + arrowId + ')'"
      />
      <g v-for="node in [...neighbors, focus]" :key="node.label" :class="{ focus: node === focus }">
        <circle :cx="node.x" :cy="node.y" :r="radius"/>
        <text :x="node.x" :y="node.y" text-anchor="middle" dominant-baseline="central">{{ node.label }}</text>
      </g>
    </svg>
    <figcaption>
      <strong>{{ focus.label }} 的{{ degree }} = {{ neighbors.length }}</strong>
      <span>三个{{ incoming ? '前置' : '后继' }}节点</span>
    </figcaption>
  </figure>
</template>

<style scoped>
.graph-degree {
  --edge-color: #64748b;
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
  align-items: center;
  gap: 1rem;
  margin: 1rem 0;
  padding: 1rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 0.75rem;
  background: var(--vp-c-bg-soft);
}

svg {
  display: block;
  width: 100%;
}

line {
  stroke: var(--edge-color);
  stroke-width: 2.5;
}

path {
  fill: var(--edge-color);
}

g {
  --node-color: #5080b8;
}

.focus {
  --node-color: #169347;
}

circle {
  fill: color-mix(in srgb, var(--node-color) 18%, var(--vp-c-bg));
  stroke: var(--node-color);
  stroke-width: 1.5;
}

text {
  fill: color-mix(in srgb, var(--node-color) 65%, var(--vp-c-text));
  font-size: 19px;
  font-weight: 600;
}

figcaption {
  display: grid;
  gap: 0.25rem;
}

strong {
  font-size: clamp(1.1rem, 3vw, 1.6rem);
}

span {
  color: var(--vp-c-text-mute);
}

@media (max-width: 480px) {
  .graph-degree {
    grid-template-columns: minmax(0, 1fr);
  }

  figcaption {
    text-align: center;
  }
}
</style>
