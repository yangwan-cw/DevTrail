---
title: K8s-深入存活探针
---

# K8s-深入存活探针

核心目标只有一个：理解 kubelet 如何通过 Liveness Probe 判断容器已经进入不可恢复状态，并触发容器重启。

## Liveness Probe 解决什么问题

容器进程存在，并不代表应用一定正常。例如 Java 进程仍然存在，`PID 1` 仍然是 `java -jar app.jar`，但应用内部可能已经发生死锁、主工作线程阻塞、事件循环卡死、HTTP Server 无法继续处理请求、内部状态损坏且无法自行恢复。此时容器从进程角度仍然是 `Running`，但应用实际上已经失去工作能力。

Liveness Probe 的作用，就是持续判断：**这个容器是否还处于能够继续工作的状态**。当连续失败达到 `failureThreshold` 后，kubelet 会终止该容器，并按照 Pod 的重启策略处理。它应该用于识别需要通过“重启”才能恢复的问题，例如应用死锁，而不是所有临时异常。

```mermaid
flowchart TD
  A["容器运行"] --> B["kubelet 执行 Liveness Probe"]
  B --> C{"探测成功?"}
  C -->|是| D["容器继续运行"]
  D --> B
  C -->|否| E["连续失败次数 +1"]
  E --> F{"达到 failureThreshold?"}
  F -->|否| G["等待下一次探测"]
  G --> B
  F -->|是| H["kubelet 终止容器"]
  H --> I["根据 restartPolicy 重启"]
  I --> A
```

## 基础配置

一个最基础的 HTTP Liveness Probe 可以这样写。这里用 Nginx 演示，容器启动 5 秒后开始探测，每 10 秒检查一次，单次最多等待 2 秒，连续失败 3 次后触发容器重启。

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: nginx-liveness
spec:
  containers:
    - name: nginx
      image: nginx:1.27-alpine
      ports:
        - containerPort: 80
      livenessProbe:
        httpGet:
          path: /index.html
          port: 80
        initialDelaySeconds: 5
        periodSeconds: 10
        timeoutSeconds: 2
        failureThreshold: 3
```

应用后可以观察 Pod 和探针配置：

```bash
kubectl apply -f nginx-liveness.yaml
kubectl get pod nginx-liveness -w
kubectl describe pod nginx-liveness
```

`kubectl describe pod` 中通常能看到类似 `Liveness: http-get http://:80/index.html delay=5s timeout=2s period=10s #success=1 #failure=3` 的信息。

## 执行周期

假设配置为 `initialDelaySeconds: 5`、`periodSeconds: 10`、`failureThreshold: 3`，那么容器启动后先等待 5 秒，再开始执行 Liveness Probe；如果连续 3 次失败，kubelet 才会终止容器并重新启动。如果中途有一次探测成功，例如 `Failure -> Failure -> Success -> Failure`，前面的连续失败不会继续累计。

```mermaid
sequenceDiagram
  participant C as Container
  participant K as kubelet
  participant A as Application
  C->>A: 应用运行
  Note over K: initialDelaySeconds = 5s
  K->>A: Probe 1
  A-->>K: Failure
  Note over K: 等待 periodSeconds
  K->>A: Probe 2
  A-->>K: Failure
  Note over K: 等待 periodSeconds
  K->>A: Probe 3
  A-->>K: Failure
  K->>C: 终止容器
  K->>C: 按 restartPolicy 重新启动
```

## 参数设计

`initialDelaySeconds` 表示什么时候开始第一次 Liveness Probe。如果已经配置 Startup Probe，需要注意 Liveness 会等 Startup Probe 成功后才开始执行，所以生产环境中如果已经通过 Startup Probe 管理慢启动阶段，通常没有必要再给 Liveness 配置特别大的启动延迟。

`periodSeconds` 表示 Liveness Probe 的执行周期，默认值通常是 10 秒，最小值是 1 秒。周期越小，故障发现越快，但探测频率越高；周期越大，探测开销越低，但故障发现更慢。普通 Web 应用常见配置是 5 秒、10 秒或 15 秒，不建议在没有明确需求时给大量 Pod 配置 `periodSeconds: 1`，尤其是 Exec Probe。

