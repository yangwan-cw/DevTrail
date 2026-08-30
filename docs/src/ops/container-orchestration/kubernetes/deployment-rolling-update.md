---
title: K8s-Deployment 滚动更新
---

# K8s-Deployment 滚动更新

这一篇只聚焦 Deployment 的滚动更新机制。默认已经理解 Deployment、ReplicaSet、Pod、Label 与 Selector 的基本关系，所以这里重点解决：什么修改会真正触发 Rollout，为什么修改 Deployment 自身 Label 不会更新 Pod，`kubectl edit` 和 `kubectl set image` 如何触发更新，新旧 ReplicaSet 如何交替扩缩容，`maxSurge` 与 `maxUnavailable` 如何影响更新过程，以及 Rollout 卡住时怎么排查。

## 滚动更新到底更新什么

Deployment 管理的是一份 Pod Template，也就是 `spec.template`。只有 `spec.template` 发生变化时，Deployment 才会触发新的 Rollout。例如修改镜像、Pod Label、环境变量、Command、资源限制、Volume、Probe、Pod Annotation，只要变化位于 `spec.template` 内部，本质上就是 Pod Template 变了，Deployment Controller 就会计算新的 Pod Template Hash，创建新的 ReplicaSet，并逐步替换旧 Pod。

```mermaid
flowchart TD
  A["Deployment"] --> B{"spec.template 是否变化?"}
  B -->|否| C["不创建新的 ReplicaSet"]
  B -->|是| D["计算新的 Pod Template Hash"]
  D --> E["创建新的 ReplicaSet"]
  E --> F["逐步扩容新 RS"]
  F --> G["逐步缩容旧 RS"]
  G --> H["最终全部切换到新版本"]
```

修改 Deployment 自己的 `metadata.labels` 不会触发新的 Rollout，因为它修改的是 Deployment 对象自身，不是 Pod Template。例如 `kubectl label deployment nginx-deploy test=123` 通常不会创建新的 ReplicaSet。

修改 `replicas` 也不是滚动更新，而是扩缩容。把 `replicas: 1` 改成 `replicas: 3` 时，Deployment 可以继续使用当前 ReplicaSet，把副本数从 1 调整到 3，不会仅仅因为副本数变化就创建新版本 ReplicaSet。

```mermaid
flowchart LR
  A["Deployment replicas=1"] --> B["ReplicaSet"]
  B --> C["Pod 1"]
  D["修改 replicas=3"] --> B
  B --> E["Pod 2"]
  B --> F["Pod 3"]
```

## 准备一个 3 副本 Deployment

为了观察滚动更新过程，先准备一个 3 副本 Nginx Deployment，策略为 `maxSurge: 1`、`maxUnavailable: 0`。这表示更新期间最多可以临时多 1 个 Pod，同时尽量不让可用副本低于 3 个。

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nginx-deploy
  namespace: default
spec:
  replicas: 3
  selector:
    matchLabels:
      app: nginx-rollout
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  template:
    metadata:
      labels:
        app: nginx-rollout
    spec:
      containers:
        - name: nginx
          image: nginx:1.27-alpine
          ports:
            - name: http
              containerPort: 80
```

创建后查看 Deployment、ReplicaSet 和 Pod：

```bash
kubectl apply -f nginx-deploy.yaml
kubectl get deployment nginx-deploy
kubectl get rs
kubectl get pod -l app=nginx-rollout
```

初始结构通常是一个 Deployment 管理一个当前版本 ReplicaSet，ReplicaSet 下有 3 个 Pod。

```mermaid
flowchart TD
  A["Deployment nginx-deploy"] --> B["ReplicaSet v1"]
  B --> C["Pod v1"]
  B --> D["Pod v1"]
  B --> E["Pod v1"]
