<script setup lang="ts">
// 第三方脚本放在独立 iframe 中，避免进入 Vue 模板或影响文档页面。
const chartDocument = `<!doctype html>
<html lang="zh-CN">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{margin:0;background:#fff}#all-browser-ww-monthly-202609-202609{width:600px;height:400px}</style></head>
<body>
<div id="all-browser-ww-monthly-202609-202609"></div>
<script src="https://www.statcounter.com/js/fusioncharts.js">\x3c/script>
<script src="https://gs.statcounter.com/chart.php?all-browser-ww-monthly-202609-202609&amp;chartWidth=600">\x3c/script>
</body></html>`;
</script>

<template>
  <section class="devtrail-browser-market-share" aria-label="全球浏览器市场份额图表">
    <div class="devtrail-browser-market-share__scroll">
      <iframe
          title="StatCounter 全球浏览器市场份额，2026 年 9 月"
          :srcdoc="chartDocument"
          sandbox="allow-scripts"
          loading="lazy"
          class="devtrail-browser-market-share__frame"
      ></iframe>
    </div>
    <p>数据来源：<a href="https://gs.statcounter.com/browser-market-share#monthly-202609-202609-bar" target="_blank"
                   rel="noopener noreferrer">StatCounter · 全球浏览器市场份额（2026 年 9 月）</a>。若图表未加载，可打开来源查看。
    </p>
  </section>
</template>

<style scoped>
.devtrail-browser-market-share {
  margin: 1.5rem 0;
}

.devtrail-browser-market-share__scroll {
  overflow-x: auto;
  border: 1px solid var(--vp-c-border);
  border-radius: 12px;
  background: #fff;
}

.devtrail-browser-market-share__frame {
  display: block;
  width: 600px;
  height: 420px;
  margin-inline: auto;
  border: 0;
}

.devtrail-browser-market-share p {
  margin: 0.75rem 0 0;
  color: var(--vp-c-text-mute);
  font-size: 0.85rem;
}
</style>
