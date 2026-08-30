---
title: K8s-Pod 生命周期
---

# K8s-Pod 生命周期

这一篇聚焦 Pod 生命周期本身，重点理解 Pod 从创建到运行到底经历了什么，Init Container 为什么比 PostStart 更适合做初始化，PostStart 为什么不能理解成“主进程启动前执行”，PreStop 到底什么时候执行，`terminationGracePeriodSeconds` 如何控制优雅终止，以及 Pod 删除时 Service、EndpointSlice、PreStop、SIGTERM、SIGKILL 之间是什么关系。

## 生命周期整体理解

Pod 生命周期不是简单的创建、运行、删除。更准确地说，它是 kubelet、容器运行时、网络插件、存储插件以及容器本身共同完成的一整套状态变化过程。一个典型 Pod 从创建到结束，大致经历调度、kubelet 接管、准备 Volume、创建 Pod Sandbox、配置网络、拉取镜像、执行 Init Container、启动业务容器、执行生命周期 Hook、持续运行、终止、清理资源等步骤。

```mermaid
flowchart TD
  A["提交 Pod / Deployment"] --> B["Scheduler 选择 Node"]
  B --> C["kubelet 接管 Pod"]
  C --> D["准备 Volume / Sandbox / Pod 网络"]
  D --> E["拉取镜像"]
  E --> F["执行 Init Containers"]
  F --> G["创建并启动业务容器"]
  G --> H["执行容器生命周期 Hook"]
  H --> I["业务容器持续运行"]
  I --> J["收到删除或终止事件"]
  J --> K["进入 Terminating"]
  K --> L["执行 PreStop"]
  L --> M["发送 SIGTERM"]
  M --> N{"进程在宽限期内退出?"}
  N -->|是| O["容器退出"]
  N -->|否| P["SIGKILL 强制结束"]
  P --> O
  O --> Q["清理 Pod Sandbox / 网络 / 资源"]
  Q --> R["Pod 生命周期结束"]
```

这张图是为了帮助理解整体流程，不代表每一个控制面动作都严格串行发生。尤其在 Pod 删除阶段，EndpointSlice 状态更新、kubelet 本地终止流程、ReplicaSet 创建替代 Pod 可能是并行推进的。

## 启动前准备阶段

Pod 真正启动业务容器之前，需要先具备运行条件。典型过程是 Pod 被调度到 Node，kubelet 接收 Pod，准备 Volume，创建 Pod Sandbox，配置 CNI 网络，分配 Pod IP，拉取容器镜像，然后才开始执行 Init Container。

```mermaid
flowchart LR
  A["Pod Scheduled"] --> B["kubelet"]
  B --> C["Volume"]
  C --> D["Pod Sandbox"]
  D --> E["CNI 网络"]
  E --> F["Pod IP"]
  F --> G["Image Pull"]
  G --> H["Init Container"]
```

## Pause Container

在很多基于 containerd、CRI-O 的 Linux Kubernetes 环境中，可以看到一个基础容器 `pause`。它更准确的角色是 Pod Sandbox 的基础设施容器，不是业务容器，也不是用来执行业务逻辑的容器。它通常用于帮助维持 Pod Network Namespace、Pod IP 和部分 Namespace 基础环境。

Pod 中多个容器能够共享同一个网络 Namespace、同一个 Pod IP 和 `localhost`，正是因为它们运行在同一个 Pod Sandbox 体系内。所以同一个 Pod 内的 Container A 可以通过 `localhost` 访问 Container B，只要对应端口没有冲突。

```mermaid
flowchart TD
  A["Pod Sandbox"] --> B["Network Namespace"]
  A --> C["Pod IP"]
  A --> D["pause / runtime sandbox"]
  B --> E["Container A"]
  B --> F["Container B"]
  C --> E
  C --> F
```

## Init Container

