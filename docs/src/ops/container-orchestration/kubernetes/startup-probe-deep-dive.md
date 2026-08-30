---
title: K8s-深入启动探针
---


## Startup Probe 解决什么问题

Startup Probe 主要解决一个问题：**应用启动比较慢时，Kubernetes 如何判断它是在正常初始化，还是已经启动失败**。很多 Java、Python、AI 推理、规则引擎和大型业务系统，并不是容器进程一启动就能立即提供服务。Spring Boot 可能要先启动 JVM、初始化 Spring Context、加载配置、建立数据库连接池、加载缓存、初始化业务组件，最后 HTTP Server 才真正可用。

```mermaid
flowchart TD
  A["容器启动"] --> B["JVM / 运行时启动"]
  B --> C["应用上下文初始化"]
  C --> D["加载配置和本地资源"]
  D --> E["建立连接池和缓存"]
  E --> F["业务组件准备完成"]
  F --> G["Startup Probe 成功"]
```

这个过程可能需要 30 秒、60 秒、120 秒甚至更久。Startup Probe 的作用，就是允许应用在一个明确的启动窗口内完成初始化；如果探针最终成功，说明启动阶段完成；如果连续失败达到阈值，kubelet 会终止容器，再根据 Pod 的重启策略重新启动。

## 生命周期

Startup Probe 是一个有限状态判断过程。它只负责启动阶段，一旦成功，这个探针本身就结束，不会继续周期性执行。生产上可以把它理解成：**容器启动后的初始化保护器**。

```mermaid
stateDiagram-v2
  [*] --> ContainerStarted
  ContainerStarted --> Probing
  Probing --> Probing: Probe Failure / 未达到 failureThreshold
  Probing --> StartupSuccess: Probe Success
  Probing --> ContainerRestart: Failure 达到 failureThreshold
  ContainerRestart --> ContainerStarted
  StartupSuccess --> [*]
```

Startup Probe 成功以前，Liveness Probe 和 Readiness Probe 不会真正开始工作。这个机制非常重要，因为它可以避免慢启动应用还没准备好，就被 Liveness 误判为不可用并杀掉。

## 基础配置

一个最基础的 Startup Probe 可以这样写。这里用 Nginx 演示，`periodSeconds: 5` 和 `failureThreshold: 12` 表示大约给应用 60 秒启动窗口。

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: nginx-demo
spec:
  containers:
    - name: nginx
      image: nginx:1.27-alpine
      ports:
        - containerPort: 80
      startupProbe:
        httpGet:
          path: /index.html
          port: 80
        periodSeconds: 5
        timeoutSeconds: 2
        failureThreshold: 12
```

应用后可以观察 Pod 和探针事件：

```bash
kubectl apply -f nginx-demo.yaml
kubectl get pod -w
kubectl describe pod nginx-demo
```

`kubectl describe pod` 中通常可以看到类似 `Startup: http-get http://:80/index.html delay=0s timeout=2s period=5s #success=1 #failure=12` 的配置摘要。

## 参数设计

Startup Probe 常用参数包括 `initialDelaySeconds`、`periodSeconds`、`timeoutSeconds`、`failureThreshold` 和 `successThreshold`。其中最关键的是 `periodSeconds` 与 `failureThreshold`，它们共同决定启动窗口。

```yaml
startupProbe:
  httpGet:
    path: /health/startup
    port: 8080
  initialDelaySeconds: 0
  periodSeconds: 5
  timeoutSeconds: 2
  failureThreshold: 30
  successThreshold: 1
```

`initialDelaySeconds` 表示容器启动后等待多少秒再执行第一次探测。Startup Probe 本身已经具备启动容忍能力，所以生产环境通常没有必要设置特别大的初始延迟；如果应用 30 秒就启动完成，但 `initialDelaySeconds` 写成 120，kubelet 仍然要等到 120 秒才第一次探测。很多场景更推荐 `initialDelaySeconds: 0`，让 Startup Probe 尽早开始。

