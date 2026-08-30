---
title: K8s-Pod 探针
---

# K8s-Pod 探针：Liveness、Readiness、Startup

Kubernetes 中的探针，本质上是 kubelet 对容器内部应用状态进行持续检查的一套机制。只知道容器处于 `Running` 并不代表应用已经真正可用，因为生产环境里经常会出现 Java 进程还在但线程池耗尽、Spring Boot 端口已经打开但初始化还没完成、应用进程没有退出但内部发生死锁、数据库连接池尚未准备好等情况。探针要回答三个问题：应用是否已经启动完成、应用现在是否还能正常工作、应用现在是否适合接收业务流量。

| 探针 | Kubernetes 名称 | 主要解决的问题 | 失败后的典型结果 |
| --- | --- | --- | --- |
| 启动探针 | `startupProbe` | 应用是否真正启动完成 | 达到阈值后重启容器，成功前会暂停其他探针 |
| 存活探针 | `livenessProbe` | 应用是否已经坏到需要重启 | 达到阈值后杀掉并重启容器 |
| 就绪探针 | `readinessProbe` | 应用现在是否适合接收请求 | Pod 变为 NotReady，并从 Service 可用端点中移除 |

## 为什么 Running 还不够

执行 `kubectl get pods` 时看到 `STATUS = Running`，主要说明容器的主进程仍然存在，但它不能证明业务一定正常。例如一个商品服务的 Java 进程还在，容器也处于 Running，但程序内部可能已经出现数据库连接池耗尽、线程池耗尽、死锁、请求全部阻塞、缓存加载异常等问题。此时从容器角度看是运行中的，从业务角度看却已经不可用。

```mermaid
flowchart LR
  A["Container Running"] --> B["主进程仍然存在"]
  B --> C["应用内部可能已经异常"]
  C --> D["Probe 检查真实可用性"]
```

一个非常重要的纠正是：**容器主进程退出并不需要 Liveness Probe 才能发现**。如果 Java OOM 后 JVM 直接退出，kubelet 本身就能感知到容器已经终止，然后根据 `restartPolicy` 决定是否重新启动。Liveness Probe 真正解决的是另一类问题：**进程没有死，容器仍然 Running，但应用已经失去工作能力**。

```mermaid
flowchart TD
  A["主进程直接退出"] --> B["kubelet 感知 Container terminated"]
  B --> C["根据 restartPolicy 重新启动"]
  D["主进程还在但应用卡死"] --> E["普通进程检查发现不了"]
  E --> F["livenessProbe 失败"]
  F --> G["kubelet 杀掉并重启 Container"]
```

## Liveness Probe

`livenessProbe` 的核心问题是：**这个应用现在是不是已经坏到需要重启了**。例如商品服务的 Java 进程仍然存在，但 `/health/live` 无法正常响应，连续多次检测失败以后，kubelet 会判断应用已经失去存活能力，于是杀掉 Pod 内的容器并重新启动。这里通常是重启容器，不是直接重新创建整个 Pod，所以 Pod 名称一般不变，但 `RESTARTS` 会增加。

Liveness 适合检查那些“重启自己大概率可以恢复”的问题，比如进程内部死锁、核心工作线程异常、应用进入不可恢复状态。它不适合随便检查数据库、Redis、消息队列、注册中心或第三方接口，因为这些外部依赖坏了，重启当前应用往往解决不了问题，反而可能引发集群内的大量重启。

```mermaid
flowchart TD
  A["应用进程仍然存在"] --> B["livenessProbe 周期检查"]
  B --> C{"连续失败达到阈值?"}
  C -->|否| D["继续观察"]
  C -->|是| E["kubelet 杀掉 Container"]
  E --> F["按 restartPolicy 重启 Container"]
```

## Readiness Probe

`readinessProbe` 和 Liveness 最大的区别是：**Readiness 失败不会重启容器**。它只负责判断这个 Pod 现在适不适合接收业务请求。比如一个 Service 后面有三个 Pod，当其中一个 Pod 的 readinessProbe 连续失败时，Kubernetes 会把它标记为 `READY 0/1`，并从 Service 的可用后端中移除；容器和进程仍然继续运行，等 readinessProbe 恢复成功后，它又会重新进入 Service 的流量池。

这在 Spring Boot 服务里非常常见。Tomcat 端口可能第 5 秒就能连接，但商品缓存、配置、连接池、规则引擎可能第 20 秒才初始化完成。如果没有 Readiness，Service 可能把请求过早打进来；有了 Readiness，初始化没完成时 Pod 不接流量，初始化完成后再接入。

```mermaid
flowchart LR
  S["Service"] --> A["Pod A Ready"]
  S --> B["Pod B NotReady"]
  S --> C["Pod C Ready"]
  B -. "暂时不接收流量" .-> X["继续运行，不重启"]
```

## Startup Probe

`startupProbe` 主要解决慢启动应用被 Liveness 误杀的问题。假设一个 Java 应用正常启动需要 40 秒，但 livenessProbe 每 10 秒检测一次、连续失败 3 次就重启，那么应用可能在第 30 秒还没完成初始化时就被杀掉，接着重新启动、再次被杀，最后进入反复重启甚至 `CrashLoopBackOff`。

