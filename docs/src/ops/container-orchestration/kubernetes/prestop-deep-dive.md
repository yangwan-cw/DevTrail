---
title: K8s-深入 PreStop
---

# K8s-深入 PreStop

这一篇只聚焦 `lifecycle.preStop` 的实际使用，不再重复 Pod 生命周期和探针基础知识。重点理解 PreStop 到底什么时候执行，为什么 `sleep 50` 最后可能只执行约 30 秒，`terminationGracePeriodSeconds` 和 PreStop 是什么关系，如何用命令验证 Pod 删除耗时，以及 PreStop 应该用于服务下线、连接排空和必要清理，而不是承担所有关闭逻辑。

## PreStop 的定位

PreStop 是 Container Lifecycle Hook，配置位置在 `spec.containers[].lifecycle.preStop` 下。它是容器级配置，不是整个 Pod 只有一个统一的 PreStop。一个 Pod 如果有 `app`、`sidecar`、`agent` 三个容器，每个容器都可以配置自己的 Lifecycle Hook。

```yaml
spec:
  containers:
    - name: app
      lifecycle:
        preStop:
          exec:
            command:
              - sh
              - -c
              - echo "preStop"
```

当 Kubernetes 准备终止容器时，如果配置了 PreStop，kubelet 会先执行 PreStop Handler；PreStop 完成后，kubelet 才继续向容器进程发送正常停止信号。但更关键的是：**终止宽限期的倒计时在执行 PreStop 之前就已经开始，所以 PreStop 没有独立于宽限期之外的额外时间**。

```mermaid
sequenceDiagram
  participant U as User / Controller
  participant K as kubelet
  participant H as PreStop Hook
  participant A as Application
  U->>K: Pod 进入终止流程
  Note over K: Grace Period 开始计时
  K->>H: 执行 PreStop
  H-->>K: PreStop 完成
  K->>A: 发送停止信号
  A->>A: 应用优雅退出
  A-->>K: Process Exit
```

## 最简单的 PreStop

下面这个 Pod 配置了 `terminationGracePeriodSeconds: 30`，并在 PreStop 中执行 `sleep 10`。删除 Pod 时它不会瞬间消失，而是会进入 `Terminating` 并停留一段时间。

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: nginx-prestop
spec:
  terminationGracePeriodSeconds: 30
  containers:
    - name: nginx
      image: nginx:1.27-alpine
      lifecycle:
        preStop:
          exec:
            command:
              - sh
              - -c
              - sleep 10
```

可以用 `time` 直接验证删除耗时：

```bash
kubectl apply -f nginx-prestop.yaml
kubectl get pod nginx-prestop
time kubectl delete pod nginx-prestop
```

如果应用关闭本身很快，删除时间大约是 10 秒加少量控制开销。`real` 表示整条 `kubectl delete` 调用实际等待的墙钟时间，所以 `time kubectl delete` 是验证 PreStop 最直观的手段之一。

## 为什么 sleep 50 只执行约 30 秒

如果没有显式配置 `terminationGracePeriodSeconds`，Pod 级终止宽限期默认通常是 30 秒。此时 PreStop 写 `sleep 50`，删除 Pod 时经常只能看到大约 31 秒，而不是 50 秒，也不是 80 秒。

错误理解是：`terminationGracePeriodSeconds = 30`，`PreStop sleep = 50`，所以总共应该是 80 秒。正确理解是：**terminationGracePeriodSeconds 是 PreStop 与应用自身优雅退出共享的总时间预算**。Pod 开始终止时，终止宽限期已经开始计时；如果 PreStop 超过可用窗口，kubelet 不会无限等待，最终仍然要推进终止流程。

```mermaid
gantt
  title PreStop 超过 Grace Period
  dateFormat X
  axisFormat %s
  section Grace Period
  terminationGracePeriodSeconds :0, 30
  section PreStop
  sleep 50 :0, 30
```

如果把 `terminationGracePeriodSeconds` 改成 40 秒，再执行 `sleep 50`，删除耗时可能变成约 41 秒，说明终止允许时间确实从约 30 秒增加到约 40 秒，但 `sleep 50` 仍然无法完整执行。

## 时间预算模型

生产上可以使用这个模型：`terminationGracePeriodSeconds >= PreStop P99 + Application Shutdown P99 + Safety Margin`。比如 PreStop P99 是 8 秒，应用 Shutdown 是 15 秒，安全余量是 7 秒，那么 30 秒可以覆盖；如果 PreStop P99 是 20 秒，Shutdown P99 是 25 秒，默认 30 秒显然不够。

```mermaid
gantt
  title 正常 Pod 优雅终止
  dateFormat X
  axisFormat %s
  section Grace Period
  总宽限期 45 秒 :0, 45
  section Hook
  PreStop :0, 5
  section Application
  TERM 后退出 :5, 15
  section Remaining
  安全余量 :15, 45