`periodSeconds` 表示两次 Startup Probe 之间的探测周期。周期越短，应用启动完成后越快被发现，但探测频率也越高。HTTP Probe 通常问题不大，如果使用 Exec Probe，并且集群里同时有大量 Pod 启动，就可能带来额外进程创建开销。生产环境常见值是 3 秒、5 秒或 10 秒。

`timeoutSeconds` 表示单次探测允许执行的最长时间。如果健康接口平均响应 1.3 秒，P99 是 2.5 秒，但 `timeoutSeconds` 写成 1，就可能出现应用本身没有异常、探针却经常超时的情况。Startup Endpoint 应该尽量快速、稳定、低开销。

`failureThreshold` 是 Startup Probe 最关键的参数之一。通常可以近似认为：**最大启动窗口 ≈ periodSeconds × failureThreshold**。例如 `periodSeconds: 5`、`failureThreshold: 36`，启动窗口大约是 180 秒。

```mermaid
flowchart TD
  A["执行 Startup Probe"] --> B{"成功?"}
  B -->|是| C["Startup Probe 完成"]
  B -->|否| D["Failure + 1"]
  D --> E{"达到 failureThreshold?"}
  E -->|否| F["等待 periodSeconds"]
  F --> A
  E -->|是| G["kubelet 终止容器"]
  G --> H["容器重新启动"]
```

`successThreshold` 对 Startup Probe 必须是 1，也就是只要成功一次就认为启动成功，不存在连续成功 3 次才算启动完成的配置。

## 启动窗口怎么算

生产环境不要直接复制别人的 `failureThreshold: 30`、`periodSeconds: 10`，而应该根据真实应用启动耗时计算。假设多次统计后发现启动耗时是 P50 42 秒、P90 68 秒、P95 82 秒、P99 110 秒、最大 126 秒，那么可以把目标启动窗口设置为 150 到 180 秒，给正常抖动留出余量。

```mermaid
flowchart LR
  A["统计真实启动时间"] --> B["参考 P95 / P99"]
  B --> C["增加安全余量"]
  C --> D["确定最大启动窗口"]
  D --> E["选择 periodSeconds"]
  E --> F["计算 failureThreshold"]
```

不要把 `timeoutSeconds` 乘进启动窗口。`timeoutSeconds` 表示单次 Probe 最长允许执行多久，不是整个启动周期再额外乘一次。容量设计时通常使用 `Startup Window ≈ periodSeconds × failureThreshold` 即可，实际墙钟时间还会受到单次探测实际耗时、kubelet 调度、容器终止过程、`terminationGracePeriodSeconds` 等影响，所以它是启动窗口设计值，不是毫秒级定时器。

| 应用最大正常启动时间 | 推荐 `periodSeconds` | 推荐 `failureThreshold` | 允许窗口 |
| --- | --- | --- | --- |
| 30 秒 | 3 | 15 | 45 秒 |
| 60 秒 | 5 | 18 | 90 秒 |
| 120 秒 | 5 | 30 | 150 秒 |
| 180 秒 | 5 | 42 | 210 秒 |
| 300 秒 | 10 | 36 | 360 秒 |

这些参数只是参考，真正配置时应该根据自己的服务启动统计和集群资源情况调整。不要刚好卡着最大启动时间配置，否则一次节点 CPU 抖动、磁盘 IO 抖动或网络抖动就可能导致容器被误杀。

## HTTP GET Startup Probe

HTTP GET 是生产环境最常见的 Startup Probe。kubelet 会周期性访问 `http://PodIP:8080/health/startup`，HTTP 状态码在 `200 <= statusCode < 400` 时认为成功，其他状态码通常认为失败。

```yaml
startupProbe:
  httpGet:
    path: /health/startup
    port: 8080
    scheme: HTTP
  periodSeconds: 5
  timeoutSeconds: 2
  failureThreshold: 30
```