配置 Startup Probe 后，在它成功之前，Liveness Probe 和 Readiness Probe 不会真正开始工作。也就是说，启动阶段先由 Startup Probe 给应用一个合理的启动窗口；一旦启动成功，Startup Probe 就完成使命，运行期健康检查再交给 Liveness 和 Readiness。

```mermaid
flowchart TD
  A["Container 启动"] --> B["startupProbe 开始检查"]
  B --> C{"启动完成?"}
  C -->|否| B
  C -->|是| D["startupProbe 成功"]
  D --> E["livenessProbe 开始工作"]
  D --> F["readinessProbe 开始工作"]
```

## 三个探针的边界

三个探针不要简单写成完全一样的接口。更合理的设计是：`startupProbe` 关注“我启动完成了吗”，`livenessProbe` 关注“我是否已经坏到必须重启”，`readinessProbe` 关注“我现在是否适合接流量”。在 Spring Boot 中可以分别设计为 `/health/startup`、`/health/live`、`/health/ready`，三者背后的判断逻辑可以不同。

| 场景 | Startup | Liveness | Readiness |
| --- | --- | --- | --- |
| Java 正在慢启动 | 负责检查 | 暂停 | 暂停 |
| Java 已经启动完成 | 使命结束 | 持续检查 | 持续检查 |
| 应用完全卡死 | 不再参与 | 失败后重启 | 通常也会失败 |
| 应用暂时不能接流量 | 不再参与 | 可以成功 | 应该失败 |
| 检测失败是否重启 | 达到阈值会重启 | 达到阈值会重启 | 不会重启 |
| 是否直接影响 Service 流量 | 间接影响 | 间接影响 | 直接影响 |

## Liveness 不要随便检查数据库

一个常见错误是把 MySQL、Redis、RabbitMQ、Nacos、第三方 API 全部放进 Liveness 判断里。假设 MySQL 短暂故障，所有 Java Pod 的 Liveness 都失败，然后所有 Pod 一起重启；等 MySQL 恢复时，大量 Pod 又同时初始化连接池，可能把刚恢复的 MySQL 再次打爆。这就是典型的重启风暴。

设计 Liveness 时可以先问一句：**重启我自己能不能解决这个问题**。如果答案是否定的，这个问题通常就不应该作为 Liveness 失败条件。外部依赖异常更适合影响 Readiness，让服务暂时退出流量池，而不是不断重启自己。

```mermaid
flowchart TD
  A["MySQL 短暂故障"] --> B["所有 Pod 检查数据库失败"]
  B --> C["如果作为 Liveness 条件"]
  C --> D["Pod 集体重启"]
  D --> E["连接池集体重建"]
  E --> F["外部依赖压力进一步放大"]
```

## 三种常见探测方式

Kubernetes 常见探针方式有 `exec`、`tcpSocket`、`httpGet`，现代版本还支持 gRPC Probe。当前学习 Pod 探针时，先掌握前三种就足够覆盖大多数场景。

`exec` 表示进入容器内部执行一条命令，根据退出码判断成功或失败。退出码为 0 表示成功，非 0 表示失败。它适合后台任务、Shell 程序、没有 HTTP 接口的程序、文件型服务或特殊中间件，例如通过 `test -f /tmp/healthy` 判断初始化标记文件是否存在。

```yaml
livenessProbe:
  exec:
    command:
      - sh
      - -c
      - test -f /tmp/healthy
```

`tcpSocket` 会尝试连接指定端口，如果 TCP 连接能建立就认为成功。它适合 Redis、MySQL、Nginx、TCP Server、Socket 服务，但它只能证明端口可连接，不能证明业务接口、缓存、数据库、配置都已经正常。

```yaml
livenessProbe:
  tcpSocket:
    port: 80
```

`httpGet` 会周期性请求指定路径，HTTP 状态码 `200` 到 `399` 会被认为成功，`400`、`404`、`500`、`503` 等会被认为失败。Java Web 应用通常更适合 HTTP Probe，因为它可以让应用自己表达“启动完成、存活正常、已经就绪”的业务状态。

```yaml
readinessProbe:
  httpGet:
    path: /health/ready
    port: 8080
```

HTTP 探针还可以携带 Header，例如内部健康接口可以通过 `X-Health-Check: kubernetes` 区分普通请求和探针请求。

```yaml
readinessProbe:
  httpGet:
    path: /internal/health
    port: 8080
    httpHeaders:
      - name: X-Health-Check
        value: kubernetes
```

## 常用探针参数

| 参数 | 含义 | 常见理解 |
| --- | --- | --- |
| `initialDelaySeconds` | 容器启动后等待多久再开始探测 | 能缓解慢启动误判，但时间是写死的 |
| `periodSeconds` | 每隔多久执行一次探测 | 例如 10 表示大约每 10 秒检测一次 |
| `timeoutSeconds` | 单次探测最多等待多久 | 超时还没返回就算失败 |
| `failureThreshold` | 连续失败多少次才判定最终失败 | 避免一次抖动就触发重启或摘流量 |
| `successThreshold` | 连续成功多少次才认为恢复 | 主要用于 Readiness，Liveness 和 Startup 必须为 1 |

