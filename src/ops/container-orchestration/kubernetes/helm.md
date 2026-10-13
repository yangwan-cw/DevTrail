---
title: K8s-helm
---

Helm 是 Kubernetes 的包管理器，用来把一组 K8s 资源（Deployment、Service、ConfigMap 等）打成“应用包”，方便安装、升级、回滚、分享。

## 为什么需要 Helm

- 一个应用往往要很多 YAML（Deployment、Service、Ingress、ConfigMap…），手写、手改很麻烦，也不好复用。
- Helm 把这些资源打成一个包（Chart），用少量配置（values）就能装好一整套应用，类似用 apt/yum 装软件

## 核心概念

| 概念               | 说明                                                         |
| ------------------ | ------------------------------------------------------------ |
| Chart              | 一个“应用包”，里面是模板 YAML + 默认配置。相当于一个软件包。 |
| Release            | 用某个 Chart 安装出来的实例。同一个 Chart 可以装多次，每次是一个 Release（有各自的名字和配置）。 |
| Repository（Repo） | 存放 Chart 的仓库，可远程可本地。helm repo add 添加后，用 helm install 从仓库拉 Chart 安装。 |
| values             | 安装/升级时传入的配置（如镜像版本、副本数、域名），用来渲染 Chart 里的模板，生成最终 YA |
