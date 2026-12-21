<script setup>
import { useId } from 'vue'

const arrowId = useId()
const triangle = { A: [70, 174], B: [170, 30], C: [270, 174] }
const diamond = { A: [35, 102], B: [170, 23], C: [170, 181], D: [305, 102] }

const graphs = [
  {
    title: '无向图（Undirected Graph）',
    description: '边没有方向，两个端点的地位相同。',
    nodes: triangle,
    edges: [['A', 'B'], ['B', 'C'], ['A', 'C']],
  },
  {
    title: '有向图（Directed Graph）',
    description: '边有方向，箭头从起点指向终点。',
    nodes: triangle,
    edges: [['A', 'B'], ['B', 'C'], ['A', 'C']],
    directed: true,
  },
  {
    title: '有向有环图（Directed Cyclic Graph）',
    description: '沿着有向边 A → B → C → A，可以回到起点。',
    nodes: triangle,
    edges: [['A', 'B'], ['B', 'C'], ['C', 'A']],
    directed: true,
    tone: 'amber',
  },
  {
    title: '有向无环图（DAG）',
    description: '边有方向，且不存在有向环。',
    nodes: diamond,
    edges: [['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D']],
    directed: true,
    tone: 'green',
  },
]

const radius = 25

function edgeEndpoints(nodes, from, to) {
  const [x1, y1] = nodes[from]
  const [x2, y2] = nodes[to]
  const distance = Math.hypot(x2 - x1, y2 - y1)
  const offsetX = (x2 - x1) * radius / distance
  const offsetY = (y2 - y1) * radius / distance

  return {
    x1: x1 + offsetX,
    y1: y1 + offsetY,
    x2: x2 - offsetX,
    y2: y2 - offsetY,
  }
}
</script>

<template>
  <div class="graph-types">
    <figure v-for="(graph, index) in graphs" :key="graph.title" :class="graph.tone">
      <figcaption>
        <strong>{{ graph.title }}</strong>
        <span>{{ graph.description }}</span>
      </figcaption>
      <svg
        viewBox="0 -8 340 220"
        role="img"
        :aria-label="graph.edges.map(([from, to]) => graph.directed
          ? from + ' 指向 ' + to
          : from + ' 与 ' + to + ' 相连').join('，')"
      >
        <defs v-if="graph.directed">
          <marker
            :id="arrowId + '-' + index"
            viewBox="0 0 12 12"
            refX="12"
            refY="6"
            markerWidth="18"
            markerHeight="18"
            markerUnits="userSpaceOnUse"
            orient="auto"
          >
            <path d="M0 0 L12 6 L0 12 Z" />
          </marker>
        </defs>
        <line
          v-for="[from, to] in graph.edges"
          :key="from + to"
          v-bind="edgeEndpoints(graph.nodes, from, to)"
          :marker-end="graph.directed ? 'url(#' + arrowId + '-' + index + ')' : undefined"
        />
        <g v-for="([x, y], label) in graph.nodes" :key="label">
          <circle :cx="x" :cy="y" :r="radius" />
          <text :x="x" :y="y" text-anchor="middle" dominant-baseline="central">{{ label }}</text>
        </g>
      </svg>
    </figure>
  </div>
</template>

<style scoped>
.graph-types {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
  margin: 1rem 0;
}

figure {
  --node-color: #5080b8;
  --edge-color: #64748b;
  display: grid;
  grid-template-rows: auto 1fr auto;
  margin: 0;
  padding: 0.75rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 0.75rem;
  background: var(--vp-c-bg-soft);
}

.amber { --node-color: #c56b08; }
.green { --node-color: #169347; }

figcaption { display: contents; }

strong {
  grid-row: 1;
  font-size: 0.95rem;
}

span {
  grid-row: 3;
  color: var(--vp-c-text-mute);
  font-size: 0.875rem;
}

svg {
  grid-row: 2;
  align-self: center;
  display: block;
  width: 100%;
  margin: 0.5rem 0;
}

line { stroke: var(--edge-color); stroke-width: 3; }
path { fill: var(--edge-color); }
circle {
  fill: color-mix(in srgb, var(--node-color) 18%, var(--vp-c-bg));
  stroke: var(--node-color);
  stroke-width: 2;
}
text {
  fill: color-mix(in srgb, var(--node-color) 75%, var(--vp-c-text));
  font-size: 22px;
  font-weight: 600;
}

@media (max-width: 600px) {
  .graph-types { grid-template-columns: minmax(0, 1fr); }
}
</style>
