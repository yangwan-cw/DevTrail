---
title: K8s-控制器
---

# K8s-控制器

前面已经知道，Pod 是 Kubernetes 中最基本的运行单元。一个 Pod 中至少运行一个容器，通常情况下一个 Pod 只承载一个主要业务容器；只有多个容器之间存在非常紧密的协作关系时，才会放到同一个 Pod 中。但是，如果我们只会创建 Pod，还远远不够。真正进入生产环境以后，我们不会只关心“这个 Pod 能不能运行起来”，更重要的问题是：我要运行几个 Pod？Pod 挂掉了怎么办？业务压力变大以后怎么扩容？发布新版本的时候怎么更新？新版本有问题怎么回滚？这些事情，就是 **Controller（控制器）** 开始发挥作用的地方。

## 为什么有了 Pod 还需要 Controller

假设现在有一个 Java 服务，只需要运行一个实例，创建一个 Java Pod 没有问题。但是业务量增加以后，需要三个实例，如果没有控制器，就意味着这些 Pod 都需要我们自己维护。想增加一个，就手动再创建一个；想减少一个，就手动删除一个；其中一个挂掉，就自己发现以后再创建一个。如果未来需要十个、二十个实例，这种管理方式很快就会失控。

所以 Kubernetes 在 Pod 之上又提供了一层抽象：Controller。Controller 的核心作用可以先理解成：**按照我们声明的规则管理 Pod，并持续维持我们希望的运行状态**。例如我们告诉控制器“我希望一直保持 3 个 Pod”，当前如果只有 2 个，控制器就会尝试补一个；当前如果有 4 个，控制器就会减少一个。这和 Kubernetes 的核心思想正好连接起来：**声明期望状态，控制器负责让实际状态不断向期望状态靠拢**。

## Controller 并不是另一种 Pod

Controller 不是“特殊一点的 Pod”，它实际上是一种更高层次的 Kubernetes 资源。Pod 负责描述一个应用实例应该怎样运行，Controller 则负责描述这些 Pod 应该以什么方式被创建、维护、扩缩容和更新。

更合适的关系是：

1. Controller
2. 管理 Pod
3. Pod
4. 运行 Container

这是后面理解 Kubernetes 工作负载的基础。

## 控制器为什么有很多种

不是所有应用的运行方式都一样。Nginx、普通 Java Web 服务通常更容易做成无状态应用；MySQL、Redis 这类服务需要考虑数据和实例状态；日志采集程序可能希望每一台节点都运行一份；还有一些程序只需要执行一次，或者定时执行。所以 Kubernetes 提供了不同类型的控制器。

| 场景 | 常见控制器 |
| --- | --- |
| 无状态应用 | Deployment、ReplicaSet |
| 有状态应用 | StatefulSet |
| 节点守护进程 | DaemonSet |
| 一次性任务 | Job |
| 定时任务 | CronJob |

这一部分主要关注无状态应用这条线：**RC → ReplicaSet → Deployment**。它实际上也是 Kubernetes 工作负载管理方式逐渐完善的过程。

## ReplicationController

ReplicationController 简称 RC，它属于 Kubernetes 较早期的控制器，现在已经很少直接使用，学习它主要是为了理解 ReplicaSet 和 Deployment 是怎么演进过来的。

RC 最核心的职责很简单：**维护指定数量的 Pod 副本**。例如希望运行三个实例，`replicas = 3`，控制器就会尽可能维持三个 Pod。如果其中一个 Pod 消失，RC 会发现期望是 3，实际是 2，于是重新创建一个 Pod，最终又恢复成三个。同样，如果把 `replicas = 3` 修改为 `replicas = 1`，控制器就会删除多余的 Pod，只保留一个。

所以这里真正应该记住的是：**replicas 表示期望副本数，控制器负责维持这个数量**。需要注意，RC、ReplicaSet 本身的核心能力是维护你声明的副本数量，它们并不是自己观察“用户访问量变大”以后自动决定从 3 变成 10。也就是说，谁把 `replicas` 从 3 修改成 5，是另外一个问题；控制器负责的是：只要你告诉我期望是 5，我就尽量帮你维持 5 个。

## ReplicaSet

ReplicaSet 简称 RS，可以把它理解成 RC 的后继方案。它仍然解决同一个核心问题：**维持一定数量的 Pod 副本**。但 ReplicaSet 引入了非常重要的一套机制：**Label + Selector，也就是标签 + 选择器**。

Label 是给 Kubernetes 对象增加的标记。例如 Pod A 的标签是 `app=shop`，Pod B 的标签是 `app=order`，Pod C 的标签是 `app=shop`。Selector 用来根据 Label 找到符合条件的 Pod，例如 ReplicaSet 的 Selector 是 `app=shop`，那么它关心的就是 Pod A 和 Pod C，而不会管理 Pod B。