```

## 触发 Rollout 的方式

可以用 `kubectl edit deployment nginx-deploy` 修改 `spec.template.spec.containers[].image`，例如从 `nginx:1.27-alpine` 改成 `nginx:1.28-alpine`。因为修改发生在 `spec.template` 内部，Deployment 会立即开始新的 Rollout。

如果只是修改镜像，更推荐 `kubectl set image`：

```bash
kubectl set image deployment/nginx-deploy nginx=nginx:1.28-alpine
```

这条命令的结构是：`deployment/nginx-deploy` 表示目标 Deployment，`nginx=nginx:1.28-alpine` 表示把名为 `nginx` 的容器镜像改成新版本。它比 `kubectl edit` 更适合手工发布、脚本发布、Jenkins 和 CI/CD。

## 实时观察 Rollout

更新后马上执行：

```bash
kubectl rollout status deployment/nginx-deploy
```

`rollout status` 会持续观察最新 Rollout，直到成功或失败。只想看当前状态可以加 `--watch=false`，CI/CD 中应该加超时。

```bash
kubectl rollout status deployment/nginx-deploy --watch=false
kubectl rollout status deployment/nginx-deploy --timeout=5m
```

滚动更新很快，只看一次 `kubectl get deployment` 经常看不到完整过程。更好的方式是同时开几个终端观察：

```bash
kubectl get deployment nginx-deploy -w
kubectl get rs -w
kubectl get pod -w
```

然后触发：

```bash
kubectl set image deployment/nginx-deploy nginx=nginx:1.28-alpine
```

这样可以真正看到新 RS 出现、新 Pod 创建、旧 Pod 终止、旧 RS 缩容、新 RS 扩容。

## 为什么会创建新的 ReplicaSet

原来的 Pod Template v1 对应旧 ReplicaSet，修改镜像后 Pod Template 变成 v2，Deployment 会创建新的 ReplicaSet 保存新的 Pod Template。这也是 Deployment 能保留历史版本并支持后续回滚的重要基础。

```mermaid
flowchart TD
  A["Deployment"] --> B["Old ReplicaSet"]
  B --> C["nginx:1.27"]
  B --> D["nginx:1.27"]
  B --> E["nginx:1.27"]
  A --> F["New ReplicaSet"]
  F --> G["nginx:1.28"]
```

查看 Pod Label 时，会看到 `pod-template-hash` 变化。这个 Label 是 Deployment Controller 自动添加的，用于区分不同 PodTemplate 对应的 ReplicaSet，不要手工修改它。

```bash
kubectl get pod -l app=nginx-rollout --show-labels
```

## maxSurge 与 maxUnavailable

`maxSurge` 控制更新期间最多可以多几个 Pod。这里 `replicas: 3`、`maxSurge: 1`，表示更新期间最多允许 4 个 Pod 同时存在。

```mermaid
flowchart LR
  A["期望副本 3"] --> B["maxSurge=1"]
  B --> C["更新期间最多 4 个 Pod"]
```

`maxUnavailable` 控制更新期间最多允许少几个可用实例。这里 `maxUnavailable: 0`，表示滚动更新过程中不允许可用副本数低于 3，所以控制器会尽量先创建新 Pod 并等它 Available，再缩掉旧 Pod。这适合希望降低发布期间可用容量下降风险的 Web 服务，代价是更新期间需要额外资源。

3 副本的典型过程可以这样理解：

```mermaid
flowchart LR
  A["Old=3<br/>New=0"]
  B["Old=3<br/>New=1"]
  C["Old=2<br/>New=1"]
  D["Old=2<br/>New=2"]
  E["Old=1<br/>New=2"]
  F["Old=1<br/>New=3"]
  G["Old=0<br/>New=3"]
  A --> B --> C --> D --> E --> F --> G