```mermaid
flowchart LR
  A["periodSeconds 较小"] --> B["故障发现更快"]
  A --> C["探测频率更高"]
  D["periodSeconds 较大"] --> E["探测开销更低"]
  D --> F["故障发现更慢"]
```

`timeoutSeconds` 表示单次探测最多允许执行多长时间。如果一次 HTTP 请求、TCP 连接或 Exec 命令超过这个时间仍未完成，本次 Probe 就会失败。需要区分 HTTP 404 和请求超时：404 是服务已经返回结果，会立即判定失败；只有连接、响应或命令迟迟没有完成时，`timeoutSeconds` 才真正发挥作用。

`failureThreshold` 表示连续失败多少次以后认为容器已经不健康。可以近似理解为：**故障确认窗口 ≈ periodSeconds × failureThreshold**。例如 `periodSeconds: 5`、`failureThreshold: 3`，大约连续 15 秒失败才会触发重启。它不是严格定时器，真实时间还会受到第一次探测发生时间、单次探测耗时、kubelet 调度、容器优雅终止时间等影响。

`successThreshold` 对 Liveness Probe 必须是 1，也就是一次成功就恢复为正常探测状态，不能配置为连续成功 3 次才恢复。

## HTTP Liveness Probe

HTTP 是最常见的 Liveness Probe。kubelet 会访问 Pod IP 和容器端口上的指定路径，HTTP 状态码 `200 <= statusCode < 400` 认为成功，其他状态码认为失败。

```yaml
livenessProbe:
  httpGet:
    path: /health/live
    port: 8080
    scheme: HTTP
  periodSeconds: 10
  timeoutSeconds: 2
  failureThreshold: 3
```

```mermaid
flowchart LR
  A["kubelet"] --> B["Pod IP"]
  B --> C["8080"]
  C --> D["/health/live"]
  D --> E{"HTTP Status"}
  E -->|"200 - 399"| F["Success"]
  E -->|"其他状态码"| G["Failure"]
```

HTTP Liveness Endpoint 最好只检查应用内部非常核心、非常稳定的状态，例如主事件循环是否工作、核心工作线程是否还能够处理任务、应用是否进入死锁状态、内部状态是否不可恢复、核心服务线程是否已经停止。它应该低成本、低延迟、无复杂 IO、尽量无外部依赖、结果稳定。

## TCP、Exec 与 gRPC

如果应用没有 HTTP 健康接口，可以使用 TCP Liveness Probe 检查端口是否还能建立连接。它适合一些传统 TCP 服务，但无法判断业务线程是否死锁、请求是否还能处理、内部状态是否损坏，所以复杂业务系统通常更适合 HTTP 或 gRPC。

```yaml
livenessProbe:
  tcpSocket:
    port: 8080
  initialDelaySeconds: 5
  periodSeconds: 10
  timeoutSeconds: 2
  failureThreshold: 3
```

Exec Probe 会在容器内部执行命令，并根据退出码判断成功或失败。退出码 0 表示成功，非 0 表示失败。

```yaml
livenessProbe:
  exec:
    command:
      - sh
      - -c
      - test -f /tmp/healthy
  periodSeconds: 10
  timeoutSeconds: 2
  failureThreshold: 3
```

Exec Probe 的生产风险是每次探测都要在容器内部执行命令。如果 1000 个 Pod 每 2 秒都执行一次 Exec Probe，会持续产生额外进程创建开销。不要把 Liveness 写成复杂 Shell、大量文件扫描、访问多个远程服务、执行大 SQL 或运行几十秒脚本。

原生 gRPC 服务可以配置 gRPC Liveness Probe，前提是应用实现了 gRPC Health Checking Protocol。gRPC Probe 使用数字端口，不支持命名端口。

```yaml
livenessProbe:
  grpc:
    port: 50051
    service: liveness
  periodSeconds: 10
  timeoutSeconds: 2
  failureThreshold: 3
```

