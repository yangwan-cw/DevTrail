---
title: K8s-深入就绪探针
---
## Readiness Probe 控制什么

Readiness Probe 不是用来判断容器是否应该重启，它控制的是：**这个 Pod 当前是否应该继续作为 Service 的后端接收流量**。当 Readiness Probe 失败达到阈值后，Pod 仍然是 `Running`，容器不会被重启，进程仍然存在，Pod IP 也仍然存在；但 Pod Ready 会变成 `False`，匹配该 Pod 的 Service 会把它视为当前不可接收正常流量的后端。

```mermaid
flowchart TD
  A["容器正常运行"] --> B["kubelet 执行 Readiness Probe"]
  B --> C{"探测成功?"}
  C -->|是| D["Pod Ready=True"]
  D --> E["EndpointSlice ready=true"]
  E --> F["Service 可以向 Pod 转发流量"]
  C -->|否| G["连续失败达到 failureThreshold"]
  G --> H["Pod Ready=False"]
  H --> I["EndpointSlice ready=false"]
  I --> J["Service 不再把普通流量转发到该 Pod"]
  J --> K["容器继续运行"]
  K --> B
```

## Pod IP 仍然可能访问

Readiness 失败后，直接访问 Pod IP 仍然可能成功，这是正常现象。Readiness Probe 不会关闭 Pod 网络、关闭容器端口、停止进程、添加防火墙规则，也不会让 Pod IP 消失。它真正影响的是 Service 后端选择，所以验证 Readiness 是否生效时，不应该只做 `curl PodIP`，更应该观察 Pod Ready Condition、EndpointSlice ready Condition 和 Service 实际后端流量。

```mermaid
flowchart LR
  A["客户端"] -->|"直连 Pod IP"| B["NotReady Pod"]
  C["客户端"] --> D["Service"]
  D --> E{"EndpointSlice ready?"}
  E -->|true| F["转发"]
  E -->|false| G["不作为普通后端"]
```

## 生命周期

Readiness Probe 会在容器运行期间持续执行。它可以处理启动阶段未准备好、运行期间临时不可用、应用过载、缓存重新加载、关键依赖暂时不可用、维护模式等场景。状态可以在 `Ready -> NotReady -> Ready` 之间动态变化，不需要重新创建 Pod。

```mermaid
stateDiagram-v2
  [*] --> Probing
  Probing --> Ready: Probe Success
  Ready --> Ready: Probe Success
  Ready --> NotReady: 连续失败达到 failureThreshold
  NotReady --> NotReady: Probe Failure
  NotReady --> Ready: 连续成功达到 successThreshold
  Ready --> [*]
```

## 基础配置

一个常见 HTTP Readiness Probe 可以这样写。它表示容器启动 5 秒后开始探测，每 5 秒检查一次，单次最多等待 2 秒，连续失败 3 次后进入 NotReady，失败后一次成功即可重新进入 Ready。

```yaml
readinessProbe:
  httpGet:
    path: /health/ready
    port: 8080
  initialDelaySeconds: 5
  periodSeconds: 5
  timeoutSeconds: 2
  failureThreshold: 3
  successThreshold: 1
```

| 参数 | 含义 |
| --- | --- |
| `initialDelaySeconds` | 容器启动后多久开始探测 |
| `periodSeconds` | 探测周期 |
| `timeoutSeconds` | 单次探测超时时间 |
| `failureThreshold` | 连续失败多少次后进入 NotReady |
| `successThreshold` | 已经失败后连续成功多少次重新进入 Ready |

## failureThreshold 与 successThreshold

`failureThreshold` 用来避免一次偶发失败就立即摘流。例如 `periodSeconds: 5`、`failureThreshold: 3` 表示需要连续 3 次失败，才认为本次 Readiness 检查整体失败。注意 `Ready=False` 并不意味着容器重启。

```mermaid
flowchart TD
  A["Readiness Probe"] --> B{"成功?"}
  B -->|是| C["维持 Ready"]
  B -->|否| D["Failure + 1"]
  D --> E{"达到 failureThreshold?"}
  E -->|否| F["继续运行"]
  F --> A
  E -->|是| G["Pod Ready=False"]
```

Readiness 的 `successThreshold` 可以大于 1，这是它很有价值的地方。例如 `successThreshold: 3` 表示 Pod 已经进入 NotReady 后，需要连续成功 3 次才能恢复 Ready。这适合防止 `Ready -> NotReady -> Ready -> NotReady` 的频繁抖动。