Init Container 是 Pod 真正的初始化阶段。它在业务容器启动之前运行，并且普通 Init Container 会按顺序执行：前一个 Init Container 必须成功退出，后一个才会启动；所有 Init Container 都成功结束后，主业务容器才开始启动。

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: lifecycle-demo
spec:
  initContainers:
    - name: init-config
      image: busybox:1.36
      command:
        - sh
        - -c
        - echo "init config" && sleep 2
    - name: init-data
      image: busybox:1.36
      command:
        - sh
        - -c
        - echo "init data" && sleep 2
  containers:
    - name: nginx
      image: nginx:1.27-alpine
```

```mermaid
sequenceDiagram
  participant K as kubelet
  participant I1 as init-config
  participant I2 as init-data
  participant A as nginx
  K->>I1: Start
  I1-->>K: Exit 0
  K->>I2: Start
  I2-->>K: Exit 0
  K->>A: Start Application Container
```

如果 Init Container 失败，业务容器不会正常进入启动流程。`kubectl get pod` 可能看到 `Init:CrashLoopBackOff` 或 `Init:Error`，排查时看 `kubectl describe pod POD_NAME` 和 `kubectl logs POD_NAME -c INIT_CONTAINER_NAME`。

## Init Container 适合做什么

Init Container 适合处理那些“必须完成后主容器才能启动”的初始化任务，例如等待数据库可用、等待 DNS 解析、下载初始化文件、生成配置文件、准备目录、修改文件权限、执行数据库初始化、从对象存储下载模型、等待依赖服务等。

例如等待数据库端口可连接：

```yaml
initContainers:
  - name: wait-db
    image: busybox:1.36
    command:
      - sh
      - -c
      - |
        until nc -z mysql 3306; do
          echo "waiting mysql..."
          sleep 2
        done
```

如果一件事必须满足“初始化完成后业务程序才能开始”，通常优先使用 Init Container，因为它具有明确的顺序保证。

```mermaid
flowchart LR
  A["Init Container"] --> B["初始化完成"]
  B --> C["Main Container Start"]
```

## 生命周期 Hook 是容器级能力

`PostStart` 和 `PreStop` 配置在 `containers[].lifecycle` 下，所以严格来说它们是 Container Lifecycle Hook，而不是 Pod 级回调。一个 Pod 中如果有多个容器，每个容器都可以拥有自己的生命周期 Hook。

```yaml
containers:
  - name: nginx
    image: nginx:1.27-alpine
    lifecycle:
      postStart:
        exec:
          command:
            - sh
            - -c
            - echo postStart
      preStop:
        exec:
          command:
            - sh
            - -c
            - echo preStop
```

## PostStart

PostStart 的名字容易让人误解成“先执行 PostStart，再启动 ENTRYPOINT”，但这个理解不准确。实际是容器被创建后，PostStart Hook 会被触发，但 Kubernetes 不保证它一定早于容器 ENTRYPOINT 执行。也就是说，ENTRYPOINT 和 PostStart 存在并发执行的可能。

```mermaid
flowchart TD
  A["Container Created"] --> B["ENTRYPOINT / CMD"]
  A --> C["PostStart Hook"]
  B --> D["Application Running"]
  C --> E["PostStart Complete"]
