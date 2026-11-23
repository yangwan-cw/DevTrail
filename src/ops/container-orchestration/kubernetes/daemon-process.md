---
title: K8s-DaemonSet、Job 与 CronJob
---

# K8s-DaemonSet、Job 与 CronJob

前面已经接触了 Deployment 和 StatefulSet。Deployment 解决的是可以相互替换的无状态应用实例，StatefulSet 解决的是需要稳定身份、稳定存储和有序生命周期的有状态应用实例。但是 Kubernetes 中还有另外两类很常见的运行需求：一类不是“我要运行几个业务实例”，而是“我希望每一台符合条件的 Node 上都运行一个基础服务”，例如日志采集、节点监控、网络代理，这种场景对应 **DaemonSet**；另一类不是长期运行的服务，而是“执行一个任务，完成以后就结束”，例如数据库初始化、数据处理、批处理脚本，这种场景对应 **Job**；如果这个任务还需要按照固定时间周期执行，则使用 **CronJob**。

## 核心运行模型

这一部分真正需要理解的是三种不同运行模型。

| 工作负载 | 解决的问题 |
| --- | --- |
| DaemonSet | 每个符合条件的 Node 都运行一份 |
| Job | 执行一次任务直到完成 |
| CronJob | 按计划周期性创建 Job |

## DaemonSet 是什么

DaemonSet 可以理解成：**保证每一个符合条件的 Kubernetes Node 上，都运行一个指定的 Pod**。注意这里非常重要，DaemonSet 并不是给现有业务 Pod 塞进去一个守护容器，也不是给每个 Java Pod 自动增加一个日志采集 Container。它实际做的是：**独立创建自己的 Pod，并把这些 Pod 调度到对应的 Node 上**。

例如现在 Kubernetes 集群有三台节点，创建一个日志采集 DaemonSet 后，可能形成 Node-1 上有 Java Pod 和 Log Agent Pod，Node-2 上有 Java Pod、Nginx Pod 和 Log Agent Pod，Node-3 上有 Redis Pod 和 Log Agent Pod。这里的 Log Agent Pod 就是 DaemonSet 创建出来的独立 Pod，这和 Sidecar 是完全不同的概念。

## DaemonSet 和 Sidecar 不一样

Sidecar 是一个 Pod 里包含 Java Container 和 Log Container，两个 Container 在同一个 Pod 里面。DaemonSet 是一个 Node 上运行 Java Pod 和 Log Agent Pod，两个 Pod 是独立的 Pod，只是运行在同一个 Node。

所以它们解决的问题不一样：**Sidecar 适合某一个应用实例需要一个紧密协作的辅助容器，DaemonSet 适合整台 Node 都需要一个基础服务**。从运维角度看，这是一个非常重要的区别。

## 为什么日志采集适合使用 DaemonSet

假设 Kubernetes 集群有很多 Node，而业务 Pod 会被 Scheduler 分散到这些节点。如果需要收集这些 Pod 产生的日志，一个典型思路就是每台 Node 上运行一个日志采集 Agent，例如 Fluent Bit、Fluentd、Filebeat。每一个日志 Agent 负责采集自己所在 Node 上的容器日志，然后统一发送到 Elasticsearch、Loki 等后端日志系统。

这样新增加一台 Node 时，不需要运维人员手工登录服务器安装日志采集程序。DaemonSet 会自动发现集群里多了一台符合条件的 Node，然后在上面创建对应的 Pod。这就是 DaemonSet 最大的价值之一。

## DaemonSet 管理的是 Node 级能力

Deployment 的思维一般是“我要几个应用实例”，例如 `replicas = 3`，它不关心到底运行在哪三台 Node，只要 Scheduler 能找到合适节点即可。DaemonSet 的思维不是这样，DaemonSet 更关心“哪些 Node 应该运行这个服务”。