```mermaid
flowchart LR
  A["kubelet"] --> B["Pod IP"]
  B --> C["Container Port"]
  C --> D["/health/startup"]
  D --> E{"HTTP Status"}
  E -->|"200 - 399"| F["Success"]
  E -->|"其他状态码"| G["Failure"]
```

需要注意，HTTP Probe 不是从 Ingress 或 Service 发起的，而是 kubelet 从节点侧访问 Pod IP 和容器端口。所以 Ingress 能访问不代表 Startup Probe 一定正常，Service ClusterIP 能访问也不能直接证明 Startup Probe 正常。排障时应该重点检查 Pod IP、监听端口、监听地址、HTTP Path、HTTP 返回码和响应时间。

```mermaid
flowchart LR
  A["Node"] --> B["kubelet"]
  B --> C["Pod IP"]
  C --> D["Container Port"]
  D --> E["HTTP Endpoint"]
```

## 应用只监听 127.0.0.1 的问题

一个很容易踩的坑是应用只监听 `127.0.0.1:8080`。进入容器执行 `curl http://127.0.0.1:8080/health/startup` 可能正常，但 Startup Probe 仍然失败，因为 Probe 通常访问的是 `PodIP:8080`，不是容器内部的 `127.0.0.1:8080`。

```bash
kubectl exec -it POD_NAME -- ss -lntp
```

如果看到服务只监听 `127.0.0.1:8080`，需要确认应用是否应该改为监听 `0.0.0.0:8080`。例如 Spring Boot 可以配置：

```yaml
server:
  address: 0.0.0.0
  port: 8080
```

## TCP Socket Startup Probe

如果服务没有 HTTP 启动检查接口，可以使用 TCP Startup Probe。TCP Probe 判断的是端口是否能够建立 TCP 连接，适合 Nginx、TCP 服务、某些传统中间件和没有 HTTP Health Endpoint 的程序。

```yaml
startupProbe:
  tcpSocket:
    port: 8080
  periodSeconds: 5
  timeoutSeconds: 2
  failureThreshold: 30
```

TCP Probe 的局限也很明显：**端口已经 LISTEN 不代表业务初始化全部完成**。如果程序是端口先启动、业务后初始化，TCP Probe 可能过早认为 Startup 成功。只要条件允许，Startup Probe 最好检查真正能代表应用初始化完成的状态。

```mermaid
flowchart TD
  A["进程启动"] --> B["8080 开始监听"]
  B --> C["TCP Startup Probe 成功"]
  C --> D["应用仍在加载缓存"]
  D --> E["业务实际尚未初始化完成"]
```

## Exec Startup Probe

Exec Probe 会在容器内部执行指定命令，并根据退出码判断成功或失败。退出码 0 表示成功，非 0 表示失败。比如应用初始化完成后创建 `/tmp/startup.completed`，Startup Probe 就可以检查这个文件是否存在。

```yaml
startupProbe:
  exec:
    command:
      - sh
      - -c
      - test -f /tmp/startup.completed
  periodSeconds: 5
  timeoutSeconds: 2
  failureThreshold: 30
```

Exec Probe 不建议做复杂逻辑，尤其不要执行大型脚本、大量文件扫描、大 SQL、远程 SSH 或长时间计算。Startup Probe 会周期性执行，如果 500 个 Pod 每 5 秒都创建一个 Shell 进程执行复杂命令，会产生不必要的运行开销。大规模集群中，HTTP 或 TCP 通常比高频 Exec 更轻量。

## gRPC Startup Probe

对于原生 gRPC 服务，也可以直接配置 gRPC Startup Probe，前提是应用实现了 gRPC Health Checking Protocol。生产上要注意 gRPC Probe 使用数字端口，不要写成命名端口。

```yaml
startupProbe:
  grpc:
    port: 50051
    service: startup
  periodSeconds: 5
  timeoutSeconds: 2
  failureThreshold: 30
```

## 应该检查什么