```

这只是帮助理解，实际控制器不是机械固定成这个序列，而是会根据 Pod Ready、Pod Available、`maxSurge`、`maxUnavailable`、调度情况、镜像拉取速度和资源情况动态推进。

如果配置为百分比，Deployment 默认通常是 `maxSurge: 25%`、`maxUnavailable: 25%`。百分比最终会换算成整数，其中 `maxSurge` 向上取整，`maxUnavailable` 向下取整。例如 `replicas=3` 时，25% 是 0.75，所以 `maxSurge=1`、`maxUnavailable=0`；`replicas=10` 时，`maxSurge=3`、`maxUnavailable=2`。

## 状态字段怎么看

执行 `kubectl get deployment nginx-deploy` 时，滚动过程中经常看到 READY、UP-TO-DATE、AVAILABLE 不完全一致。

| 字段 | 含义 |
| --- | --- |
| READY | 当前 Ready 副本 / 期望副本 |
| UP-TO-DATE | 已经使用最新 Pod Template 的副本数 |
| AVAILABLE | 已经满足 Deployment 可用条件的副本数 |

如果配置了 `maxUnavailable: 0`，Rollout 时 READY 和 AVAILABLE 很可能一直维持 `3/3` 或 `3`，而 UP-TO-DATE 从 1、2、3 逐步增加。这正是 RollingUpdate 的价值：在满足更新策略的前提下逐步替换实例，而不是一次性关闭所有旧实例。

`kubectl describe deployment nginx-deploy` 中重点看 Replicas、Selector、StrategyType、RollingUpdateStrategy、MinReadySeconds、OldReplicaSets、NewReplicaSet、Conditions 和 Events。Events 中经常能看到 `Scaled up replica set ...`、`Scaled down replica set ...`，适合复盘 Deployment Controller 到底执行了哪些扩缩容动作。

```bash
kubectl describe deployment nginx-deploy
kubectl get rs
```

Rollout 完成后旧 ReplicaSet 可能仍然存在，通常显示为 `0 0 0`。这是因为 Deployment 会根据 `revisionHistoryLimit` 保留历史版本，用于后续版本管理和回滚。

## 确认镜像版本

确认所有 Pod 是否使用新镜像：

```bash
kubectl get pod \
  -l app=nginx-rollout \
  -o custom-columns=NAME:.metadata.name,IMAGE:.spec.containers[0].image
```

查看 Deployment 当前 Pod Template 中的镜像：

```bash
kubectl get deployment nginx-deploy \
  -o jsonpath='{.spec.template.spec.containers[*].image}'

kubectl get deployment nginx-deploy \
  -o jsonpath='{range .spec.template.spec.containers[*]}{.name}{"="}{.image}{"\n"}{end}'
```

查看某个 ReplicaSet 对应的镜像：

```bash
kubectl get rs RS_NAME -o jsonpath='{.spec.template.spec.containers[*].image}'
```

查看 Pod 属于哪个 ReplicaSet：

```bash
kubectl describe pod POD_NAME
kubectl get pod POD_NAME -o jsonpath='{.metadata.ownerReferences[0].name}'
```

## CI/CD 为什么要等 rollout status

`kubectl set image` 执行成功，只说明 API Server 接受了这次 Spec 修改，不代表新版本已经成功运行。真正发布流程应该在修改镜像或 apply 之后等待 `rollout status`。

```mermaid
flowchart LR
  A["构建镜像"] --> B["kubectl set image / apply"]
  B --> C["kubectl rollout status"]
  C --> D{"Rollout 成功?"}
  D -->|是| E["发布成功"]
  D -->|否| F["发布失败 / 进入处理流程"]