这套关系可以理解成：

<figure class="devtrail-structure-diagram" aria-label="结构示意"><pre v-pre>ReplicaSet&#10;Selector: app=shop&#10;        ↓ 匹配&#10;Pod A: app=shop&#10;Pod C: app=shop</pre></figure>

这比简单地把某个控制器和某几个 Pod 绑定在一起更加灵活。

## ReplicaSet 如何维护副本

假设 Selector 是 `app=shop`，`replicas` 是 3，当前只有两个符合 `app=shop` 的 Pod，ReplicaSet 会发现符合条件的 Pod 数量是 2，而期望是 3，于是再创建一个符合模板的新 Pod。最终 Pod A、Pod B、Pod C 都带有 `app=shop` 标签。

如果把 `replicas = 3` 修改成 `replicas = 1`，ReplicaSet 就会删除多余的两个 Pod。所以 ReplicaSet 最重要的两个概念就是：**Selector 决定“我管理谁”，replicas 决定“我要几个”**。

## 为什么实际工作中很少直接使用 ReplicaSet

ReplicaSet 已经可以创建 Pod、维护副本数量、扩容、缩容、在 Pod 消失以后重新补齐，看起来已经很好用了。但是生产环境部署应用，不只是“我要几个实例”，还需要考虑新版本怎么上线。

例如当前运行 `shop:v1`，现在代码升级，需要变成 `shop:v2`。如果只考虑副本数量，很容易想到先关闭 v1，再重新创建 v2，问题马上就出现了：旧的 Pod 全部停掉以后，新的 Pod 启动还需要时间，这个时间窗口内服务可能不可用。所以真正的生产部署，还需要版本更新能力，这就是 Deployment 存在的重要原因。

## Deployment

Deployment 是实际工作中部署普通无状态应用最常使用的资源之一。可以把 Deployment 理解成：**在 ReplicaSet 之上提供更完整应用部署能力的控制器**。

它并不是简单替代 ReplicaSet。更准确地说，**Deployment 会创建并管理 ReplicaSet，ReplicaSet 再负责维护 Pod**。这几个对象之间非常重要的一层关系是：

1. Deployment
2. ReplicaSet
3. Pod
4. Container

这条关系非常值得记住。以后排查 Kubernetes 问题，经常会看到 Deployment、ReplicaSet、Pod，它们不是三个毫无关系的东西，而是一层一层管理下来的。

## Deployment 帮我们解决了什么

ReplicaSet 重点解决的是 Pod 数量问题。Deployment 在这个基础上又增加了 Pod 副本管理、扩容和缩容、滚动更新、版本回滚、暂停更新、恢复更新。所以对于普通无状态应用来说，我们真正部署时通常直接描述 Deployment，而不是自己创建 ReplicaSet，更不会为了多个实例自己创建很多独立 Pod。

## 滚动更新

Deployment 最值得理解的能力之一就是 Rolling Update，也就是**滚动更新**。假设当前运行两个旧版本 Pod：`v1 Pod` 和 `v1 Pod`，它们由旧 ReplicaSet 管理。现在我们把应用模板更新成 `v2`，Deployment 不会简单地把两个 v1 全停掉，然后再启动两个 v2，而是逐步完成替换。

可以把这个过程理解成：开始时是 `v1 + v1`，先启动一个新版本变成 `v1 + v1 + v2`，确认新的 Pod 可以参与服务以后，再逐渐减少旧版本变成 `v1 + v2`，然后继续创建新的变成 `v1 + v2 + v2`，最后旧版本退出，变成 `v2 + v2`。整个过程中，不是所有实例同时停止，所以从用户访问角度看，服务能够尽量保持持续可用。这就是滚动更新最大的价值。

## 为什么滚动更新需要新的 ReplicaSet

假设当前版本 v1 由 ReplicaSet-1 管理，部署新版本 v2 时，Deployment 会形成新的 ReplicaSet-2。更新过程中可以理解成：

<figure class="devtrail-structure-diagram" aria-label="结构示意"><pre v-pre>Deployment&#10;   │&#10;   ├── ReplicaSet-1&#10;   │       ├── v1 Pod&#10;   │       └── v1 Pod&#10;   │&#10;   └── ReplicaSet-2&#10;           ├── v2 Pod&#10;           └── v2 Pod</pre></figure>

然后 Deployment 逐步增加新 ReplicaSet 的副本，同时减少旧 ReplicaSet 的副本，最终达到 ReplicaSet-1 的 `replicas = 0`，ReplicaSet-2 的 `replicas = 2`。这就是 Deployment 滚动更新背后的核心思想。