## 不要轻易检查外部依赖

Liveness 最危险的设计之一是把“数据库连不上”直接等同于 `Liveness Failure`。假设 MySQL 短暂异常，所有 Pod 的 Liveness 都失败，大量容器同时重启，可用实例进一步减少，剩余实例压力升高，更多 Probe 超时，最终一个数据库短暂故障被放大成应用集群重启风暴。

```mermaid
flowchart TD
  A["MySQL 短暂异常"] --> B["所有 Pod Liveness Failure"]
  B --> C["大量容器同时重启"]
  C --> D["可用实例进一步减少"]
  D --> E["剩余实例压力升高"]
  E --> F["更多 Probe 超时"]
  F --> C
```

同样需要谨慎对待 Redis、RabbitMQ、NAS、LDAP、DNS、第三方 HTTP API 和其他微服务。判断原则仍然是：**这个依赖失败以后，重启当前容器到底有没有用**。如果答案是没有，就不应该轻易成为 Liveness Failure 的条件。

## 不要让 Liveness 做复杂业务

错误的 Liveness Endpoint 可能会查询 MySQL、访问 Redis、访问 MQ、调用多个微服务、扫描 NAS 文件。这样不仅容易误判，而且 Probe 自己会产生业务压力。更合理的是让 kubelet 调用 `/health/live`，应用只检查内部轻量状态，然后快速返回。

```mermaid
flowchart LR
  A["kubelet"] --> B["/health/live"]
  B --> C["应用内部轻量状态"]
  C --> D["快速返回"]
```

Liveness 不是越敏感越好，而是只在真正需要重启时才触发。假设高峰期 CPU 打满，健康接口从 50ms 上升到 1.5s，而配置是 `periodSeconds: 2`、`timeoutSeconds: 1`、`failureThreshold: 2`，就可能因为 Probe Timeout 触发大量重启，导致可用实例减少、剩余实例压力更高，形成级联故障。

```mermaid
flowchart TD
  A["业务高峰"] --> B["CPU 饱和"]
  B --> C["健康接口变慢"]
  C --> D["Probe Timeout"]
  D --> E["容器重启"]
  E --> F["可用实例减少"]
  F --> G["剩余实例压力更高"]
  G --> B
```

## failureThreshold 怎么设计

如果正常健康接口 P99 是 300ms，偶发 GC Pause 是 1.5s，真正卡死以后完全无响应，那么 `timeoutSeconds: 1`、`failureThreshold: 1` 可能因为一次 GC Pause 就重启容器。更合理的起点是 `periodSeconds: 10`、`timeoutSeconds: 2`、`failureThreshold: 3`，这样可以容忍单次短暂抖动，但持续失败仍然能触发恢复。

```mermaid
flowchart LR
  A["瞬时异常"] --> B["一次 Probe Failure"]
  B --> C["下一次恢复"]
  C --> D["不重启"]
  E["持续异常"] --> F["连续 Failure"]
  F --> G["达到 failureThreshold"]
  G --> H["重启"]
```

## terminationGracePeriodSeconds

Liveness Probe 判断失败以后，并不意味着一定瞬间 `SIGKILL`。可以给 Probe 单独设置 `terminationGracePeriodSeconds`，表示 Liveness 触发终止后允许应用进行一定时间的优雅退出，超过时间仍未停止才强制终止。

```yaml
livenessProbe:
  httpGet:
    path: /health/live
    port: 8080
  periodSeconds: 10
  timeoutSeconds: 2
  failureThreshold: 3
  terminationGracePeriodSeconds: 5
```

这个字段可以覆盖 Pod 级的 `spec.terminationGracePeriodSeconds`。如果应用不需要很长清理时间，可以根据业务配置更短的 Probe 级终止时间；但不要无脑设置成 1 秒，如果应用需要刷日志、提交事务、关闭连接、释放文件锁，过短会破坏优雅退出。

## 常见故障速查

