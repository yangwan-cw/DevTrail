---
title: K8s-Pod 生命周期
---

# K8s-Pod 生命周期

Pause 先起来 → Init 按顺序跑完 → 主容器启动 → postStart → 只跑 Startup 直到通过 → 然后一直跑 Liveness + Readiness → 要终止时 preStop → 等优雅退出时间 → 容器退出 → Pause 最后退出。

Init 容器（Init Container） 是 Pod 里的一种特殊容器：只在主容器启动之前运行，并且必须按顺序全部成功退出，主容器才会启动。

Pause 容器是 Kubernetes 为每个 Pod 自动创建的、几乎“什么都不做”的小容器，主要作用是占住 Pod 的 Linux 命名空间，让同一个 Pod 里的其他容器共享这些命名空间。

## PostStop 应用

```Plain
lifecycle:
  preStop:
    exec:
      command: ["/bin/sh", "-c", "sleep 15"]
```

## `terminationGracePeriodSeconds` 

### 表示：Pod 被通知要终止后，Kubernetes 最多等多少秒再强制杀容器。在这段时间里，容器可以做优雅退出（处理完请求、执行 preStop、收尾等）。
