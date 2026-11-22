<template>
  <section class="block global" aria-label="Nginx 配置文件层级结构">
    <div role="heading" aria-level="2"><code>main</code> 全局上下文</div>
    <p>进程管理、运行用户、错误日志、PID</p>
    <div class="stack">
      <section class="block events">
        <div role="heading" aria-level="3"><code>events</code></div>
        <p>连接数、事件处理模型</p>
      </section>
      <section class="block http">
        <div role="heading" aria-level="3"><code>http</code></div>
        <p>HTTP 协议、七层代理、缓存、日志</p>
        <div class="stack">
          <section class="block child">
            <div role="heading" aria-level="4"><code>upstream</code></div>
            <p>后端服务器组、负载均衡策略</p>
          </section>
        </div>
        <div class="pair">
          <section class="block child">
            <div role="heading" aria-level="4"><code>server</code> A</div>
            <p>虚拟主机 A</p>
            <div class="stack">
              <section class="block route">
                <div role="heading" aria-level="5"><code>location /</code></div>
                <p>前端页面</p></section>
              <section class="block route">
                <div role="heading" aria-level="5"><code>location /api/</code></div>
                <p>后端接口</p></section>
            </div>
          </section>
          <section class="block child">
            <div role="heading" aria-level="4"><code>server</code> B</div>
            <p>虚拟主机 B</p>
            <div class="stack">
              <section class="block route">
                <div role="heading" aria-level="5"><code>location /</code></div>
                <p>业务服务</p></section>
              <section class="block route">
                <div role="heading" aria-level="5"><code>location /files/</code></div>
                <p>文件下载</p></section>
            </div>
          </section>
        </div>
      </section>
      <section class="block stream">
        <div role="heading" aria-level="3"><code>stream</code></div>
        <p>TCP / UDP 四层代理（需要相应模块）</p>
        <div class="pair">
          <section class="block child">
            <div role="heading" aria-level="4"><code>upstream</code></div>
          </section>
          <section class="block child">
            <div role="heading" aria-level="4"><code>server</code></div>
          </section>
        </div>
      </section>
    </div>
  </section>
</template>

<style scoped>
div[role="heading"] {
  font-weight: 650;
  font-size: 1.08rem;
}

p {
  margin: 4px 0 0;
  color: #46536a;
  line-height: 1.55;
}

code {
  font: 600 0.96em ui-monospace, SFMono-Regular, Consolas, monospace;
}

.block {
  padding: clamp(12px, 2vw, 20px);
  border: 1px solid var(--edge);
  border-radius: 14px;
  background: var(--fill);
}

.global {
  --edge: #9aa9bf;
  --fill: #edf1f7;
}

.events {
  --edge: #479f93;
  --fill: #e2f3ef;
}

.http {
  --edge: #7298d4;
  --fill: #e9f0fc;
}

.stream {
  --edge: #a28bc9;
  --fill: #f0e9f9;
}

.child {
  --fill: #ffffff80;
}

.route {
  --edge: #bdc9dd;
  border-radius: 9px;
  padding: 12px;
}

.stack, .pair {
  display: grid;
  gap: 12px;
  margin-top: 12px;
}

.pair {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

@media (max-width: 560px) {
  .pair {
    grid-template-columns: 1fr;
  }
}

@media print {
  .block {
    break-inside: avoid;
  }
}

.global {
  margin-block: 1rem;
  color: #17223a;
}
</style>