| 现象 | 优先排查方向 |
| --- | --- |
| `404` | Probe Path、`context-path`、接口是否存在 |
| `401 / 403` | 健康接口是否被认证或鉴权保护 |
| `connection refused` | 端口、监听地址、应用进程、Probe Port |
| `context deadline exceeded` | `timeoutSeconds`、CPU、GC、锁、IO |
| Restart Count 不断增加 | 持续 Liveness Failure |
| Exec Probe 失败 | 命令退出码、命令耗时、容器内环境 |
| 高峰期大量 Pod 同时重启 | Probe 太敏感、资源饱和 |
| 数据库故障导致应用全部重启 | Liveness 设计错误 |
| 本地 curl 正常但 Probe 失败 | Pod IP、监听地址、Probe 配置 |
| 一次抖动就重启 | `failureThreshold` 太低 |
| 重启恢复很慢 | `terminationGracePeriodSeconds`、应用启动耗时 |

如果看到 `HTTP probe failed with statuscode: 404`，通常说明 Pod 网络基本可达、端口已经监听、HTTP Server 可以返回结果，优先检查 path 写错、`context-path` 不一致、接口不存在、误用了 Ingress 路径或 Gateway 重写后的路径。Probe 应该访问 Pod 内真正的 endpoint。

如果看到 `connect: connection refused`，说明 TCP 连接没有建立，优先检查端口是否存在、应用进程是否还运行、监听地址是否正确、Probe Port 是否正确、应用是否已经关闭监听线程。如果看到 `context deadline exceeded`，先判断健康接口是本来就慢，还是 CPU、GC、线程池、锁竞争、IO 等导致变慢。

## 排障顺序

遇到 Liveness Failure，不要看到 `RestartCount = 10` 就直接把 `failureThreshold` 调大。推荐顺序是先看 Pod 状态，再看 `describe` 和 Events，然后检查 Restart Count、当前日志、上一轮容器日志，接着手动执行 Probe，并继续判断是探针配置错误还是应用内部真的失活。

```mermaid
flowchart TD
  A["Liveness Failure"] --> B["kubectl get pod"]
  B --> C["kubectl describe pod"]
  C --> D["查看 Events"]
  D --> E["检查 Restart Count"]
  E --> F["kubectl logs"]
  F --> G["kubectl logs --previous"]
  G --> H["手动执行 Probe"]
  H --> I["检查端口 / Path / Timeout"]
  I --> J["判断应用内部是否真的失活"]
```

常用命令：

```bash
kubectl get pod -n production -o wide
kubectl get pod -n production -w
kubectl describe pod POD_NAME -n production
kubectl get events -n production --sort-by=.lastTimestamp
kubectl logs POD_NAME -c CONTAINER_NAME -n production
kubectl logs POD_NAME -c CONTAINER_NAME -n production --previous
kubectl get pod POD_NAME -n production -o jsonpath='{.status.containerStatuses[*].restartCount}'
kubectl get pod POD_NAME -n production -o jsonpath='{.status.containerStatuses[*].lastState.terminated.reason}'
kubectl get pod POD_NAME -n production -o jsonpath='{.status.containerStatuses[*].lastState.terminated.exitCode}'
kubectl exec -it POD_NAME -n production -- ss -lntp
kubectl get pod POD_NAME -n production -o yaml | grep -A20 livenessProbe
```

手动模拟 HTTP Liveness Probe：

```bash
kubectl exec -it POD_NAME -- sh
curl -v http://127.0.0.1:8080/health/live
wget -S -O- http://127.0.0.1:8080/health/live
```

如果容器内本地访问正常，而 kubelet Probe 失败，再继续检查应用监听地址、Pod IP、Probe Port、HTTP Host 和超时时间。生产环境应该修改 Deployment、StatefulSet 等上层 Workload，而不是把直接编辑单个 Pod 当成长期配置方式。

## 生产参数模板

普通 Web 服务可以从下面的参数开始评估。它表达的是每 10 秒检查一次，单次最多等待 2 秒，连续失败 3 次才认为需要重启，Probe 失败后最多给应用 10 秒退出。