默认情况下，一个 DaemonSet 通常希望每个符合条件的 Node 上运行一个 Daemon Pod。因此它通常不需要像 Deployment 一样配置 `replicas: 3`，因为副本数量很大程度上由符合条件的 Node 数量决定。增加 Node-4 时，DaemonSet 会相应增加 Node-4 上的 Daemon Pod；如果 Node-2 被移出集群，对应的 Daemon Pod 自然也不存在了。

## DaemonSet 不一定部署到所有 Node

虽然我们经常说 DaemonSet 是每个 Node 运行一个 Pod，但更准确的说法应该是：**每个满足调度条件的 Node 运行一个 Pod**。例如集群有 Node-1、Node-2、Node-3，我们给 Node 打 Label，Node-1 和 Node-2 是 `type=logs`，Node-3 是 `type=gpu`，然后 DaemonSet 要求 `nodeSelector.type=logs`，那么最终只有 Node-1 和 Node-2 会运行这个 DaemonSet 的 Pod，Node-3 不会运行。

所以 DaemonSet 可以实现只部署到指定类型的节点。

## Node Label 与 nodeSelector

Node 本身同样可以拥有 Label，例如 `type=logs`、`gpu=true`、`environment=production`、`zone=a`。DaemonSet 可以根据这些标签决定自己应该运行在哪些 Node 上。

```yaml
spec:
  template:
    spec:
      nodeSelector:
        type: logs
```

这表示 DaemonSet 创建出来的 Pod 只调度到 `type=logs` 的 Node。以后还会接触 Node Affinity，也就是节点亲和性，它比 nodeSelector 能表达更复杂的节点选择规则。这里先建立关系：**Node Label 通过 nodeSelector 或 Node Affinity 决定 Pod 可以运行在哪些 Node**。

## Namespace 和 Node 不属于同一个层级

不能理解成一个 Namespace 下面包含几个 Node。Namespace 是逻辑资源隔离，Node 是 Kubernetes 集群级资源，Node 本身不是某个 Namespace 的成员。不同 Namespace 中的 Pod，都可能被 Scheduler 调度到同一台 Node。

DaemonSet 本身属于 Namespace 资源，但它创建的 Pod 可以按照调度条件分布到整个集群中符合条件的 Node。这一点在理解 Kubernetes 资源边界时非常重要。

## DaemonSet 常见使用场景

DaemonSet 最适合的是 Node 级基础能力，常见场景可以归纳为日志采集、节点监控、网络组件和存储组件。例如日志采集常见 Fluent Bit、Fluentd、Filebeat，节点监控常见 node-exporter，网络组件中也经常可以看到 DaemonSet，例如 kube-proxy 和一些 Kubernetes CNI 网络插件的 Node Agent。

这些程序都有一个共同特点：**它们往往需要在每一台或者某一类 Node 上运行一份**。这就是判断是否适合 DaemonSet 的关键。

## 如何判断一个程序是否适合 DaemonSet

可以问自己：我需要的是“运行 N 个实例”，还是“每台机器都运行一份”？如果是“我要 5 个 Java 实例”，更适合 Deployment；如果是“每台 Kubernetes Node 都需要一个日志采集 Agent”，更适合 DaemonSet。所以 Deployment 的数量跟业务副本需求有关，而 DaemonSet 的数量跟 Node 数量和节点匹配条件有关。

## Job 是什么

Deployment、StatefulSet、DaemonSet 管理的通常都是长期运行的应用，例如 Java 服务需要一直运行，Nginx 需要一直运行，日志 Agent 也需要一直运行。但是有些程序不是这种模式，例如初始化数据库、批量处理数据、生成一次性报表、执行数据迁移、执行一个脚本，这些程序的特点是完成任务以后就应该退出。

这种场景适合 Job。可以把 Job 理解成：**Kubernetes 中用于运行“直到成功完成”为止的任务型工作负载**。

## Job 和 Deployment 的区别