```mermaid
flowchart LR
  A["Ready"] --> B["NotReady"]
  B --> C["Ready"]
  C --> D["NotReady"]
  D --> E["Ready"]
```

生产上可以通过 `failureThreshold`、`successThreshold`、`periodSeconds` 建立稳定窗口。例如 `periodSeconds: 5`、`failureThreshold: 2`、`successThreshold: 2` 表示连续失败两次才摘流，连续成功两次才恢复。

## timeoutSeconds 与 periodSeconds

`timeoutSeconds` 表示一次 Readiness 请求在指定时间内没有完成就算失败。HTTP 404、500、503 属于服务器已经返回结果，不会继续等待到 timeout；timeout 主要处理连接建立太慢、HTTP 响应迟迟不返回、Exec 命令卡住、TCP 建连超时等情况。

```mermaid
sequenceDiagram
  participant K as kubelet
  participant A as Application
  K->>A: GET /health/ready
  Note over A: 接口响应变慢
  Note over K: timeoutSeconds = 2s
  K-->>K: Probe Failure
```

`periodSeconds` 不是业务级精确定时器。Kubernetes 在容器处于 NotReady 时，可能比配置的 `periodSeconds` 更频繁地执行 Readiness Probe，以便 Pod 恢复后更快重新进入 Ready。所以不要让程序逻辑依赖“Probe 一定严格每 10 秒调用一次”。

## HTTP Readiness Probe

HTTP 是最常见的 Readiness Probe。生产中通常推荐健康接口返回 `200` 表示可以接收流量，返回 `503` 表示当前暂时不应该接收业务流量。

```yaml
readinessProbe:
  httpGet:
    path: /health/ready
    port: 8080
    scheme: HTTP
  periodSeconds: 5
  timeoutSeconds: 2
  failureThreshold: 2
  successThreshold: 1
```

```mermaid
flowchart LR
  A["kubelet"] --> B["Pod IP"]
  B --> C["8080"]
  C --> D["/health/ready"]
  D --> E{"HTTP Status"}
  E -->|"200 - 399"| F["Success"]
  E -->|"其他状态码"| G["Failure"]
```

## Readiness Endpoint 应该检查什么

Readiness Endpoint 应该回答：**当前实例是否具备处理业务请求所必须的条件**。常见检查内容包括核心初始化是否完成、关键缓存是否准备好、线程池是否处于可服务状态、关键业务依赖当前是否可用、应用是否处于主动维护模式、当前是否过载到不应该继续接流量。

Readiness 可以检查外部依赖，但要谨慎。比如订单服务必须连接数据库才能处理请求，那么数据库不可用时让 Readiness 返回 False，暂时停止给这个 Pod 分发请求是合理的。但不要把十几个非关键系统全部塞进 Readiness，否则任何一个边缘系统抖动都会让 Pod 被摘流。应该区分强依赖、弱依赖和可降级依赖，只有没有它就几乎无法处理主要业务请求的依赖，才值得直接影响 Readiness。

## 过载保护和维护模式

Readiness 非常适合做过载保护。例如应用内部监控线程池，最大线程数 200，当前已经使用 198，队列大量堆积，应用可以让 `/health/ready` 暂时返回 503，Kubernetes 会把当前 Pod 摘流，让它先消化内部积压，恢复后再返回 200 重新加入流量池。

```mermaid
flowchart TD
  A["请求量增加"] --> B["Pod A 线程池严重拥塞"]
  B --> C["Readiness 返回 503"]
  C --> D["Pod A Ready=False"]
  D --> E["Service 暂停向 Pod A 分发流量"]
  E --> F["Pod A 消化内部积压"]
  F --> G["Readiness 恢复 200"]
  G --> H["Pod A 重新加入流量池"]
```

但要特别注意，如果所有 Pod 都同时因为负载过高变成 NotReady，整个 Service 可能没有正常 Ready Endpoint。所以过载型 Readiness 必须经过压测和容量设计。

Readiness 也适合应用主动摘流。比如应用提供维护模式开关，开启后 `/health/ready` 返回 503，Kubernetes 将当前实例摘出流量池；维护完成后恢复 200，实例自动重新进入 Service 后端。这适合本地缓存重建、大文件加载、内部数据切换、连接池重建、需要短暂暂停接单的业务操作。