```

因此 PostStart 不能代替 Init Container。假设业务程序启动后立刻读取 `/config/app.conf`，而 PostStart 才去复制配置文件，就可能出现 Java ENTRYPOINT 已经开始读文件，但 PostStart 还没复制完成的竞争条件。这类初始化更应该放到 Init Container。

PostStart 适合容器启动后的辅助动作，例如写入启动标记、记录启动时间、发送轻量事件、初始化辅助文件、执行非关键操作。虽然 PostStart 和 ENTRYPOINT 没有严格顺序，但 Kubernetes 对容器的后续管理会等待 PostStart Hook 完成，所以 PostStart 必须尽量轻量。一个 `sleep 3600` 的 PostStart 会让容器长期无法正常完成启动管理过程。

如果 PostStart Hook 执行失败，容器会被 Kubernetes 终止，然后根据 `restartPolicy` 决定后续行为。`kubectl describe pod POD_NAME` 可能看到 `FailedPostStartHook`。

## PreStop

PreStop 是生产环境真正值得重点掌握的 Hook。它发生在 Kubernetes 准备终止容器时，典型触发场景包括 `kubectl delete pod`、Deployment 滚动更新、Deployment 缩容、Pod 被驱逐、节点资源压力导致终止、部分探针失败触发容器终止、Pod 被抢占等。它的目的就是在容器真正收到停止信号之前，给应用一个执行清理动作的机会。

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: prestop-demo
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

删除这个 Pod 时，它不会立即消失，而是会进入 `Terminating` 并停留一段时间。可以用一个终端执行 `kubectl get pod -w`，另一个终端执行 `kubectl delete pod prestop-demo` 来观察。

## PreStop 和 terminationGracePeriodSeconds

`terminationGracePeriodSeconds` 是整个生命周期中非常重要的概念。假设 `terminationGracePeriodSeconds: 30`，同时 PreStop 执行 `sleep 10`，不要理解成 PreStop 10 秒加 terminationGracePeriodSeconds 30 秒，总共 40 秒。正确理解是：**Pod 的终止宽限期计时开始后，PreStop 才开始执行，PreStop 消耗的时间也占用 terminationGracePeriodSeconds**。

如果 `terminationGracePeriodSeconds` 是 30 秒，PreStop 用 10 秒，应用收到 SIGTERM 后再用 5 秒正常退出，整个过程大约 15 秒，可以在 30 秒窗口内完成。

```mermaid
gantt
  title Pod Graceful Termination
  dateFormat X
  axisFormat %s
  section Grace Period
  terminationGracePeriodSeconds :0, 30
  section PreStop
  PreStop :0, 10
  section Application
  SIGTERM 后优雅退出 :10, 15
```

一个危险组合是 `terminationGracePeriodSeconds: 30`，PreStop 执行 25 秒，应用自身 SIGTERM 退出需要 10 秒，理论上需要 35 秒，但实际只给 30 秒，最后很可能被 SIGKILL。参数设计应该满足：`terminationGracePeriodSeconds > PreStop 最大执行时间 + 应用 SIGTERM 最大退出时间 + 安全余量`。

```mermaid
flowchart TD
  A["Grace Period 开始 30s"] --> B["PreStop 执行 25s"]
  B --> C["发送 SIGTERM"]
  C --> D["应用需要 10s"]
  D --> E["剩余只有约 5s"]
  E --> F["Grace Period 到期"]
  F --> G["SIGKILL"]
```

正常情况下，PreStop 先执行完成，随后容器运行时才会向容器进程发送停止信号。Linux 应用收到 SIGTERM 后，应该主动停止接收新请求、等待已有请求完成、关闭连接池、刷新 Buffer、释放资源并退出。

```mermaid
sequenceDiagram
  participant K as kubelet
  participant H as PreStop Hook
  participant A as PID 1 Application
  K->>H: Execute PreStop
  H-->>K: Complete
  K->>A: SIGTERM
  A->>A: Graceful Shutdown
  A-->>K: Process Exit
```

## PreStop 不是优雅退出的替代品

配置了 PreStop 不等于应用已经支持优雅退出。PreStop 只是终止前的 Hook，真正负责关闭应用的通常仍然是 PID 1 对 SIGTERM 的处理。例如 Spring Boot Graceful Shutdown、Nginx graceful quit、Go 的 `http.Server.Shutdown()`、Node.js 的 `process.on('SIGTERM')`。

更合理的职责是：PreStop 用于提前摘流、注销注册中心、进入 draining 状态，SIGTERM 之后由应用自身完成真正的优雅关闭。

```mermaid
flowchart LR
  A["PreStop"] --> B["提前摘流 / 注销 / 准备停止"]
  B --> C["SIGTERM"]
  C --> D["应用自身优雅关闭"]
```

PreStop 常见生产用途包括主动从 Nacos、Consul、Eureka、自研注册中心下线，执行连接排空，停止接收新连接，等待现有 WebSocket、长连接、RPC、HTTP KeepAlive 请求处理完成。这里的 `sleep 5` 不是为了神奇地实现优雅退出，而是人为留出时间，让负载均衡、Service、注册中心、Ingress、调用方逐渐停止向这个实例发送新流量。

```yaml
lifecycle:
  preStop:
    exec:
      command:
        - sh
        - -c
        - |
          curl -fsS -X POST http://127.0.0.1:8080/internal/drain || true
          sleep 5