```yaml
livenessProbe:
  httpGet:
    path: /health/live
    port: 8080
  periodSeconds: 10
  timeoutSeconds: 2
  failureThreshold: 3
  successThreshold: 1
  terminationGracePeriodSeconds: 10
```

这只是一个起点。真正参数应该来自健康接口 P99、应用允许的故障恢复时间、偶发 GC 或 CPU 抖动、业务峰值延迟、应用优雅退出需要的时间。

## 可运行示例：用 emptyDir 演示 Liveness 自动恢复

下面使用 Nginx 模拟“健康文件存在表示应用存活，健康文件不存在表示应用失去工作能力”。这个例子故意初始不创建 `/health/started.html`，所以 Liveness 会收到 404 并触发容器重启。随后手动创建文件，Liveness 会恢复成功。

这里使用 `emptyDir` 是为了说明一个关键点：**容器重启不等于 Pod 删除**。`emptyDir` 的生命周期和 Pod 一致，在同一个 Pod 内发生容器重启时，`emptyDir` 会保留，因此非常适合演示 Liveness Probe 自动恢复。

```mermaid
flowchart TD
  A["Pod 创建"] --> B["创建 emptyDir"]
  B --> C["Container 第一次运行"]
  C --> D["Liveness Failure"]
  D --> E["Container 重启"]
  E --> F["emptyDir 仍存在"]
  F --> G["Container 再次挂载同一数据"]
  G --> H["Pod 被删除"]
  H --> I["emptyDir 被删除"]
```

完整 YAML：

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: nginx-liveness
  namespace: default
spec:
  restartPolicy: Always
  volumes:
    - name: health-data
      emptyDir: {}
  containers:
    - name: nginx
      image: nginx:1.27-alpine
      ports:
        - name: http
          containerPort: 80
      volumeMounts:
        - name: health-data
          mountPath: /usr/share/nginx/html/health
      livenessProbe:
        httpGet:
          path: /health/started.html
          port: http
        initialDelaySeconds: 3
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

示例文件也放在 `docs/src/ops/container-orchestration/kubernetes/examples/nginx-liveness-emptydir.yaml`，可以直接运行：

```bash
kubectl apply -f docs/src/ops/container-orchestration/kubernetes/examples/nginx-liveness-emptydir.yaml
kubectl get pod nginx-liveness -w
kubectl describe pod nginx-liveness
```

观察 `describe` 的 Events，通常可以看到 `Liveness probe failed: HTTP probe failed with statuscode: 404`。查看重启次数：

```bash
kubectl get pod nginx-liveness
kubectl get pod nginx-liveness -o jsonpath='{.status.containerStatuses[0].restartCount}'
kubectl get pod nginx-liveness -o jsonpath='{.status.containerStatuses[0].lastState}'
```

手动恢复健康状态：

```bash
kubectl exec nginx-liveness -- sh -c 'echo "success" > /usr/share/nginx/html/health/started.html'
kubectl exec nginx-liveness -- cat /usr/share/nginx/html/health/started.html
kubectl exec nginx-liveness -- wget -qO- http://127.0.0.1/health/started.html
kubectl get pod nginx-liveness -w
```

如果 Liveness 已经触发过容器重启，可以查看上一轮容器日志：

```bash
kubectl logs nginx-liveness --previous
```

清理示例：

```bash
kubectl delete -f docs/src/ops/container-orchestration/kubernetes/examples/nginx-liveness-emptydir.yaml
```

## 总结

Liveness Probe 最终要回答的问题不是“这个接口能不能访问”，而是：**什么故障值得通过杀掉并重启当前容器来恢复**。只有当连续失败代表当前实例已经失去继续工作的价值，并且重启能够提高恢复概率时，Liveness Probe 才真正发挥作用。否则它可能从自动恢复机制变成自动制造故障的机制。

参考资料：[Liveness, Readiness, and Startup Probes](https://kubernetes.io/docs/concepts/workloads/pods/probes/)、[Configure Liveness, Readiness and Startup Probes](https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/)
