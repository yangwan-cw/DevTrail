---
title: K8s-StatefulSet
---

# K8s-StatefulSet

Deployment 很适合管理普通的无状态应用，例如 Java API、Nginx 这类服务，只要配置一致，一个 Pod 被删除以后重新创建一个新的 Pod，通常就可以继续工作。但是数据库、Redis 这类应用不一样。对于这些应用来说，我们不能只关心“现在有几个 Pod”，还必须关心“这个 Pod 到底是谁”“它原来的数据在哪里”“Pod 重建以后还能不能找到自己的数据”“其他节点还能不能用原来的名字找到它”“多个节点应该按照什么顺序启动”。这就是 **StatefulSet** 存在的原因。

## StatefulSet 是什么

StatefulSet 是 Kubernetes 中用于管理有状态应用的重要工作负载资源。可以先把它和 Deployment 对比理解：**Deployment 更强调 Pod 是可以相互替换的，StatefulSet 更强调每一个 Pod 都具有自己的稳定身份**。

例如 Deployment 创建三个 Pod，名字可能类似 `shop-api-7b95b7df8f-a12bc`、`shop-api-7b95b7df8f-f56de`、`shop-api-7b95b7df8f-x89yz`，其中任何一个 Pod 被重新创建以后，名字、UID、IP 都可能发生变化。对于普通 Java 服务来说，这通常没有关系。

但是 StatefulSet 创建的 Pod 会类似 `redis-0`、`redis-1`、`redis-2`，这里的 `0`、`1`、`2` 具有明确含义。即使 `redis-1` 被删除重新创建，它仍然会恢复为 `redis-1`，而不是随便生成另外一个名字。所以 StatefulSet 最核心的能力之一就是：**为 Pod 提供稳定、可识别的身份**。

## 为什么有状态应用不能简单使用 Deployment

要理解 StatefulSet，最好先思考一个问题：如果一个数据库 Pod 被删除，然后重新创建，会发生什么？主要会遇到三个问题：网络身份会变化、数据不能丢、实例可能存在顺序和身份关系。

## Pod 的网络身份会发生变化

Pod 本身是一个生命周期相对较短的资源。它可能因为应用升级、Node 故障、手动删除、重新调度、容器异常、集群维护而被重新创建。例如一个 MySQL Pod 原来的 IP 是 `10.244.1.12`，这个 Pod 被删除以后，新创建的 Pod 很可能变成 `10.244.2.37`。也就是说，**Pod IP 本身并不稳定**。

所以其他应用不能直接写死 `10.244.1.12`，否则 Pod 一旦重建，连接就失效了。对于有状态集群来说，这个问题更加明显，例如 `redis-0`、`redis-1`、`redis-2` 之间需要相互通信，如果节点之间只能通过随时可能变化的 IP 识别彼此，集群管理就会非常困难。

有状态应用需要的是稳定的网络身份。注意，这里并不是说 StatefulSet 会让 Pod IP 永远不变；更准确地说，**StatefulSet 提供稳定的名称和 DNS 身份，而 Pod IP 本身仍然可能变化**。这是一个很重要的区别。

## Pod 重建以后数据不能丢

这是有状态应用与无状态应用最明显的区别。假设 MySQL Pod 中存在 100GB 数据，如果 Pod 删除以后，新 Pod 重新创建，却使用了一个全新的空目录，那么原来的数据就不存在了，这显然不能接受。

所以有状态应用真正需要的是：**Pod 可以删除，但是数据不能跟着丢**。更加准确地说，新创建出来的同一个 StatefulSet Pod，应该能够重新找到原来属于自己的存储。例如 `mysql-0` 对应 `PVC mysql-data-mysql-0`，即使 `mysql-0` 被重新创建，它仍然应该重新挂载 `mysql-data-mysql-0`，而不是随机使用另外一个节点的数据。所以 StatefulSet 第二个非常重要的能力是：**稳定的持久化存储关系**。

## 有状态应用还可能存在实例顺序