```

示例：

```bash
kubectl set image deployment/order-service order-service=registry.example.com/order-service:1.2.0
kubectl rollout status deployment/order-service --timeout=5m
```

如果正在执行 `kubectl rollout status deployment/nginx-deploy` 期间又触发一个更新，默认会继续观察最新 Revision。如果 CI/CD 明确希望只观察某个特定 Revision，可以使用 `--revision=REVISION_NUMBER`。

## Rollout 卡住怎么排查

如果镜像写错，例如 `nginx:this-tag-does-not-exist`，新的 ReplicaSet 会被创建，但新 Pod 会进入 `ImagePullBackOff`。在 `maxUnavailable: 0` 的策略下，Deployment 不能继续减少旧可用副本，所以旧版本会继续保留，Rollout 卡住。这是保护作用，不是异常策略。

```mermaid
flowchart TD
  A["旧版本 3 个 Ready"] --> B["创建 1 个新 Pod"]
  B --> C["新 Pod ImagePullBackOff"]
  C --> D["新 Pod 不 Available"]
  D --> E["maxUnavailable=0"]
  E --> F["不能继续缩旧 Pod"]
  F --> G["Rollout 卡住"]
```

排查顺序：

```bash
kubectl rollout status deployment/nginx-deploy
kubectl describe deployment nginx-deploy
kubectl get rs
kubectl get pod
kubectl describe pod NEW_POD
kubectl logs NEW_POD
```

常见原因包括 ImagePullBackOff、CrashLoopBackOff、Readiness 一直失败、资源不足无法调度、PVC 挂载失败、ConfigMap 或 Secret 错误、应用启动失败、Quota 不足、Node Selector 或 Affinity 无法满足。滚动更新本身可能没有问题，真正的问题经常是新 Pod 无法达到 Ready 或 Available。

## progressDeadlineSeconds 与 minReadySeconds

Deployment 可以配置 `progressDeadlineSeconds`，默认通常是 600 秒。它表示如果 Deployment 在指定时间内没有取得足够更新进展，就把 Deployment 标记为 `Progressing=False`，原因可能是 `ProgressDeadlineExceeded`。Kubernetes 会报告 Rollout 没有继续推进，但不会自动替你回滚到旧版本，是否回滚应该由运维、CI/CD、GitOps 或发布平台决定。

```yaml
spec:
  progressDeadlineSeconds: 300
```

查看 Conditions：

```bash
kubectl get deployment nginx-deploy \
  -o jsonpath='{range .status.conditions[*]}{.type}{"="}{.status}{" reason="}{.reason}{"\n"}{end}'
```

`minReadySeconds` 默认是 0。如果希望新 Pod 必须持续 Ready 一段时间才被认为真正稳定，可以配置 `minReadySeconds: 10`。这对于启动后几秒容易崩溃的应用很有帮助。

```yaml
spec:
  minReadySeconds: 10
```

Readiness 会直接影响滚动更新速度。如果新 Pod Running 但 Readiness=False，它就不能成为 Available；在 `maxUnavailable: 0` 策略下，Deployment 就不能放心继续删除旧 Pod。

```mermaid
flowchart TD
  A["创建新 Pod"] --> B["Pod Running"]
  B --> C{"Readiness Ready?"}
  C -->|否| D["不能成为可用新副本"]
  D --> E["旧 Pod 继续保留"]
  C -->|是| F["新副本可用"]
  F --> G["允许进一步缩旧 RS"]
```

## 连续多次修改会发生什么

如果正在从 v1 更新到 v2，更新到一半又马上把 Pod Template 改成 v3，Deployment 会再产生 v3 对应的新 ReplicaSet。短时间内可能同时存在 RS v1、RS v2、RS v3，但 Deployment 的目标会收敛到最新 Pod Template，而不会要求必须完整把 v2 更新结束再开始 v3。

```mermaid
flowchart TD
  A["Deployment"] --> B["RS v1"]
  A --> C["RS v2"]
  A --> D["RS v3 最新"]
  B --> E["逐步缩到 0"]
  C --> F["不再作为最终目标版本"]
  D --> G["最终扩到期望副本数"]