假设有一个 Java API，启动以后我们希望它一直 Running，如果进程退出，通常说明服务出了问题，所以 Deployment 管理的是长期存活型应用。但是 Job 正好相反，例如数据初始化的过程是启动、连接数据库、初始化数据、执行完成、程序退出。这时候退出并不是错误，而是任务已经成功完成。所以 Job 最重要的状态不是一直 Running，而是 **Completed**。

## Job 最终还是通过 Pod 执行

Job 自己不会直接运行脚本，它最终还是会创建 Pod。层次关系是：`Job -> Pod -> Container -> 执行脚本`。脚本开始处理数据，成功结束后 Container 退出，Pod 最终进入 Completed，Job 得知任务已经完成。

所以它仍然符合 Kubernetes 前面建立起来的层次：Controller 管理 Pod，Pod 运行 Container。只不过 Job 管理的是任务型 Pod。

## Job 完成以后 Pod 不一定立即删除

不能简单理解成 Job 执行完成以后 Pod 马上被销毁。实际上，Job 成功以后，对应 Pod 通常会进入 Completed 状态，Pod 可以暂时保留下来。这样做很有价值，因为运维人员还可以通过 `kubectl logs` 查看任务输出。

例如 `kubectl get pods` 可能看到 `data-init-xxxxx` 的状态是 Completed。如果希望任务完成一段时间以后自动清理，可以进一步配置相应的清理机制。因此更准确的是：**Job 的任务完成以后不再持续提供服务，但完成记录和 Pod 不一定立即消失**。

## Job 失败以后怎么办

Job 和普通“跑一次脚本”还有一个区别：Kubernetes 可以根据 Job 的配置处理失败。例如第一次执行失败，Job 可以继续创建或者重新运行任务 Pod，直到成功完成，或者达到允许的失败重试限制。

所以 Job 的思想不是简单帮你运行一个 Container，而是**帮你管理一个需要最终完成的任务**。

## Job 适合什么场景

例如系统第一次部署，需要执行数据库初始化，可以使用 Job 创建 Init Pod 执行初始化 SQL，执行完成后进入 Completed。或者需要处理 100 万条历史数据，也可以创建一个 Job，让 Data Process Pod 处理数据并完成退出。这种任务执行完成以后没有必要长期运行，所以不应该使用 Deployment。

## CronJob 是什么

CronJob 建立在 Job 的思想之上。Job 解决“执行一次任务”，CronJob 解决“什么时候自动执行这个任务”。它可以理解成 Kubernetes 中的定时任务管理器。

例如希望每天凌晨 2 点执行数据库备份，可以创建 CronJob。当时间到达时，CronJob 创建 Job，Job 创建 Pod，Pod 执行备份。所以 CronJob 和 Job 的关系非常重要：**CronJob -> Job -> Pod -> Container**。CronJob 并不是自己直接执行 Container，它负责按照时间计划创建 Job。

## CronJob 使用 Cron 表达式

CronJob 的执行时间通常通过 Cron Expression 描述。例如 `0 2 * * *` 可以表达每天凌晨 2 点执行。因此可以实现每天执行、每小时执行、每周执行、每月执行等不同时间计划。从概念上理解就是：**CronJob = 定时器 + Job**。

## CronJob 常见场景

每天凌晨备份数据库、每小时生成统计数据、每天清理临时文件、定期同步数据、定期执行运维脚本，都比较适合 CronJob。例如每天 02:00，CronJob 创建 Backup Job，Backup Job 创建 Backup Pod，Pod 执行数据库备份并 Completed。第二天凌晨 2 点，CronJob 再创建一个新的 Job，而不是重新启动昨天那个 Pod。

## Job 和 CronJob 的核心区别

Job 是现在执行一次，CronJob 是按照时间计划重复创建 Job。例如数据初始化只需要执行一次，适合 Job；每天凌晨数据库备份需要周期执行，适合 CronJob。可以记成：**Job 是一次性任务，CronJob 是定时任务**。

## 常见工作负载如何区分

学到这里以后，Kubernetes 最常见的工作负载已经基本串起来了。