普通无状态 Java 服务通常不太关心 `java-0`、`java-1`、`java-2` 谁先启动，因为它们基本是平等的。但是一些有状态系统存在节点身份、主从关系、集群成员关系、初始化顺序，这时候就可能需要明确第 0 个节点、第 1 个节点、第 2 个节点，而不是三个完全没有区别的随机 Pod。

StatefulSet 会为 Pod 分配稳定的序号，例如 `app-0`、`app-1`、`app-2`。如果继续扩容，会出现 `app-3`、`app-4`；缩容时则会从较大的序号开始处理。因此 StatefulSet 不只是“帮数据库运行多个 Pod”，它真正提供的是：**稳定身份 + 稳定存储 + 可控顺序**。

## StatefulSet 的 Pod 命名规则

假设 StatefulSet 名字是 `redis`，设置 `replicas = 3`，那么它创建出来的 Pod 通常是 `redis-0`、`redis-1`、`redis-2`。扩容到 5 时，会变成 `redis-0`、`redis-1`、`redis-2`、`redis-3`、`redis-4`。

这个序号叫 Ordinal，也就是 Pod 的有序编号。这和 Deployment 非常不同：Deployment 的 Pod 更像“这些实例都一样，谁是谁不重要”，StatefulSet 则是“`redis-0` 就是 `redis-0`，它具有自己的身份”。

## Headless Service 是干什么的

StatefulSet 通常会和一个非常重要的资源一起出现：**Headless Service**。Headless Service 的重要作用之一，就是帮助 StatefulSet 中的 Pod 获得稳定的 DNS 网络身份。

普通 Service 通常会提供一个统一入口，例如客户端访问 `mysql-service`，至于请求最终到了哪个 Pod，由 Service 处理。但 StatefulSet 有时不仅需要“访问这个服务”，还需要“准确找到第 0 个节点”或“准确找到第 1 个节点”，所以需要能够直接找到某一个具体 Pod。

## StatefulSet 的稳定 DNS

假设 StatefulSet 是 `redis`，Headless Service 是 `redis-svc`，Namespace 是 `default`，那么 Pod `redis-0`、`redis-1`、`redis-2` 可以获得类似这样的 DNS：`redis-0.redis-svc.default.svc.cluster.local`、`redis-1.redis-svc.default.svc.cluster.local`、`redis-2.redis-svc.default.svc.cluster.local`。

可以把这个格式记成：`<pod-name>.<service-name>.<namespace>.svc.cluster.local`。其中 Pod Name 又通常是 `<statefulset-name>-<ordinal>`。也就是说，StatefulSet 名称、Pod 序号、Headless Service、Namespace 共同形成稳定 DNS。

## 为什么稳定 DNS 比固定 IP 更重要

例如 `redis-1` 第一次运行时 IP 是 `10.244.1.20`，后来 Pod 被删除并重新调度，IP 变成 `10.244.3.15`。虽然 IP 已经发生变化，但是 `redis-1.redis-svc.default.svc.cluster.local` 仍然可以表示 `redis-1` 这个节点，DNS 会重新解析到新的 Pod IP。

所以对于运维来说，应该建立一个很重要的认识：**Kubernetes 不应该依赖固定 Pod IP，而应该依赖稳定的服务发现机制**。StatefulSet 解决的“稳定网络”主要是稳定网络身份，而不是固定 Pod IP。

## Headless Service 和普通 Service 有什么区别

普通 Service 通常会有一个 ClusterIP，多个 Pod 被隐藏在 Service 后面，客户端看到的是 `service-name`，而不是每个 Pod。Headless Service 通常配置 `clusterIP: None`，它不会像普通 Service 一样提供一个统一的 ClusterIP 做负载入口，更重要的作用之一是通过 DNS 暴露后端 Pod 的网络身份。所以 StatefulSet 场景下，经常会使用 Headless Service。

## volumeClaimTemplates 是什么