Startup Probe 应该回答的问题很明确：**当前应用是否已经完成启动初始化**。它可以检查 Spring Context 是否初始化完成、配置是否加载完成、本地初始化任务是否完成、规则或模型是否加载完成、核心线程是否启动、必要本地资源是否准备完成。

Startup Probe 不适合设计成整个系统所有依赖的总健康检查。不要在启动探针里检查数据库、Redis、RabbitMQ、LDAP、NAS、第三方接口和十几个微服务，否则外部系统一次短暂网络抖动，就可能导致应用自己没有问题却进入不断重启。

```mermaid
flowchart TD
  A["Pod 启动"] --> B["Startup Probe"]
  B --> C["调用第三方系统"]
  C --> D["第三方系统网络抖动"]
  D --> E["Startup Failure"]
  E --> F["容器重启"]
  F --> A
```

## 常见故障速查

| 现象 | 优先排查方向 |
| --- | --- |
| `404` | Path 写错、`context-path` 不一致、健康接口未暴露 |
| `401 / 403` | 探针接口被认证或鉴权保护 |
| `connection refused` | 端口未监听、端口配置错误、监听地址错误 |
| `context deadline exceeded` | `timeoutSeconds` 太短或接口执行过慢 |
| Exec timeout | 命令运行时间超过 `timeoutSeconds` |
| Exec non-zero | Shell 命令退出码非 0 |
| RestartCount 持续增加 | Startup Probe 长期失败导致容器不断重启 |
| 本地 curl 正常但 Probe 失败 | Pod IP、监听地址、端口、路径不一致 |
| 启动偶发失败 | `failureThreshold` 太紧或启动耗时抖动 |
| 大批 Pod 同时启动失败 | 节点资源、外部初始化依赖、统一参数过紧 |

如果看到 `Startup probe failed: HTTP probe failed with statuscode: 404`，通常说明网络基本可达、端口已经监听、HTTP Server 已经响应，问题集中在 Probe Path 写错、应用 context-path 不一致、健康接口没有暴露、误用了 Ingress 对外路径或 Gateway 重写后的路径。Startup Probe 应该使用 Pod 内部真实路径。

如果看到 `connection refused`，优先检查应用是否监听端口、Probe 端口是否配置正确、应用是否启动后马上崩溃、是否只监听 `127.0.0.1`、实际服务端口是否变化。如果看到 `context deadline exceeded`，重点判断接口执行时间过长还是 `timeoutSeconds` 太短。

## 排障顺序

遇到 Startup Probe 失败，可以按照下面顺序处理：先看 Pod 状态，再看 `describe` 和 Events，然后看当前日志和上一轮容器日志，接着检查端口监听，最后手动执行 Probe 来判断 Path、Port、Timeout 或应用启动问题。

```mermaid
flowchart TD
  A["Startup Probe Failure"] --> B["kubectl get pod"]
  B --> C["kubectl describe pod"]
  C --> D["查看 Events"]
  D --> E["查看当前容器日志"]
  E --> F["查看 --previous 日志"]
  F --> G["检查端口监听"]
  G --> H["手动执行 Probe"]
  H --> I["定位 Path / Port / Timeout / 应用问题"]
```

常用命令：

```bash
kubectl get pod -n production -o wide
kubectl get pod -n production -w
kubectl describe pod POD_NAME -n production
kubectl get events -n production --sort-by=.lastTimestamp
kubectl get events -n production --field-selector involvedObject.name=POD_NAME --sort-by=.lastTimestamp
kubectl logs POD_NAME -c CONTAINER_NAME -n production
kubectl logs POD_NAME -c CONTAINER_NAME -n production --previous
kubectl exec -it POD_NAME -n production -- ss -lntp
kubectl exec -it POD_NAME -n production -- curl -v http://127.0.0.1:8080/health/startup
kubectl get pod POD_NAME -n production -o jsonpath='{.status.containerStatuses[*].restartCount}'
kubectl get pod POD_NAME -n production -o jsonpath='{.status.containerStatuses[*].lastState.terminated.reason}'
kubectl get pod POD_NAME -n production -o jsonpath='{.status.containerStatuses[*].lastState.terminated.exitCode}'
kubectl get pod POD_NAME -n production -o yaml | grep -A20 startupProbe
```

