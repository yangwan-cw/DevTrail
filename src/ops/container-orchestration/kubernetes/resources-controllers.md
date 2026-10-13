---
title: K8s-作用域
---

# K8s-作用域


## 资源分类（按作用域）

- 元数据型：HPA、PodTemplate、LimitRange 等，用于描述或约束行为。
- 集群级：Namespace、Node、ClusterRole、ClusterRoleBinding。
- 命名空间级：Pod、ReplicaSet、Deployment、StatefulSet、DaemonSet、Job、CronJob、Service、Ingress、ConfigMap、Secret、Role、RoleBinding 等。

## 工作负载型 / 控制器

| 资源 | 作用 | 典型场景 |
|------|------|----------|
| Deployment | 管理 ReplicaSet，滚动更新、回滚、扩缩容 | 无状态应用（Web、API） |
| ReplicaSet | 保证某版 Pod 模板的副本数 | 多由 Deployment 创建 |
| StatefulSet | 有状态、稳定序号与存储、Headless Service | 数据库、消息队列 |
| DaemonSet | 每节点一个 Pod | 日志、监控、网络插件 |
| Job | 一次性任务 | 数据迁移、批处理 |
| CronJob | 定时触发 Job | 备份、清理、ETL |