| 需求 | 使用 |
| --- | --- |
| 我要运行 3 个普通 Java 服务 | Deployment |
| 我要管理拥有独立身份和数据的数据库节点 | StatefulSet |
| 我要每一台 Node 都运行一个日志 Agent | DaemonSet |
| 我要执行一次数据库初始化 | Job |
| 我要每天凌晨执行备份 | CronJob |

不要先背资源名称，先问程序到底是怎么运行的：长期运行而且实例可以替换，用 Deployment；长期运行但是每个实例有独立身份和数据，用 StatefulSet；每台 Node 都应该运行一个，用 DaemonSet；完成一次任务以后退出，用 Job；按照时间周期重复执行任务，用 CronJob。

## 从运维角度看 DaemonSet

运维遇到 DaemonSet 问题时，最值得关注的是：为什么某台 Node 没有 DaemonSet Pod？这时候一般不是先问 replicas 为什么不够，因为 DaemonSet 不是普通的 replicas 模型。应该检查 Node Label、nodeSelector、Node Affinity、Taint / Toleration、Node 是否可调度、Pod 调度失败原因。也就是说，**DaemonSet 的排障重点通常在 Node 调度条件**，这是和 Deployment 很大的不同。

## 从运维角度看 Job

看到 Job 时，更值得关心的是任务到底成功了还是失败了。可以通过 `kubectl get jobs` 查看 Job，再查看 Job 创建的 Pod，然后用 `kubectl logs <pod>` 关注为什么失败、执行了几次、是否成功完成、是否仍然运行。所以 **Job 的排障重点通常是任务执行结果**。

## 从运维角度看 CronJob

CronJob 则多了一层：为什么任务没有按计划执行？这时候需要沿着关系向下查：CronJob 有没有创建 Job，Job 有没有创建 Pod，Pod 有没有成功执行。如果 CronJob 没创建 Job，问题更可能在调度时间或 CronJob 本身；如果 Job 已经创建但 Pod 执行失败，那就应该继续看 Job、Pod、Container。这种从上往下查的思维，在 Kubernetes 排障中非常重要。

## 工作负载之间的整体关系

现在可以把目前学习到的资源放到一张逻辑关系里。

<figure class="devtrail-structure-diagram" aria-label="结构示意"><pre v-pre>Deployment&#10;   ↓&#10;ReplicaSet&#10;   ↓&#10;Pod&#10;&#10;StatefulSet&#10;   ↓&#10;Pod&#10;&#10;DaemonSet&#10;   ↓&#10;Pod&#10;&#10;Job&#10;   ↓&#10;Pod&#10;&#10;CronJob&#10;   ↓&#10;Job&#10;   ↓&#10;Pod&#10;&#10;所有 Pod&#10;   ↓&#10;Container</pre></figure>

它们最终都会回到 Pod，因为 Pod 才是 Kubernetes 中真正被调度到 Node 上运行的基本单元。而这些控制器的区别只是：**它们以什么规则创建和维护 Pod**。

## 总结

DaemonSet、Job 和 CronJob 看起来是三种新的 Kubernetes 对象，但真正需要理解的是三种不同的运行需求。DaemonSet 解决哪些 Node 必须运行这个程序，核心特点是每一个符合条件的 Node 运行一个 Pod，非常适合日志、监控、网络等 Node 级基础组件。Job 解决这个任务必须执行完成，核心特点是创建 Pod 执行任务，成功以后任务结束，非常适合初始化、数据处理、批处理等一次性工作。CronJob 解决什么时候执行 Job，核心特点是根据 Cron 时间计划周期性创建 Job，适合备份、清理、同步、统计等定时任务。

最终把 Kubernetes 几种主要工作负载放在一起，可以记成：**Deployment 管普通服务，StatefulSet 管有身份和数据的服务，DaemonSet 管 Node 级守护程序，Job 管一次性任务，CronJob 管周期性任务**。理解这五个对象以后，Kubernetes 中“应用应该以什么方式运行”的主体框架就已经建立起来了。