如果 Startup Probe 已经导致容器重启，`kubectl logs POD_NAME` 看到的是当前这一轮容器日志，真正导致上一轮失败的异常可能已经不在当前日志中。这时要使用 `kubectl logs POD_NAME --previous`。

## 修改探针应该修改 Workload

生产中 Pod 通常由 Deployment、StatefulSet 或 DaemonSet 创建，所以不要把 `kubectl edit pod` 当成长期修改方式。应该修改上层 Workload，例如 `kubectl edit deployment DEPLOYMENT_NAME`，然后观察滚动发布和新 Pod 状态。

```bash
kubectl edit deployment DEPLOYMENT_NAME -n production
kubectl rollout status deployment/DEPLOYMENT_NAME -n production
kubectl get pod -n production -w
```

## Java 服务启动越来越慢怎么办

Startup Probe 可以避免应用因为启动慢被提前杀掉，但它不能解决应用为什么越来越慢。比如历史启动 35 秒，现在变成 110 秒，即使配置了 300 秒启动窗口并最终正常启动，也仍然应该继续调查。常见原因包括 CPU Limit 太低、JVM 初始化变慢、数据库连接慢、DNS 解析慢、配置中心访问慢、NAS 或 NFS IO 变慢、缓存初始化数据量增长、类加载数量增长、远程依赖响应变慢、节点资源竞争等。

Startup Probe 的职责是给正常但耗时的初始化过程足够时间，不是掩盖启动性能退化。如果经常失败，不要第一反应只是把 `failureThreshold` 调大，而应该先判断是探针配置有问题，还是应用启动真的变慢了。

## 可运行示例：错误路径导致启动探针失败

下面这个示例故意把 Startup Probe 配到不存在的路径 `/api/not-exists`。Nginx 容器本身能启动，但探针会收到 404，连续失败达到阈值后容器会被 kubelet 重启，适合用来观察 `RESTARTS` 增加和 Events 中的 `Startup probe failed`。

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: nginx-startup-probe-bad-path
  namespace: default
spec:
  containers:
    - name: nginx
      image: nginx:1.27-alpine
      ports:
        - name: http
          containerPort: 80
      startupProbe:
        httpGet:
          path: /api/not-exists
          port: http
        periodSeconds: 5
        timeoutSeconds: 2
        failureThreshold: 3
      resources:
        requests:
          cpu: 25m
          memory: 32Mi
        limits:
          cpu: 100m
          memory: 64Mi
```

示例文件也放在 `docs/src/ops/container-orchestration/kubernetes/examples/nginx-startup-probe-bad-path.yaml`，可以直接运行：

```bash
kubectl apply -f docs/src/ops/container-orchestration/kubernetes/examples/nginx-startup-probe-bad-path.yaml
kubectl get pod nginx-startup-probe-bad-path -w
kubectl describe pod nginx-startup-probe-bad-path
```

修复方式就是把路径改成 Nginx 默认存在的 `/index.html`，也可以直接用下面命令清理后重新创建正确版本：

```bash
kubectl delete -f docs/src/ops/container-orchestration/kubernetes/examples/nginx-startup-probe-bad-path.yaml
```

正确配置示例：

```yaml
startupProbe:
  httpGet:
    path: /index.html
    port: http
  periodSeconds: 5
  timeoutSeconds: 2
  failureThreshold: 3
```

## 总结

Startup Probe 的正确定位是：**给正常但耗时的初始化过程足够时间，同时对真正无法完成启动的容器建立明确失败边界**。生产上真正要控制好的只有几件事：Startup Endpoint 是否准确、Probe 方式是否合适、`timeoutSeconds` 是否合理、`periodSeconds` 是否合理、`failureThreshold` 是否覆盖真实的 P95 或 P99 启动时间。
