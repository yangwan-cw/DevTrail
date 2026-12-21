<script setup lang="ts">
import {withBase} from 'vuepress/client'
import DevTrailHomeArtwork from './DevTrailHomeArtwork.vue'

const topics = [
  {key: 'foundation', title: '计算机基础', detail: '分层 · 协议 · 数据传输', href: '/articles/'},
  {key: 'algorithms', title: '算法', detail: '树 · 数组 · 图', href: '/algorithms/'},
  {key: 'architecture', title: '架构', detail: '服务拓扑 · 系统设计', href: '/architecture/'},
  {key: 'database', title: '数据库', detail: '数据页 · 索引结构', href: '/database/'},
  {key: 'middleware', title: '中间件', detail: '消息队列 · 事件流 · 缓存', href: '/middleware/'},
  {key: 'projects', title: '项目实战', detail: '从代码到可运行的系统', href: '/projects/'},
  {key: 'ops', title: '运维', detail: '服务器 · 容器 · 监控', href: '/ops/'},
  {key: 'source', title: '源码探索', detail: '从调用入口追踪执行过程', href: '/source/'},
]
</script>

<template>
  <div class="trail-home">
    <section class="trail-intro">
      <div class="trail-intro__copy">
        <span class="trail-intro__brand">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
            <path d="M3 18l6-10 4 6 3-4 5 8M8 18h13" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"
                  stroke-linejoin="round"/>
          </svg>
          DevTrail
        </span>
        <h1>路漫漫其修远兮，<br>吾将上下而求索</h1>
        <a class="trail-intro__link" href="#knowledge">
          探索知识
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
            <path d="M12 5v14m-5-5 5 5 5-5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"
                  stroke-linejoin="round"/>
          </svg>
        </a>
      </div>
      <svg class="trail-intro__map" viewBox="0 0 420 238" fill="none" aria-hidden="true">
        <g class="trail-intro__contours" stroke="currentColor" stroke-width="1.1">
          <path
              d="M12 183C35 128 36 94 83 84c35-8 58 19 91 9 40-12 38-52 91-67 43-12 95 4 123 48 19 30 21 64 8 89-20 42-76 59-130 48-48-9-69-16-106 0-61 26-120 10-148-28Z"/>
          <path
              d="M34 181c17-41 20-70 55-79 30-7 53 21 88 10 40-13 45-54 94-68 35-10 79 4 101 39 17 27 17 54 6 75-18 36-68 49-112 39-49-10-71-15-107 1-52 23-100 13-125-17Z"/>
          <path
              d="M58 178c12-29 18-52 40-57 27-6 51 21 85 9 44-15 52-56 93-69 30-9 65 4 81 32 13 23 13 42 3 59-15 29-57 39-95 28-45-12-73-13-106 3-39 20-79 16-101-5Z"/>
          <path
              d="M86 174c10-21 17-35 33-30 22 6 43 16 68 5 45-18 57-59 94-70 26-7 50 4 61 22 15 26 4 49-20 59-26 11-51 5-66 0-34-11-66-10-95 6-27 15-57 20-75 8Z"/>
          <path
              d="M155 166c23-15 44-20 64-41 20-20 36-37 61-38 20-1 38 9 41 25 4 19-15 34-38 32-21-2-36-13-56-8-24 5-44 18-72 30Z"/>
          <path d="M252 121c10-11 22-20 34-20 9 0 17 6 17 12-1 9-11 14-22 12-11-2-19-6-29-4Z"/>
        </g>
        <path class="trail-intro__route" d="M52 178c34-43 66-38 94-23 27 14 49 10 76-12 23-19 40-25 66-28"
              stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-dasharray="3 6"/>
        <g class="trail-intro__waypoints" stroke="currentColor" stroke-width="1.5">
          <circle cx="52" cy="178" r="4"/>
          <circle cx="166" cy="162" r="4"/>
          <circle cx="288" cy="115" r="5"/>
          <path d="M288 104v-23m0 1h22l-5 5 5 5h-22" stroke-linejoin="round"/>
        </g>
      </svg>
    </section>

    <section id="knowledge" class="trail-knowledge" aria-labelledby="knowledge-title">
      <div class="trail-knowledge__header">
        <h2 id="knowledge-title">知识地图</h2>
        <span aria-hidden="true"></span>
      </div>
      <div class="trail-grid">
        <a
            v-for="topic in topics"
            :key="topic.key"
            :class="['trail-tile', `trail-tile--${topic.key}`]"
            :href="withBase(topic.href)"
        >
          <div class="trail-tile__heading">
            <h3>{{ topic.title }}</h3>
            <p>{{ topic.detail }}</p>
          </div>
          <DevTrailHomeArtwork :topic="topic.key"/>
          <svg class="trail-tile__arrow" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M5 15 15 5M7 5h8v8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"
                  stroke-linejoin="round"/>
          </svg>
        </a>
      </div>
    </section>
  </div>
</template>