```

推荐先估算流量传播等待、注销注册中心、处理剩余请求、关闭线程池和资源、安全余量，再决定宽限期。比如传播等待 5 秒、注销注册中心最多 3 秒、处理剩余请求最多 12 秒、关闭线程池和资源最多 5 秒、安全余量 10 秒，总预算是 35 秒，那么可以配置 `terminationGracePeriodSeconds: 40`，而不是机械使用默认 30 秒。

## PreStop 支持的 Handler

Lifecycle Handler 主要支持 Exec、HTTP 和 Sleep。Exec 会在容器内部执行命令，所以必须确认镜像里存在 `/bin/sh`、`curl`、`bash`、`sleep` 或你的脚本。对于 distroless、scratch、极简镜像，这些命令可能根本不存在。

```yaml
preStop:
  exec:
    command:
      - sh
      - -c
      - /opt/scripts/prestop.sh
```

HTTP PreStop 适合应用本身提供内部接口的场景，例如 `/internal/prestop`。应用接口可以进入 draining、停止消费消息、主动注销注册中心、禁止新任务进入、保存必要状态。它不依赖 shell 和 curl，由应用自己记录日志，业务语义也更明确。

```yaml
preStop:
  httpGet:
    path: /internal/prestop
    port: 8080
```

如果集群版本支持 Sleep Handler，可以直接使用 `sleep`，它不依赖容器中存在 `sleep` 和 `/bin/sh`，也不需要额外创建 shell 进程，适合单纯等待 EndpointSlice 或负载均衡摘流传播的场景。

```yaml
preStop:
  sleep:
    seconds: 10
```

## 为什么经常使用 sleep

PreStop 中的 `sleep 5` 典型目的不是应用必须睡 5 秒，而是给 EndpointSlice、LoadBalancer、Ingress、调用方连接缓存等状态传播留出时间。Pod 开始退出后，Service 后端状态会变化，但客户端、长连接、负载均衡器不一定在同一毫秒感知到，所以短暂等待可以减少新请求继续打到即将退出实例的概率。

```mermaid
sequenceDiagram
  participant K as Kubernetes
  participant E as EndpointSlice / LB
  participant P as Pod
  K->>P: 开始 Termination
  K->>E: 更新 Endpoint 状态
  P->>P: PreStop Sleep 5s
  Note over E: 摘流状态传播
  Note over P: 仍可以处理已有请求
  P-->>K: PreStop Complete
  K->>P: TERM
```

但 Sleep 不是万能的流量排空方案。它无法知道是否还有正在执行的请求、WebSocket、RPC 长连接、MQ 消费任务或文件写入。真正可靠的 Graceful Shutdown 需要应用配合 SIGTERM，主动停止接收新请求，等待已有请求或任务完成，再释放资源并退出。

```mermaid
flowchart LR
  A["Pod Terminating"] --> B["PreStop"]
  B --> C["Draining / 等待传播"]
  C --> D["TERM"]
  D --> E["Application Graceful Shutdown"]
  E --> F["已有请求处理完成"]
  F --> G["Process Exit"]
```

## 生产场景

微服务环境中，Nacos、Eureka、Consul、自研 Registry 都存在服务实例下线问题。如果只依赖心跳超时，注册中心可能需要若干秒甚至几十秒才能确认实例消失。PreStop 可以主动调用 `/internal/deregister`，让应用先从注册中心下线，再由 Kubernetes 发送 TERM。

```mermaid
sequenceDiagram
  participant K as kubelet
  participant A as Application
  participant R as Registry
  K->>A: PreStop /internal/deregister
  A->>R: Deregister Instance
  R-->>A: Success
  A-->>K: HTTP 200
  K->>A: TERM
```

对于 RabbitMQ Consumer、Kafka Consumer、任务 Worker，可以在 PreStop 中停止拉取新任务，等待正在执行的任务完成，提交必要 Offset 或 Ack，然后再让应用进入 TERM 流程。不要简单依赖 `kubectl delete` 后进程直接退出，否则正在执行的任务可能被突然中断。

PreStop 理论上也能做数据保存，但不要把核心数据可靠性建立在 PreStop 一定成功之上。Node 故障、硬件断电、Kernel Panic、容器 Crash、OOM、强制删除等场景下，PreStop 不能保证执行。关键数据应该由事务、WAL、数据库、消息确认、Checkpoint、幂等机制保证。

## 编写 PreStop 的原则

PreStop 不等于编程语言里的 `finally`，它不是任何情况下都一定执行。它主要在 Kubernetes 主动终止容器时触发；如果容器已经 Crash、自然退出或 Completed，就没有正在运行的容器让 kubelet 再调用 PreStop。

PreStop 应该有明确超时，不能无限等待。调用远程系统时要设置连接超时和总超时，例如：

```yaml
preStop:
  exec:
    command:
      - sh
      - -c
      - |
        curl \
          --connect-timeout 2 \
          --max-time 5 \
          -X POST \
          http://registry/deregister \
          || true