```

## Pod 删除时 Service 会发生什么

当 Pod 开始终止时，kubelet 本地优雅关闭和控制面处理 Service Endpoint 是并行推进的。现代 Kubernetes 使用 EndpointSlice 表示 Service 后端，终止中的 Pod 对应 Endpoint 通常会表现为 `ready: false`、`terminating: true`，普通负载均衡逻辑不会继续把新流量发送给它。

```mermaid
flowchart TD
  A["kubectl delete pod"] --> B["Pod Terminating"]
  B --> C["kubelet 启动本地终止流程"]
  B --> D["控制面更新 EndpointSlice"]
  C --> E["PreStop"]
  E --> F["SIGTERM"]
  D --> G["ready=false"]
  G --> H["普通 Service 流量停止选择该 Endpoint"]
```

不要认为网络一定先删除。如果 Pod 网络先被真正销毁，PreStop 调用注册中心、访问数据库、发送 HTTP 请求都会失效。正常优雅终止期间，Pod 网络仍然存在，容器仍然运行，PreStop 可以执行，只是 Service 层会逐步把终止中的 Endpoint 标记为 `ready=false`。真正的 Pod Sandbox 和网络清理是在更后面的容器终止过程中完成。

也不要假设 Service 已经 100% 完成摘流后才开始 PreStop。EndpointSlice 更新和 kubelet 本地停止过程可能并行发生，所以一些生产系统会在 PreStop 中主动把应用标记为 draining，等待几秒，再完成 PreStop，目的是给网络传播和连接排空留出时间。

## PreStop 的限制

Lifecycle Hook 的投递语义不是严格意义上的 Exactly Once，在极少数情况下 Hook 可能发生重复调用。因此注销服务、写状态、关闭任务、释放锁等操作最好具有幂等性。例如不要设计成调用一次扣一条数据，而应该设计成把实例状态设置为 OFFLINE，重复调用仍然得到 OFFLINE。

PreStop 并不是任何退出都会执行。如果容器已经 Crash、进程直接退出、OOM 后被杀、程序自然执行完成，PreStop 并不保证能够被调用。特别是容器已经处于 terminated 或 completed 状态时，PreStop 不会再执行。因此不能把事务一致性、核心业务数据、关键消息确认等可靠性完全依赖在 PreStop 上。PreStop 更适合 best-effort 的优雅下线动作。

## 强制删除 Pod

`kubectl delete pod POD_NAME --grace-period=0 --force` 是非常激进的操作，意味着 API Server 不再等待标准的优雅终止流程。生产环境要慎用，尤其是数据库、有状态服务、正在写文件的程序、正在处理任务的 Worker。强制删除可能造成请求中断、事务中断、文件损坏、状态丢失、锁没有正确释放。

```mermaid
flowchart LR
  A["正常删除"] --> B["Terminating"]
  B --> C["PreStop"]
  C --> D["SIGTERM"]
  D --> E["Graceful Shutdown"]
  E --> F["结束"]
  G["Force Delete"] --> H["跳过标准等待"]
  H --> I["快速终止"]
```

正常生产操作优先使用 `kubectl delete pod POD_NAME`，不要把 `--force --grace-period=0` 当作日常删除方式。

## Phase、RestartPolicy 与 Pod 替换

Pod 的 `status.phase` 常见值包括 `Pending`、`Running`、`Succeeded`、`Failed`、`Unknown`。需要注意，`Running` 不等于所有容器都健康，一个 Pod 即使 `status.phase = Running`，也可能存在容器正在重启、Ready=False、某个 Sidecar 异常等问题。

```bash
kubectl get pod POD_NAME -o jsonpath='{.status.phase}'
```

Pod 的 `restartPolicy` 主要有 `Always`、`OnFailure`、`Never`。要特别区分 Container Restart 和 Pod Recreate：容器重启时 Pod UID 不变，只是在同一个 Pod 内重新创建容器实例；如果 Deployment 滚动更新、节点故障或 Pod 被删除后创建新 Pod，Pod Name 可能变化，Pod UID 一定变化，Pod IP 通常也会变化。

```mermaid
flowchart TD
  A["Pod UID abc123"] --> B["Container Instance 1"]
  B --> C["Container Exit"]
  C --> D["Container Instance 2"]
  D --> A