稳定网络解决以后，还有最重要的数据问题。StatefulSet 中有一个非常关键的配置：**volumeClaimTemplates**。它可以理解成：**为每个 StatefulSet Pod 自动申请属于自己的 PVC**。

假设有 `redis-0`、`redis-1`、`redis-2`，StatefulSet 可以为它们分别创建 PVC-0、PVC-1、PVC-2。关系类似 `redis-0 -> PVC-0 -> Storage`，`redis-1 -> PVC-1 -> Storage`，`redis-2 -> PVC-2 -> Storage`。注意这里非常关键：**每一个 Pod 拥有自己的存储，而不是三个 Pod 随便使用同一块数据盘**。

## 为什么每个 Pod 要拥有自己的 PVC

假设有 `mysql-0`、`mysql-1`、`mysql-2`，每个数据库实例都有自己的数据。因此不能简单理解为三个 MySQL 共用同一个目录。很多有状态系统需要的是：`mysql-0 -> storage-0`，`mysql-1 -> storage-1`，`mysql-2 -> storage-2`，这样每一个实例拥有自己的数据身份。

当 `mysql-1` 发生故障以后，即使 Pod 被重新创建，新的 `mysql-1` 仍然可以重新找到 `storage-1`。这就是所谓稳定存储。真正稳定的是：**Pod 身份和它所对应的持久化存储之间的关系**。

## PVC 在这里解决的是什么问题

前面学习有状态和无状态应用时已经知道，Pod 本地文件系统不能作为重要数据的可靠持久化位置。因此 StatefulSet 通常依赖 PVC，而 PVC 背后再绑定 PV，或者由 StorageClass 动态创建持久化存储。

可以先理解成：`StatefulSet Pod -> PVC -> PV -> 实际存储`。所以 Pod 可以重建，PVC 和后面的持久化数据仍然可以存在。这就是 Kubernetes 管理有状态服务必须解决的问题。

## StatefulSet 如何解决有序部署

StatefulSet 默认非常强调 Pod 的有序性。例如有 `redis-0`、`redis-1`、`redis-2`，创建时通常不会三个一起无脑启动。默认的 OrderedReady 策略下，会先创建 `redis-0`，等待它达到可用状态以后，再创建 `redis-1`，然后再创建 `redis-2`，最终形成 `redis-0`、`redis-1`、`redis-2`。这就是有序创建。

## StatefulSet 如何扩容

假设现在有 `redis-0`、`redis-1`、`redis-2`，副本数是 3，修改为 4 时，增加的是 `redis-3`，而不是随机生成一个 `redis-asdf123`。继续扩到 5 时，增加的是 `redis-4`。所以 StatefulSet 的身份变化非常有规律：`0 -> 1 -> 2 -> 3 -> 4`。

## StatefulSet 如何缩容

如果现在有 `redis-0`、`redis-1`、`redis-2`、`redis-3`，缩容到 2，通常会按照逆序处理 `redis-3`、`redis-2`，最终留下 `redis-0`、`redis-1`。这就是有序缩容，对于存在节点身份关系的系统非常重要。

## StatefulSet 和 Deployment 最大的思想差异

Deployment 关心的是“我要三个一样的实例”。例如三个 Java Pod 谁是谁并不重要，如果 Pod A 挂了，重新创建 Pod D，只要业务一样即可，所以实例可替换。StatefulSet 关心的是“我要三个有明确身份的实例”。例如 `mysql-0`、`mysql-1`、`mysql-2` 中的 `mysql-1` 挂掉以后，不是简单创建一个随便叫什么的新 MySQL，而应该恢复 `mysql-1`，并重新使用属于 `mysql-1` 的存储。所以 StatefulSet 最核心的思想就是：**实例具有身份**。

## StatefulSet 解决的三个核心问题

StatefulSet 主要解决三个问题：**稳定身份、稳定存储、有序管理**。

稳定身份是通过 StatefulSet Pod Name、Headless Service 和 DNS，让每个 Pod 拥有稳定可识别的网络身份。例如 `mysql-0.mysql.default.svc.cluster.local`，即使 Pod IP 改变，这个身份仍然可以保持。