`failureThreshold` 非常关键。假设 `timeoutSeconds: 1`、`failureThreshold: 1`，一次 Full GC 导致健康接口 1.5 秒没响应，就可能被直接重启。生产环境一般不要把“一次失败”当成“判死刑”，更常见的是 `periodSeconds: 10`、`timeoutSeconds: 2`、`failureThreshold: 3`，给瞬时网络抖动、短暂 GC、CPU 繁忙留出缓冲。

## 失败后到底发生什么

| 失败类型 | 达到阈值后的结果 |
| --- | --- |
| Startup 失败 | kubelet 杀掉 Container，然后重新启动 Container |
| Liveness 失败 | kubelet 杀掉 Container，然后重新启动 Container |
| Readiness 失败 | Pod 变成 NotReady，从 Service 可用端点移除，Container 继续运行 |

Probe 和 Deployment 的副本自愈不是一个层级。Deployment 或 ReplicaSet 负责“Pod 数量够不够”，例如 `replicas = 3` 时删除一个 Pod，它会重新创建一个新的 Pod；Liveness 负责“这个 Pod 内部的容器应用是否还健康”，失败后通常重启的是容器。

```mermaid
flowchart LR
  A["Deployment / ReplicaSet"] --> B["维护 Pod 数量"]
  C["Liveness Probe"] --> D["维护 Container 内部健康"]
  E["Readiness Probe"] --> F["维护 Service 流量入口"]
```

## Spring Boot 服务的推荐思路

实际 Java 微服务可以把健康接口拆成三个层次：`/health/startup` 判断 Spring Context 是否初始化完成、必要初始化任务是否完成、应用是否真正启动完成；`/health/live` 判断主线程、核心状态、不可恢复死锁等应用自身问题，尽量不要强依赖 MySQL、Redis、Nacos、RabbitMQ 和其他微服务；`/health/ready` 判断当前是否具备处理请求的能力，可以包含缓存是否加载完成、连接池是否可用、关键配置是否准备完成、是否正在优雅下线等因素。

```yaml
startupProbe:
  httpGet:
    path: /health/startup
    port: 8080
  periodSeconds: 5
  timeoutSeconds: 2
  failureThreshold: 24

livenessProbe:
  httpGet:
    path: /health/live
    port: 8080
  periodSeconds: 10
  timeoutSeconds: 2
  failureThreshold: 3

readinessProbe:
  httpGet:
    path: /health/ready
    port: 8080
  periodSeconds: 5
  timeoutSeconds: 2
  failureThreshold: 3
  successThreshold: 2
```

如果使用 Spring Boot Actuator，也可以使用 `/actuator/health/liveness` 和 `/actuator/health/readiness`，围绕 Spring Boot 的 `LivenessState`、`ReadinessState` 来表达 Kubernetes Probe 状态，通常比随便写一个 `/test` 接口更清晰。

## 真实微服务里的探针设计

假设商品服务启动时需要连接 Nacos、读取配置、初始化 MySQL 连接池、连接 Redis、加载本地热点商品缓存，整个过程可能需要 45 秒。这时 Startup Probe 可以给 120 秒启动窗口；启动成功后，Liveness 只检查应用自身是否出现不可恢复问题；如果 Redis 短暂不可用，但重启商品服务不能解决 Redis 故障，那么更合理的做法通常是让 Readiness 失败，使 Pod 暂时退出 Service 流量池，等 Redis 恢复后再重新接入。

```mermaid
flowchart TD
  A["Product Service 启动"] --> B["读取配置"]
  B --> C["初始化连接池"]
  C --> D["加载热点缓存"]
  D --> E["startupProbe 成功"]
  E --> F["开始 Liveness / Readiness"]
  G["Redis 短暂不可用"] --> H["Readiness 失败，退出流量池"]
  H --> I["Redis 恢复"]
  I --> J["Readiness 成功，重新接流量"]
```

## 排查探针问题的常用命令

排查探针问题时，先用 `kubectl get pods` 看整体状态，用 `kubectl get pods -w` 持续观察 Ready、Status、Restarts 的变化，再用 `kubectl describe pod POD_NAME` 查看 Events。很多 Probe 失败、容器被杀、镜像拉取、调度失败都会在 Events 中留下线索。

```bash
kubectl get pods
kubectl get pods -w
kubectl describe pod POD_NAME
kubectl logs POD_NAME
kubectl logs POD_NAME --previous
```

如果容器已经因为 Liveness 失败重启过，`kubectl logs POD_NAME` 看到的是新容器日志，而 `kubectl logs POD_NAME --previous` 可以看到上一次被杀掉的容器日志。排查 `CrashLoopBackOff`、Liveness Probe Failed、应用异常退出、OOMKilled 时，这个命令很重要。


