---
title: K8s-HPA
---

HPA (Horizontal Pod Autoscaler) 的作用是根据负载自动调整 Pod 数量，实现应用的弹性伸缩。

## HPA 是什么

HPA（Horizontal Pod Autoscaler，水平 Pod 自动扩缩容） 是 Kubernetes 的一种资源对象，用来根据监控指标自动增减某个 workload（如 Deployment、StatefulSet）的 Pod 副本数，使负载和资源使用维持在目标范围内。

## HPA 和 Pod 的区别

| 对比项     | HPA                                                          | Pod                                                          |
| ---------- | ------------------------------------------------------------ | ------------------------------------------------------------ |
| 是什么 | 一种控制器/策略，负责“该扩几个、该缩几个”                | 最小调度与运行单元，里面跑容器，真正干活的是 Pod         |
| 做什么 | 根据 CPU、内存等指标，修改 Deployment/StatefulSet 的 `replicas`，从而间接增加或删除 Pod | 被调度到节点上运行，对外提供服务、消耗资源                   |
| 关系   | HPA 不创建 Pod，只改“要几个副本”；由 Deployment/StatefulSet 根据新的 replicas 去创建或删除 Pod | Pod 由 Deployment、StatefulSet、DaemonSet 等根据副本数创建；HPA 只改这个“副本数” |

一句话：HPA 管的是数量（几个 Pod），Pod 是实际跑工作的那一个实例；HPA 通过改副本数，让集群自动多起或少起 Pod。

## 工作原理简述

1. HPA 周期性（默认约 15s）从 Metrics Server（或自定义 Metrics API）拉取当前 workload 下所有 Pod 的指标（如 CPU、内存）。
2. 用当前指标与你在 HPA 里配置的目标值比较（如 CPU 目标 70%）。
3. 按比较结果调整目标副本数：当前平均利用率高于目标就扩容，低于目标就缩容（并受 `minReplicas`、`maxReplicas` 限制）。
4. 只修改 Deployment/StatefulSet 等的 `replicas` 字段，由它们去实际增删 Pod。

## 前置条件：Metrics Server

HPA 要按 CPU/内存 自动扩缩，集群里需要有 Metrics Server（或兼容的 metrics API），用于提供 Pod 的 CPU、内存使用量。

- 很多集群（如 Minikube、kubeadm、部分云厂商）已预装；若未安装，需先部署 Metrics Server，HPA 才能基于 CPU/内存生效。
- 仅使用自定义指标时，需另外提供对应的 Metrics API 实现。

## 核心字段说明

| 字段               | 说明                                                         |
| ------------------ | ------------------------------------------------------------ |
| scaleTargetRef | 要扩缩的对象：`kind`（如 Deployment）、`name`、`apiVersion`。 |
| minReplicas    | 最小副本数，缩容不会低于此值。                               |
| maxReplicas    | 最大副本数，扩容不会超过此值。                               |
| metrics        | 用于计算目标副本数的指标及目标值（如 CPU 70%、内存 80% 等）。 |

## 基于 CPU 的 HPA 示例

```YAML
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: nginx-hpa
  namespace: default
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: nginx
  minReplicas: 2
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
```

含义：对名为 `nginx` 的 Deployment 做水平扩缩，副本数在 2～10 之间，目标为 所有相关 Pod 的 CPU 平均利用率 70%。

## 同时使用 CPU 和内存

```YAML
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: nginx-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: nginx
  minReplicas: 2
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
```

HPA 会分别按 CPU 和内存算出一个目标副本数，然后取其中较大的那个作为实际副本数，保证两个指标都不超标。

## 常用命令

```Bash

```

# *查看* *HPA* *状态（当前副本数、目标、最新指标）*

kubectl get hpa

# *查看某个* *HPA* *详情*

kubectl describe hpa nginx-hpa

# *创建* *HPA（若未用* *YAML* *apply）*

kubectl autoscale deployment nginx --min=2 --max=10 --cpu-percent=70

# *删除* *HPA*

kubectl delete hpa nginx-hpa

```Plain
---

## 注意事项

1. Pod 必须配置 resources.requests：基于 CPU/内存的 HPA 依赖“请求值”计算利用率（当前使用量 / requests），未写 `requests` 时无法正确算比例，可能不扩缩或行为异常。
2. 扩缩有延迟：指标采集和决策有周期，从负载升到扩容出 Pod 再到新 Pod 就绪，会有几十秒到几分钟延迟，高并发场景可配合预扩容或自定义指标细化。
3. minReplicas / maxReplicas：合理设置上下限，避免缩到 0 导致服务全不可用，或扩到过多导致资源打满。

---

## 概念速查

| 概念 | 说明 |
|------|------|
| HPA | 水平 Pod 自动扩缩容，根据指标自动调整 workload 的 Pod 副本数。 |
| Metrics Server | 提供 Pod/节点 CPU、内存等指标，HPA 基于其数据做 CPU/内存扩缩。 |
| scaleTargetRef | HPA 要控制的 workload（如 Deployment 名称、kind）。 |
| averageUtilization | 目标平均利用率（如 CPU 70%），HPA 尽量把当前利用率维持在此附近。 |
```