## Endpoint 不应该太重

错误的 Readiness Endpoint 可能每次都查询 20 张表、连接 Redis、检查 RabbitMQ、访问 5 个微服务、访问 NAS、访问第三方系统。这样探针本身可能成为负担。更合理的方式是应用后台线程定期检查依赖并聚合成内存状态，Readiness 请求只读取已有状态并快速返回。

```mermaid
flowchart LR
  A["kubelet"] --> B["/health/ready"]
  B --> C["读取应用内部聚合状态"]
  C --> D["快速返回"]
```

## TCP、Exec 与 gRPC

TCP Readiness Probe 会尝试连接 `PodIP:Port`，优点是简单、轻量、不需要 HTTP Endpoint，缺点是只能判断端口能否连接，不能判断业务是否真正可以服务。

```yaml
readinessProbe:
  tcpSocket:
    port: 8080
  periodSeconds: 5
  timeoutSeconds: 2
  failureThreshold: 2
```

Exec Readiness Probe 会在容器内部执行命令，退出码 0 表示 Ready，非 0 表示 NotReady。

```yaml
readinessProbe:
  exec:
    command:
      - sh
      - -c
      - test -f /tmp/ready
  periodSeconds: 5
  timeoutSeconds: 2
  failureThreshold: 2
```

原生 gRPC 服务可以配置 gRPC Readiness Probe，前提是应用实现了 gRPC Health Checking Protocol。gRPC Probe 使用数字端口，不能使用命名端口。

```yaml
readinessProbe:
  grpc:
    port: 50051
    service: readiness
  periodSeconds: 5
  timeoutSeconds: 2
  failureThreshold: 2
```

Readiness 没有 Probe 级 `terminationGracePeriodSeconds`。Readiness Failure 不会触发容器终止，因此给 readinessProbe 配 `terminationGracePeriodSeconds` 没有意义，Kubernetes API 也不允许这样配置。

## 多容器 Pod 的 Ready 状态

如果一个 Pod 有两个容器，并且两个容器都定义了 Readiness Probe，只要其中一个容器 Ready 为 False，整个 Pod 就是 Ready False。Sidecar、代理容器等也可能导致 `Pod 0/2` 或 `Pod 1/2` 长期无法进入 Ready，排障时不能只检查主业务容器。

```mermaid
flowchart TD
  A["Container A Ready=True"] --> C{"所有需要 Ready 的容器都 Ready?"}
  B["Container B Ready=False"] --> C
  C -->|否| D["Pod Ready=False"]
```

查看每个容器 Ready 状态：

```bash
kubectl get pod POD_NAME -o jsonpath='{range .status.containerStatuses[*]}{.name}{" ready="}{.ready}{" restart="}{.restartCount}{"\n"}{end}'
```

查看 Pod Conditions：

```bash
kubectl get pod POD_NAME -o jsonpath='{range .status.conditions[*]}{.type}{"="}{.status}{"\n"}{end}'
```

## EndpointSlice 是关键证据

现代 Kubernetes 中，排查 Service 后端状态建议重点看 EndpointSlice。它比单纯 `kubectl get pod` 更接近 Service 实际流量状态。

```bash
kubectl get endpointslice
kubectl get endpointslice -l kubernetes.io/service-name=SERVICE_NAME
kubectl get endpointslice -l kubernetes.io/service-name=SERVICE_NAME -o yaml
```

需要注意一个特殊情况：Service 可以配置 `spec.publishNotReadyAddresses: true`，这类 Service 会发布 NotReady 地址，常用于 StatefulSet、集群成员发现、某些数据库集群、需要在 Ready 前进行节点间通信的系统。所以不要把 `Readiness=False` 绝对理解成这个 IP 永远不会出现在所有 Service 相关地址中。普通业务 Service 一般不配置它。

## 所有 Pod 同时 NotReady

如果一个 Service 后面有多个 Pod，而它们的 Readiness 全部依赖同一个 Redis，那么 Redis 短暂故障可能让所有 Pod 都进入 NotReady。此时应用容器本身可能都还是 Running，但业务入口已经没有可正常接收流量的后端。因此 Readiness 的依赖设计必须考虑依赖故障范围、是否应该降级、是否真的需要整体摘流。

```mermaid
flowchart TD
  A["Redis 故障"] --> B["Pod A NotReady"]
  A --> C["Pod B NotReady"]
  A --> D["Pod C NotReady"]
  B --> E["Service 无正常 Ready Backend"]
  C --> E
  D --> E
```

