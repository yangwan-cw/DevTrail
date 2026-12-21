---
title: 仿真
icon: flask
---

<script setup>
import NginxLocationSimulator from '../../.vuepress/components/NginxLocationSimulator.vue'
</script>

# 仿真

## Nginx location 匹配

修改请求路径或规则，观察精确匹配、前缀匹配和正则匹配的优先级。可以先试试 `/api/test.jpg`，再将 `location ^~ /api/` 改为 `location /api/`，比较两次匹配结果。

<NginxLocationSimulator />

规则说明见 [API 网关核心能力](../../middleware/api-gateway/core.md)。