```

中间 ReplicaSet 不一定会在新修改出现的一瞬间从 API 中删除，它可能继续存在、副本数逐渐缩到 0，或作为 Revision History 保留。

## Service 流量模型

只要 Service Selector 是 `app=nginx-rollout`，而新旧 Pod 都保持这个 Label，新旧 Pod 都可能属于同一个 Service 后端集合。真正决定 Service 是否给 Pod 转发普通业务流量的是 Service Selector、EndpointSlice 和 Pod Ready 状态。

```mermaid
flowchart TD
  A["Service"] --> B["Ready Old Pod 1"]
  A --> C["Ready Old Pod 2"]
  A --> D["Ready Old Pod 3"]
  E["New Pod 创建"] --> F{"Ready?"}
  F -->|否| G["暂不作为正常 Ready Endpoint"]
  F -->|是| H["加入 Service 流量池"]
  H --> I["旧 Pod 逐步退出"]
```

平滑滚动更新不仅依赖 Deployment，还依赖 Readiness、Service 和应用优雅终止共同配合。`maxUnavailable: 0` 也不等于业务绝对零中断，它只能保证 Deployment 不主动允许可用副本数低于期望值；实际请求是否失败还受 Readiness 是否准确、PreStop 是否正确、应用是否处理 SIGTERM、长连接、Ingress/LoadBalancer、客户端连接复用和应用启动稳定性影响。

## Recreate 和 RollingUpdate

Deployment 还支持 `strategy.type: Recreate`。它不是滚动更新，而是先结束旧 Pod，再启动新 Pod。普通无状态 Web 服务通常优先 RollingUpdate，Recreate 更适合新旧版本绝对不能同时运行的特殊场景。

```mermaid
flowchart LR
  A["RollingUpdate"] --> B["新旧 Pod 一段时间共存"]
  C["Recreate"] --> D["先结束旧 Pod"]
  D --> E["再启动新 Pod"]
```

## 更接近生产的 RollingUpdate

Java 微服务可以使用 `maxSurge: 1`、`maxUnavailable: 0`、`minReadySeconds: 10`、`progressDeadlineSeconds: 600`，并配合 Readiness Probe 与终止宽限期。这个组合表达的是：新 Pod 先启动，Readiness 通过，持续稳定至少 10 秒后认为新副本 Available，再逐步淘汰旧 Pod。

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: order-service
spec:
  replicas: 4
  minReadySeconds: 10
  progressDeadlineSeconds: 600
  selector:
    matchLabels:
      app: order-service
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  template:
    metadata:
      labels:
        app: order-service
    spec:
      terminationGracePeriodSeconds: 45
      containers:
        - name: order-service
          image: registry.example.com/order-service:1.2.0
          ports:
            - containerPort: 8080
          readinessProbe:
            httpGet:
              path: /health/ready
              port: 8080
            periodSeconds: 5
            timeoutSeconds: 2
            failureThreshold: 2
```

## 常用命令

```bash
kubectl set image deployment/nginx-deploy nginx=nginx:1.28-alpine
kubectl rollout status deployment/nginx-deploy
kubectl rollout status deployment/nginx-deploy --timeout=5m
kubectl get deployment nginx-deploy
kubectl get deployment nginx-deploy -w
kubectl get rs
kubectl get rs -w
kubectl get pod -w
kubectl describe deployment nginx-deploy
kubectl get pod -l app=nginx-rollout -o wide
kubectl describe pod NEW_POD
kubectl logs NEW_POD
```

## 可运行示例：观察新旧 ReplicaSet 交替

下面这个示例创建 3 副本 Nginx Deployment，初始镜像为 `nginx:1.27-alpine`，滚动更新策略为 `maxSurge: 1`、`maxUnavailable: 0`。

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nginx-rollout
  namespace: default
  labels:
    app: nginx-rollout