稳定存储是通过 volumeClaimTemplates 为每个 Pod 创建独立 PVC。例如 `mysql-0 -> PVC-0`，`mysql-1 -> PVC-1`，`mysql-2 -> PVC-2`。Pod 重建以后，仍然能够重新找到自己的数据。

有序管理是通过固定的 `0`、`1`、`2`、`3` 序号管理 Pod，可以实现有序创建、有序扩容、有序缩容、有序更新，这对于需要节点身份关系的有状态集群非常重要。

## StatefulSet 并不会自动帮你搭建数据库集群

这里特别值得注意：**使用 StatefulSet 并不等于 MySQL 集群自动搭好了，也不等于 Redis 主从自动搭好了**。StatefulSet 提供的是 Kubernetes 层面的基础能力，包括稳定 Pod 身份、稳定 DNS、稳定持久化存储、有序生命周期管理。

但是 MySQL 主从复制、Redis Cluster、Redis Sentinel、数据库选主、数据复制、数据一致性、节点初始化，这些仍然属于具体数据库或中间件自己的集群机制。所以要特别区分：**StatefulSet 负责把有状态应用稳定地运行起来，数据库自己负责怎样形成自己的集群**。这个区别在实际运维中非常重要。

## Redis 的例子应该怎么理解

例如需要运行三个 Redis 实例：`redis-0`、`redis-1`、`redis-2`。StatefulSet 可以帮我们保证 `redis-0` 始终具有自己的 DNS、PVC 和身份，`redis-1`、`redis-2` 也分别拥有自己的身份和数据。

但谁是 Primary，谁是 Replica，发生故障以后怎么选主，不是 StatefulSet 自己决定的，这属于 Redis 自己的集群机制。所以不要理解成 StatefulSet 等于 Redis 集群方案。更准确的是：**StatefulSet 是为 Redis 集群运行提供 Kubernetes 基础设施能力**。

## Headless Service 和 volumeClaimTemplates 的关系

这一章可以重点记住两个东西：**Headless Service 主要解决“我是谁、别人怎么找到我”，volumeClaimTemplates 主要解决“我的数据在哪里”**。再加上 StatefulSet 自己提供的有序身份，就形成了稳定身份、稳定网络、稳定存储、有序生命周期，这就是 StatefulSet 的核心。

## 从运维角度理解 StatefulSet

实际生产环境里，看到 StatefulSet 时，不应该只知道“这是部署数据库用的”，还应该立即想到几个检查点：这个 Pod 的身份是不是固定的，例如 `mysql-0`、`mysql-1`、`mysql-2`；PVC 是否正常，可以用 `kubectl get pvc` 查看；Pod 是否挂载到了正确的 PVC；Headless Service 是否存在；DNS 能不能解析；Pod 的启动顺序是否符合应用要求；Pod 重建以后有没有重新挂载原来的数据。

## Deployment 与 StatefulSet 对比

| 能力 | Deployment | StatefulSet |
| --- | --- | --- |
| 典型场景 | 无状态应用 | 有状态应用 |
| Pod 身份 | 不重要 | 稳定 |
| Pod 名称 | 通常随机后缀 | 固定序号 |
| Pod IP | 不稳定 | 仍然不稳定 |
| 稳定 DNS | 通常通过 Service | Pod 可拥有稳定 DNS |
| 存储关系 | 通常不强调实例独立存储 | 每个 Pod 可绑定独立 PVC |
| 创建顺序 | 通常不强调 | 默认可以有序 |
| 扩缩容 | 实例基本等价 | 按序号管理 |
| 典型应用 | Java、Go、Nginx | MySQL、Redis 等有状态系统 |

最关键的区别不是 Deployment 不能存数据、StatefulSet 可以存数据，而是：**Deployment 把 Pod 当成可互换实例，StatefulSet 把 Pod 当成拥有稳定身份的实例**。