```

```mermaid
flowchart LR
  A["Old Pod UID A"] --> B["Terminate"]
  C["Deployment"] --> D["New Pod UID B"]
```

Kubernetes 不会把同一个 Pod 从 Node A 搬到 Node B，它会结束旧 Pod，再创建新的 Pod。

## 生命周期排障重点

从运维视角，不需要把所有内部实现都背下来，真正值得重点监控的是调度、Sandbox、Init、业务容器启动、运行、终止请求、PreStop、SIGTERM、进程退出和 Pod 删除这些节点。

```mermaid
flowchart LR
  A["Scheduled"] --> B["Sandbox Ready"]
  B --> C["Init Completed"]
  C --> D["Container Start"]
  D --> E["Application Running"]
  E --> F["Termination Requested"]
  F --> G["PreStop"]
  G --> H["SIGTERM"]
  H --> I["Process Exit"]
  I --> J["Pod Deleted"]
```

| 现象 | 优先排查方向 |
| --- | --- |
| Pod 长时间 Pending | Scheduler、资源、PVC |
| ContainerCreating 很久 | CNI、Volume、镜像 |
| Init:Error | Init Container |
| Init:CrashLoopBackOff | 初始化脚本 |
| 主容器一直重启 | 应用、Hook、restartPolicy |
| FailedPostStartHook | PostStart |
| Pod 长时间 Terminating | PreStop、优雅退出、Volume、Finalizer |
| 删除后请求仍偶发进入旧实例 | Endpoint 传播、LB、长连接 |
| PreStop 经常执行不完 | grace period 太短 |
| SIGKILL 较多 | 应用没有在宽限期内退出 |
| 强制删除后数据异常 | 缺少优雅终止 |

常用排障命令：

```bash
kubectl get pod -o wide
kubectl get pod -w
kubectl describe pod POD_NAME
kubectl get pod POD_NAME -o jsonpath='{.status.phase}'
kubectl get pod POD_NAME -o jsonpath='{range .status.containerStatuses[*]}{.name}{" state="}{.state}{" restart="}{.restartCount}{"\n"}{end}'
kubectl get pod POD_NAME -o jsonpath='{range .status.initContainerStatuses[*]}{.name}{" state="}{.state}{"\n"}{end}'
kubectl get pod POD_NAME -o jsonpath='{.status.containerStatuses[*].lastState}'
kubectl logs POD_NAME --previous
kubectl get pod POD_NAME -o jsonpath='{.metadata.deletionTimestamp}'
kubectl get pod POD_NAME -o jsonpath='{.spec.terminationGracePeriodSeconds}'
kubectl get deployment DEPLOYMENT_NAME -o yaml | grep -A3 terminationGracePeriodSeconds
```

如果 PreStop Hook 失败，`kubectl describe pod POD_NAME` 可能看到 `FailedPreStopHook`。Hook 自己的标准输出并不会像普通业务日志一样自动完整出现在 Pod Events 中，所以复杂 PreStop 最好调用应用自己的内部接口，再由应用记录结构化日志，例如 `instance entering draining state`、`registry deregister success`、`consumer stopped`。

## 生产级生命周期设计

普通 Java Web 服务可以参考这种设计：Init Container 处理配置、权限、依赖等待等必须前置的初始化动作；应用容器配置 PreStop，在终止前先进入 draining 或主动注销；应用自身监听 SIGTERM，停止接收新请求、等待正在执行的请求、关闭消费者、关闭线程池、释放数据库连接并最终退出。

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: demo-app
spec:
  replicas: 3
  selector:
    matchLabels:
      app: demo-app
  template:
    metadata:
      labels:
        app: demo-app
    spec:
      terminationGracePeriodSeconds: 45
      initContainers:
        - name: init-config
          image: busybox:1.36
          command:
            - sh
            - -c
            - |
              echo "prepare config"
      containers:
        - name: app
          image: example/demo-app:1.0
          lifecycle:
            preStop:
              exec:
                command:
                  - sh
                  - -c
                  - |
                    curl -fsS -X POST http://127.0.0.1:8080/internal/drain || true
                    sleep 5
```