spec:
  replicas: 3
  revisionHistoryLimit: 10
  minReadySeconds: 3
  progressDeadlineSeconds: 300
  selector:
    matchLabels:
      app: nginx-rollout
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  template:
    metadata:
      labels:
        app: nginx-rollout
    spec:
      terminationGracePeriodSeconds: 30
      containers:
        - name: nginx
          image: nginx:1.27-alpine
          imagePullPolicy: IfNotPresent
          ports:
            - name: http
              containerPort: 80
          readinessProbe:
            httpGet:
              path: /
              port: http
            periodSeconds: 5
            timeoutSeconds: 2
            failureThreshold: 2
          resources:
            requests:
              cpu: 25m
              memory: 32Mi
            limits:
              cpu: 100m
              memory: 64Mi
```

示例文件也放在 `docs/src/ops/container-orchestration/kubernetes/examples/nginx-rolling-update.yaml`，可以直接运行：

```bash
kubectl apply -f docs/src/ops/container-orchestration/kubernetes/examples/nginx-rolling-update.yaml
kubectl get deploy nginx-rollout
kubectl get rs -l app=nginx-rollout
kubectl get pod -l app=nginx-rollout -o wide
```

触发滚动更新：

```bash
kubectl set image deployment/nginx-rollout nginx=nginx:1.28-alpine
kubectl rollout status deployment/nginx-rollout --timeout=5m
```

观察新旧 ReplicaSet：

```bash
kubectl get deploy nginx-rollout -w
kubectl get rs -l app=nginx-rollout -w
kubectl get pod -l app=nginx-rollout -w
```

确认所有 Pod 使用新镜像：

```bash
kubectl get pod \
  -l app=nginx-rollout \
  -o custom-columns=NAME:.metadata.name,IMAGE:.spec.containers[0].image
```

制造一个坏版本，观察 Rollout 卡住和旧版本保留：

```bash
kubectl set image deployment/nginx-rollout nginx=nginx:this-tag-does-not-exist
kubectl rollout status deployment/nginx-rollout --timeout=1m
kubectl get rs -l app=nginx-rollout
kubectl get pod -l app=nginx-rollout
```

清理示例：

```bash
kubectl delete -f docs/src/ops/container-orchestration/kubernetes/examples/nginx-rolling-update.yaml
```

## 常见错误

| 错误 | 正确理解 |
| --- | --- |
| 修改 Deployment `metadata.labels` 期待 Rollout | 只有 `spec.template` 变化才会触发新的 Rollout |
| 把 `replicas` 改成 3 当成滚动更新 | replicas 变化是扩缩容，不是新版本发布 |
| 认为新 RS 一创建就应该杀旧 Pod | 是否缩旧 RS 取决于可用性、容量和策略约束 |
| 只看 `kubectl get deploy` | 要结合 RS、Pod、rollout status、describe |
| `kubectl set image` 成功就认为发布成功 | 还要等待 `kubectl rollout status` |
| Rollout 卡住就立即删旧 RS | 旧 RS 可能正在承担线上流量，应先排查新 Pod |
| 使用同一个可变 Tag 发布 | 推荐明确版本号、Git Commit Tag 或镜像 Digest |

## 总结

Deployment RollingUpdate 的本质不是简单删除旧 Pod、创建新 Pod，而是 Deployment Controller 在可用性约束和容量约束下，持续调整新旧 ReplicaSet 的副本数量，直到实际运行的 Pod 全部收敛到最新 Pod Template。记住几句话：**修改 `spec.template` 触发 Rollout，修改 `replicas` 是扩缩容；新的 Pod Template 对应新的 ReplicaSet；`maxSurge` 控制最多额外创建多少 Pod；`maxUnavailable` 控制最多允许多少期望副本不可用；`kubectl rollout status` 才是判断发布过程是否完成的重要命令**。

参考资料：[Deployments](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/)、[Update a Deployment Without Downtime](https://kubernetes.io/docs/tasks/run-application/update-deployment-rolling/)、[kubectl set image](https://kubernetes.io/docs/reference/kubectl/generated/kubectl_set/kubectl_set_image/)、[kubectl rollout status](https://kubernetes.io/docs/reference/kubectl/generated/kubectl_rollout/kubectl_rollout_status/)