## 常见故障速查

| 现象 | 优先排查方向 |
| --- | --- |
| Pod `0/1 Running` | Readiness Failure |
| `RESTARTS=0` 但不能通过 Service 正常接流 | 正常 Readiness 行为 |
| 直接 Pod IP 仍可访问 | 正常，不代表 Readiness 无效 |
| `404` | Path、`context-path`、应用路由 |
| `401 / 403` | 健康接口被认证保护 |
| `503` | 应用主动报告 NotReady |
| `connection refused` | 监听端口、Server 状态 |
| `timeout` | Endpoint 性能、`timeoutSeconds` |
| Service 少了某个 Pod | 查看 EndpointSlice ready |
| Ready / NotReady 高频切换 | 调整阈值，排查依赖抖动 |
| 所有 Pod 同时 NotReady | 公共依赖、资源饱和、探针设计 |
| Pod 长期 `1/2` | 检查多容器 Ready 状态 |

如果看到 404，通常说明 Pod 网络基本正常、端口能够访问、HTTP Server 可以响应，优先检查 Probe Path、`context-path`、健康 Endpoint 是否真正存在、是否错误使用了 Gateway 或 Ingress 外部路径。503 在 Readiness 中很有意义，通常表示应用主动表达“我还活着，但现在不适合继续接收业务请求”，排查时要看健康接口返回内容和应用日志，确认哪一项 Ready 条件失败。

## 排障顺序

遇到 `Pod 0/1 Running`，推荐先 `describe` 看 Readiness Failure，再看 Pod Conditions 和 Container Ready，然后手动测试 Readiness Endpoint，最后查看 EndpointSlice 确认 Service 后端状态。

```mermaid
flowchart TD
  A["Pod 0/1 Running"] --> B["kubectl describe pod"]
  B --> C["查看 Readiness Failure"]
  C --> D["查看 Pod Conditions"]
  D --> E["查看 Container Ready"]
  E --> F["手动测试 Readiness Endpoint"]
  F --> G["查看 EndpointSlice"]
  G --> H["确认 Service 后端状态"]
  H --> I["定位应用 / 依赖 / 配置问题"]
```

常用命令：

```bash
kubectl get pod -n production -o wide
kubectl get pod -n production -o custom-columns=NAME:.metadata.name,READY:.status.containerStatuses[*].ready,PHASE:.status.phase
kubectl describe pod POD_NAME -n production
kubectl get events -n production --sort-by=.lastTimestamp
kubectl get pod POD_NAME -n production -o jsonpath='{range .status.conditions[*]}{.type}{"="}{.status}{"\n"}{end}'
kubectl get pod POD_NAME -n production -o jsonpath='{range .status.containerStatuses[*]}{.name}{" ready="}{.ready}{"\n"}{end}'
kubectl get endpointslice -n production -l kubernetes.io/service-name=SERVICE_NAME -o yaml
kubectl get deployment DEPLOYMENT_NAME -n production -o yaml | grep -A20 readinessProbe
```

排查 timeout 时可以手动测试：

```bash
kubectl exec -it POD_NAME -- sh -c 'time wget -qO- http://127.0.0.1:8080/health/ready'
kubectl exec -it POD_NAME -- sh -c 'time curl -s http://127.0.0.1:8080/health/ready'
```

如果历史 30ms，现在 3s，需要继续排查 CPU、线程池、数据库连接池、GC、锁竞争、网络和依赖响应，而不是只把 `timeoutSeconds` 调大。

## 生产参数模板

普通 Web 应用可以从下面的参数开始评估。它表达的是约每 5 秒检查一次，单次最多等待 2 秒，连续两次失败才摘流，一次成功即可恢复。

```yaml
readinessProbe:
  httpGet:
    path: /health/ready
    port: 8080
  periodSeconds: 5
  timeoutSeconds: 2
  failureThreshold: 2
  successThreshold: 1
```

对于依赖容易短暂抖动的系统，可以考虑 `successThreshold: 2`，避免刚恢复一次就立即重新接流量。但参数不是越快越好，例如 `periodSeconds: 1`、`timeoutSeconds: 1`、`failureThreshold: 1`、`successThreshold: 1` 意味着一次短暂抖动就可能让 Pod NotReady，高峰期可能让剩余 Pod 压力更高，进一步触发更多摘流。