## 回滚

滚动更新解决了新版本怎么上线，但上线以后还有另外一个非常现实的问题：新版本出问题了怎么办？这就是 Rollback。

假设 v1 升级到了 v2，但上线以后发现 v2 有问题，Deployment 可以利用之前保留下来的版本关系，将应用重新恢复到之前的版本。从概念上看，就是 v2 发现问题后重新恢复到 v1，这个过程依然可以按照滚动方式逐步切换。

所以 Deployment 不只是帮我们把代码更新上去，它还提供版本恢复能力。对于生产运维来说，这一点非常重要，因为部署真正重要的不是“能发布”，而是发布以后发现问题，还能安全地退回来。

## 平滑扩容与缩容

Deployment 同样可以调整 `replicas`。例如 `replicas = 2` 变成 `replicas = 5`，Deployment 最终通过 ReplicaSet 将 Pod 增加到五个。所以从使用者角度，我们只需要面对 Deployment，不需要自己去操作底层每一个 Pod。

这可以理解成：

1. 我们
2. Deployment
3. ReplicaSet
4. Pod

Deployment 帮我们把下层的细节封装起来。

## 暂停与恢复

Deployment 还有一个很实用的概念：Pause / Resume，也就是**暂停与恢复**。假设我们准备修改应用模板，而且不是只修改一个地方，需要连续修改字段 A、字段 B、字段 C、字段 D。如果每修改一次都立即触发一次新的更新过程，就没有必要。

这个时候可以先暂停 Deployment 的更新，然后一次性完成多个修改，修改完成以后再恢复 Deployment，Deployment 再根据最终配置执行更新。所以暂停和恢复解决的是：**我希望一次完成多个修改以后，再统一执行部署**。

## 从运维角度理解这三层

真正工作以后，没有必要把 RC、RS、Deployment 当成三个完全独立的知识点死记。它们实际上是一条演进关系。

| 对象 | 核心职责 | 实际使用 |
| --- | --- | --- |
| ReplicationController | 维护 Pod 副本 | 历史方案，了解即可 |
| ReplicaSet | Label + Selector 管理并维护 Pod 副本 | 通常由 Deployment 自动管理 |
| Deployment | 管理 ReplicaSet，并提供完整部署能力 | 无状态应用重点使用 |

所以学习重点应该非常明确：RC 知道它是早期副本控制方案即可；ReplicaSet 理解 Selector、Label、replicas，以及它负责维护 Pod 数量；Deployment 才是真正需要重点掌握的对象。

## 最重要的对象关系

这一章最好真正记住这一条：

1. Deployment
2. ReplicaSet
3. Pod
4. Container

每一层解决的问题不同。Container 负责真正运行应用程序，Pod 负责为容器提供 Kubernetes 中的运行单元，ReplicaSet 负责维持 Pod 副本数量，Deployment 负责管理应用整个部署过程，包括副本、更新、回滚、暂停和恢复。这样理解以后，Kubernetes 的结构就不再是一堆零散名词，而开始形成层次关系。

## 一个典型的实际场景

假设现在需要部署一个 Java Web 服务，希望运行三个实例，并且未来需要发布新版本、回滚版本、扩容、缩容，那么实际思维不是“我要创建三个 Pod”，而应该是“我要创建一个 Deployment，并声明 `replicas = 3`”。

然后 Kubernetes 帮我们形成 Deployment、ReplicaSet、Pod A、Pod B、Pod C。代码升级以后，Deployment 创建新的 ReplicaSet，逐渐创建新 Pod，逐渐减少旧 Pod；如果升级失败，Deployment 可以回滚并恢复旧版本。这才是生产环境中更完整的应用管理方式。

## 总结

这一部分真正需要建立的不是对一堆 Controller 名称的记忆，而是一套层次关系。Pod 解决的是应用实例怎么运行，ReplicaSet 解决的是我要维持多少个实例，Deployment 解决的是这些实例应该怎样被部署、更新、扩缩容和回滚。

所以对于普通无状态应用，最重要的结论就是：**实际部署时优先使用 Deployment，而不是直接维护 Pod 或 ReplicaSet**。再把下面这条关系记住：**Deployment 管理 ReplicaSet，ReplicaSet 管理 Pod，Pod 中运行 Container**。Deployment 最重要的几个能力是：**副本管理、滚动更新、回滚、扩缩容、暂停与恢复**。

理解到这里以后，再看到 Kubernetes 中的 Deployment，就不应该只把它理解成“一个 YAML 资源”，而应该理解成：**它是 Kubernetes 对无状态应用整个生命周期和发布过程的一层管理抽象**。