```

`|| true` 经常用于主动注销失败不应阻塞 Pod 最终退出的场景，因为注册中心通常还有心跳、TTL、健康检查作为兜底。是否使用 `|| true` 要看业务语义，但任何外部操作都应该有确定的时间上界。

PreStop 脚本还应该尽量幂等。Lifecycle Hook 需要考虑重复调用、部分执行、重试和网络异常。比如不要设计成“每调用一次删除一条数据”，更合理的是“把实例状态设置为 OFFLINE”，调用一次是 OFFLINE，调用两次仍然是 OFFLINE。

## 删除过程怎么观察

观察 PreStop 最常用的方式是三个终端配合：一个终端看 Pod 状态，一个终端执行删除并用 `time` 统计耗时，一个终端看 Events。如果 Pod 通过 Service 暴露，还可以观察 EndpointSlice 状态变化。

```bash
kubectl get pod nginx-prestop -w
time kubectl delete pod nginx-prestop
kubectl get events --sort-by=.lastTimestamp
kubectl get endpointslice -l kubernetes.io/service-name=SERVICE_NAME -w
```

查看 Pod 的宽限期：

```bash
kubectl get pod POD_NAME -o jsonpath='{.spec.terminationGracePeriodSeconds}'
kubectl get deployment DEPLOYMENT_NAME -o yaml | grep -A3 terminationGracePeriodSeconds
```

Pod 开始删除以后，可以查看删除时间戳和删除宽限期：

```bash
kubectl get pod POD_NAME -o jsonpath='{.metadata.deletionTimestamp}'
kubectl get pod POD_NAME -o yaml
```

临时删除时可以用 `--grace-period=60` 覆盖宽限期，但正常生产配置应该写在 Workload 的 `spec.template.spec.terminationGracePeriodSeconds`，而不是长期依赖操作人员每次手动传参数。

强制删除 `kubectl delete pod POD_NAME --grace-period=0 --force` 很激进，不要拿它验证 PreStop 是否正常，因为它的目的就是绕过正常等待逻辑。生产中尤其慎用于数据库、任务 Worker、文件写入程序、有状态应用和长事务。

## Pod Terminating 不是一定卡住

执行 `kubectl delete pod POD_NAME` 后，Pod 进入 `Terminating` 不一定代表卡住了，可能只是 PreStop 正在执行，或者应用正在 Graceful Shutdown。不要看到 Terminating 20 秒就立即 `--force --grace-period=0`。

```mermaid
flowchart TD
  A["Pod 长时间 Terminating"] --> B["检查 Grace Period"]
  B --> C["检查 PreStop"]
  C --> D["检查应用 SIGTERM 处理"]
  D --> E["检查 Volume / Finalizer"]
  E --> F["检查 kubelet / runtime"]