```mermaid
flowchart TD
  A["请求高峰"] --> B["Readiness Endpoint 偶发超时"]
  B --> C["Pod 被摘流"]
  C --> D["剩余 Pod 压力更高"]
  D --> E["更多 Pod Readiness 超时"]
  E --> F["更多 Pod 被摘流"]
```

## 可运行示例：观察 Readiness 摘流和恢复

下面创建两个 Nginx Pod 和一个 Service，Readiness Probe 检查 `/health/ready.html`。初始情况下 Init Container 会创建 `ready.html`，两个 Pod 都 Ready；随后手动删除其中一个 Pod 的 `ready.html`，它会变成 `0/1 Running`，`RESTARTS` 不增加，EndpointSlice 中对应 Endpoint 变为 `ready: false`；重新创建文件后，Pod 自动恢复 Ready，并重新加入 Service 后端。

完整 YAML：

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nginx-readiness
  namespace: default
spec:
  replicas: 2
  selector:
    matchLabels:
      app: nginx-readiness
  template:
    metadata:
      labels:
        app: nginx-readiness
    spec:
      volumes:
        - name: health-data
          emptyDir: {}
      initContainers:
        - name: init-health
          image: busybox:1.36
          command:
            - sh
            - -c
            - echo "ready" > /health/ready.html
          volumeMounts:
            - name: health-data
              mountPath: /health
      containers:
        - name: nginx
          image: nginx:1.27-alpine
          ports:
            - name: http
              containerPort: 80
          volumeMounts:
            - name: health-data
              mountPath: /usr/share/nginx/html/health
          readinessProbe:
            httpGet:
              path: /health/ready.html
              port: http
            periodSeconds: 5
            timeoutSeconds: 2
            failureThreshold: 2
            successThreshold: 1
          resources:
            requests:
              cpu: 25m
              memory: 32Mi
            limits:
              cpu: 100m
              memory: 64Mi
---
apiVersion: v1
kind: Service
metadata:
  name: nginx-readiness
  namespace: default
spec:
  selector:
    app: nginx-readiness
  ports:
    - name: http
      port: 80
      targetPort: http
```

示例文件也放在 `docs/src/ops/container-orchestration/kubernetes/examples/nginx-readiness-endpointslice.yaml`，可以直接运行：

```bash
kubectl apply -f docs/src/ops/container-orchestration/kubernetes/examples/nginx-readiness-endpointslice.yaml
kubectl get pod -l app=nginx-readiness
kubectl get svc nginx-readiness
kubectl get endpointslice -l kubernetes.io/service-name=nginx-readiness -o yaml
```

人为制造 Readiness Failure：

```bash
POD=$(kubectl get pod -l app=nginx-readiness -o jsonpath='{.items[0].metadata.name}')
kubectl exec "$POD" -- rm -f /usr/share/nginx/html/health/ready.html
kubectl exec "$POD" -- wget -S -O- http://127.0.0.1/health/ready.html
kubectl get pod -l app=nginx-readiness -w
```

查看失败原因和 EndpointSlice：

```bash
kubectl describe pod "$POD"
kubectl get endpointslice -l kubernetes.io/service-name=nginx-readiness -o yaml
```

恢复 Ready：

```bash
kubectl exec "$POD" -- sh -c 'echo "ready" > /usr/share/nginx/html/health/ready.html'
kubectl exec "$POD" -- cat /usr/share/nginx/html/health/ready.html
kubectl get pod -l app=nginx-readiness -w
kubectl get endpointslice -l kubernetes.io/service-name=nginx-readiness -o yaml
```

清理示例：

```bash
kubectl delete -f docs/src/ops/container-orchestration/kubernetes/examples/nginx-readiness-endpointslice.yaml
```

## 总结

Readiness Failure 不等于容器重启，也不等于 Pod IP 无法访问。它真正表示的是：**Pod 当前不应该作为普通 Service 流量的可用后端**。生产排查 Readiness 时，最关键的观察点是 Pod Ready Condition、EndpointSlice ready Condition 和 Service 实际后端流量，而不是只看 `STATUS=Running`。

参考资料：[Liveness, Readiness, and Startup Probes](https://kubernetes.io/docs/concepts/workloads/pods/probes/)、[Configure Liveness, Readiness and Startup Probes](https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/)、[EndpointSlices](https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/)