## 可运行示例：Init Container、PostStart 与 PreStop

下面这个例子创建一个 Nginx Pod，通过 `emptyDir` 共享生命周期文件。Init Container 先写入 `/data/init.txt`，主容器启动后 PostStart 写入 `/data/poststart.txt`，删除 Pod 时 PreStop 写入 `/data/prestop.txt` 并等待 10 秒。这个实验可以直观看到 Init Container 的顺序保证、PostStart 的辅助作用，以及 PreStop 如何延长 Terminating 阶段。

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: lifecycle-demo
  namespace: default
spec:
  terminationGracePeriodSeconds: 30
  volumes:
    - name: lifecycle-data
      emptyDir: {}
  initContainers:
    - name: init-data
      image: busybox:1.36
      command:
        - sh
        - -c
        - |
          echo "init completed" > /data/init.txt
      volumeMounts:
        - name: lifecycle-data
          mountPath: /data
  containers:
    - name: nginx
      image: nginx:1.27-alpine
      ports:
        - name: http
          containerPort: 80
      volumeMounts:
        - name: lifecycle-data
          mountPath: /data
      lifecycle:
        postStart:
          exec:
            command:
              - sh
              - -c
              - |
                date > /data/poststart.txt
        preStop:
          exec:
            command:
              - sh
              - -c
              - |
                date > /data/prestop.txt
                sleep 10
      resources:
        requests:
          cpu: 25m
          memory: 32Mi
        limits:
          cpu: 100m
          memory: 64Mi
```

示例文件也放在 `docs/src/ops/container-orchestration/kubernetes/examples/pod-lifecycle-hooks.yaml`，可以直接运行：

```bash
kubectl apply -f docs/src/ops/container-orchestration/kubernetes/examples/pod-lifecycle-hooks.yaml
kubectl get pod lifecycle-demo -w
kubectl describe pod lifecycle-demo
```

验证 Init Container：

```bash
kubectl logs lifecycle-demo -c init-data
kubectl exec lifecycle-demo -- cat /data/init.txt
```

验证 PostStart：

```bash
kubectl exec lifecycle-demo -- cat /data/poststart.txt
```

这个文件由 PostStart 创建成功，并不能证明它一定早于 Nginx ENTRYPOINT 执行。PostStart 不具备严格顺序语义。

验证 PreStop：

```bash
kubectl get pod lifecycle-demo -w
time kubectl delete pod lifecycle-demo
```

因为 PreStop 中有 `sleep 10`，删除过程会明显经历 `Terminating` 状态。这可以直观证明 Pod 删除不是 API 请求一发出就立即杀进程。

## 总结

Pod 生命周期可以浓缩成：Pod 创建后先准备 Sandbox、网络和 Volume，再执行 Init Containers，然后启动业务容器并进入运行阶段；终止时进入 Terminating，执行 PreStop，发送 SIGTERM，在宽限期内等待应用优雅退出，超时后才 SIGKILL 并清理资源。

真正需要记住的是：**Init Container 是主容器之前的严格初始化阶段；PostStart 不等于 ENTRYPOINT 之前执行；PreStop 是发送停止信号之前执行的终止 Hook；terminationGracePeriodSeconds 是 PreStop 和应用优雅退出共享的总时间预算；PreStop 并不是任何情况下都一定执行；可靠的优雅关闭需要 PreStop 辅助动作加应用正确处理 SIGTERM**。

参考资料：[Pod Lifecycle](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/)、[Container Lifecycle Hooks](https://kubernetes.io/docs/concepts/containers/container-lifecycle-hooks/)、[Attach Handlers to Container Lifecycle Events](https://kubernetes.io/docs/tasks/configure-pod-container/attach-handler-lifecycle-event/)、[Pods And Endpoints Termination Flow](https://kubernetes.io/docs/tutorials/services/pods-and-endpoint-termination-flow/)