```

`time kubectl delete` 看到的时间比配置多一两秒也很正常。比如 `terminationGracePeriodSeconds: 40`，实际看到 41 秒或 42 秒，因为 `time` 统计的是整条 CLI 调用的墙钟时间，还包括 API 请求、状态传播、客户端等待、kubelet/runtime 调度和资源对象删除确认。

## 常见错误

| 错误 | 问题 |
| --- | --- |
| 把 PreStop 时间当成额外时间 | 实际 PreStop 和应用 Shutdown 共享 Grace 总预算 |
| PreStop 做所有 Shutdown | 应用仍应正确处理 SIGTERM |
| PreStop 做核心持久化唯一保障 | 无法覆盖 Crash、断电、OOM、强制删除等场景 |
| Sleep 时间接近 Grace Period | 几乎不给应用收到 TERM 后正常退出的时间 |
| 远程调用没有 timeout | 网络异常时可能耗光整个宽限期 |
| 强制删除当日常操作 | 会绕过正常优雅终止流程 |

一个典型错误是 `terminationGracePeriodSeconds: 30`，同时 `preStop.sleep.seconds: 30`。这几乎没有给应用收到 TERM 后正常退出留下时间。更合理的是 PreStop 等待 5 秒，剩余约 25 秒留给应用执行真正 Shutdown。

## 生产检查表

| 检查项 | 要求 |
| --- | --- |
| PreStop 最大耗时 | 已知 |
| 应用 Shutdown 最大耗时 | 已知 |
| Grace Period | 能覆盖 PreStop、Shutdown 和安全余量 |
| 外部请求 | 有 Timeout |
| 操作 | 尽量幂等 |
| Shell 命令 | 镜像中确实存在 |
| 日志 | 可以定位执行结果 |
| 数据安全 | 不依赖 PreStop 唯一保证 |
| 强制删除 | 不作为日常操作 |
| 应用 | 正确处理 TERM |

## 生产级示例

下面是一个 Java Web 服务的生产化思路。PreStop 调用本地内部接口，让应用进入 draining，主动下线注册中心，然后短暂等待传播；真正关闭 Listener、等待请求结束、停止 Consumer、关闭线程池、Flush Buffer、关闭数据库连接池，由应用收到 TERM 后自己完成。

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: order-service
spec:
  replicas: 3
  selector:
    matchLabels:
      app: order-service
  template:
    metadata:
      labels:
        app: order-service
    spec:
      terminationGracePeriodSeconds: 45
      containers:
        - name: order-service
          image: example/order-service:1.0
          ports:
            - containerPort: 8080
          lifecycle:
            preStop:
              exec:
                command:
                  - sh
                  - -c
                  - |
                    curl \
                      --connect-timeout 2 \
                      --max-time 5 \
                      -fsS \
                      -X POST \
                      http://127.0.0.1:8080/internal/drain \
                      || true
                    sleep 5
```

如果应用自己的 SIGTERM Handler 已经能完成所有业务级优雅关闭，PreStop 也可以只负责等待摘流传播。集群支持 Sleep Handler 时可以写得更清楚：

```yaml
lifecycle:
  preStop:
    sleep:
      seconds: 5
```

## 可运行示例：验证 PreStop 删除耗时

下面这个例子创建一个 Nginx Pod，配置 `terminationGracePeriodSeconds: 30`，PreStop 执行 `sleep 10`。它用于验证删除 Pod 时会进入 Terminating，并且 `time kubectl delete` 能观察到大约 10 秒加少量控制开销。

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: nginx-prestop
  namespace: default
spec:
  terminationGracePeriodSeconds: 30
  containers:
    - name: nginx
      image: nginx:1.27-alpine
      ports:
        - name: http
          containerPort: 80
      lifecycle:
        postStart:
          exec:
            command:
              - sh
              - -c
              - |
                echo "postStart $(date)" > /tmp/poststart.log
        preStop:
          exec:
            command:
              - sh
              - -c
              - |
                echo "preStop $(date)" > /tmp/prestop.log
                sleep 10
      resources:
        requests:
          cpu: 25m
          memory: 32Mi
        limits:
          cpu: 100m
          memory: 64Mi
```

示例文件也放在 `docs/src/ops/container-orchestration/kubernetes/examples/nginx-prestop.yaml`，可以直接运行：

```bash
kubectl apply -f docs/src/ops/container-orchestration/kubernetes/examples/nginx-prestop.yaml
kubectl get pod nginx-prestop
kubectl exec nginx-prestop -- cat /tmp/poststart.log
```

观察删除耗时：

```bash
kubectl get pod nginx-prestop -w
time kubectl delete pod nginx-prestop
```

如果想验证 PreStop 超过 Grace Period，可以把示例里的 `sleep 10` 改成 `sleep 50`，并保持 `terminationGracePeriodSeconds: 30`，再用 `time kubectl delete pod nginx-prestop` 观察删除耗时接近 30 秒，而不是 50 秒。

## 总结

PreStop 不等于额外赠送一段关闭时间，而是 PreStop 和应用退出共享 `terminationGracePeriodSeconds` 这一份总预算。生产环境不要只问 PreStop 里应该写什么，而应该问：实例从准备下线到进程真正退出最坏需要多久，Kubernetes 给它的时间是否足够。一个合理的 PreStop 设计应该快速、有超时、幂等、可观测，只做终止前必要动作；真正的应用资源关闭，仍然应该由 SIGTERM 或 StopSignal 驱动应用自身的 Graceful Shutdown 完成。

参考资料：[Container Lifecycle Hooks](https://kubernetes.io/docs/concepts/containers/container-lifecycle-hooks/)、[Pod Lifecycle](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/)、[Attach Handlers to Container Lifecycle Events](https://kubernetes.io/docs/tasks/configure-pod-container/attach-handler-lifecycle-event/)、[Pods And Endpoints Termination Flow](https://kubernetes.io/docs/tutorials/services/pods-and-endpoint-termination-flow/)、[kubectl delete](https://kubernetes.io/docs/reference/kubectl/generated/kubectl_delete/)
