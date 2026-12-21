<script setup lang="ts">
import {ref} from "vue";

const host = ref("api.example.com");
</script>

<template>
  <figure class="request-routing">
    <figcaption>Nginx 如何为 HTTP 请求选择站点和路由</figcaption>
    <div class="request">
      <code>192.0.2.10:80</code>
      <code>GET /users</code>
      <label>
        Host
        <select v-model="host">
          <option value="api.example.com">api.example.com</option>
          <option value="unknown.example">unknown.example</option>
        </select>
      </label>
    </div>
    <ol class="steps" aria-live="polite">
      <li>
        <div class="step">
          <strong>按目标 IP 和端口筛选</strong>
          <code>listen 80</code>
          <p>主站、API 站点和默认站点进入候选范围。监听 443 的站点属于另一个端口。</p>
        </div>
      </li>
      <li>
        <div class="step">
          <strong>用 Host 选定虚拟主机</strong>
          <code v-if="host === 'api.example.com'">server_name api.example.com</code>
          <code v-else>listen 80 default_server</code>
          <p v-if="host === 'api.example.com'">域名命中 API 站点。接下来只看这个站点的配置。</p>
          <p v-else>候选站点中没有匹配的域名，进入 80 端口的默认站点。</p>
        </div>
      </li>
      <li>
        <div class="step">
          <strong>在选定站点内处理路径</strong>
          <code v-if="host === 'api.example.com'">location / → proxy_pass http://backend</code>
          <code v-else>return 404</code>
          <p v-if="host === 'api.example.com'">API 站点的 <code>location /</code> 匹配 <code>/users</code>，上游收到
            <code>/users</code>。</p>
          <p v-else>本例的默认站点直接返回 404，请求在进入路径匹配前结束。</p>
        </div>
      </li>
    </ol>
  </figure>
</template>

<style scoped>
.request-routing {
  --routing-border: #7894b6;
  --routing-surface: #eef4fc;
  --routing-ink: #172942;
  container-type: inline-size;
  margin: 1.5rem 0;
  padding: clamp(0.85rem, 3vw, 1.35rem);
  border: 1px solid var(--routing-border);
  border-radius: 1rem;
  color: var(--routing-ink);
  background: var(--routing-surface);
}

:global(html[data-theme="dark"]) .request-routing {
  --routing-border: #617d9e;
  --routing-surface: #202c3d;
  --routing-ink: #edf4ff;
}

figcaption {
  font-weight: 700;
}

.request {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.65rem 1rem;
  margin-block: 0.8rem 1rem;
}

select {
  max-width: 100%;
  margin-inline-start: 0.25rem;
  padding: 0.28rem 0.4rem;
  border: 1px solid var(--routing-border);
  border-radius: 0.35rem;
  background: var(--routing-surface);
  color: inherit;
  font: inherit;
}

.steps {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.6rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.steps li {
  position: relative;
}

.steps li + li::before {
  position: absolute;
  inset-inline-start: -1.35rem;
  top: 0.9rem;
  content: "→";
}

.step {
  box-sizing: border-box;
  height: 100%;
  padding: 0.8rem;
  border: 1px solid var(--routing-border);
  border-radius: 0.65rem;
  overflow-wrap: anywhere;
}

.step > strong {
  display: block;
  margin-bottom: 0.45rem;
}

.step p {
  margin: 0.5rem 0 0;
  font-size: 0.9rem;
}

@media (max-width: 800px) {
  .steps {
    grid-template-columns: 1fr;
  }

  .steps li + li::before {
    inset-inline-start: 0.85rem;
    top: -1.55rem;
    content: "↓";
  }
}

@container (max-width: 660px) {
  .steps {
    grid-template-columns: 1fr;
  }

  .steps li + li::before {
    inset-inline-start: 0.85rem;
    top: -1.55rem;
    content: "↓";
  }
}
</style>
