---
title: K8s-Deployment 扩缩容与暂停恢复
---

# K8s-Deployment 扩缩容与暂停恢复

这一篇只聚焦 Deployment 的两个能力：手工扩容与缩容，以及 Rollout 的暂停与恢复。默认已经理解 Deployment、ReplicaSet、Pod 和滚动更新，所以这里重点理解 `kubectl scale` 到底修改了什么，为什么扩缩容不会创建新的 ReplicaSet，手工扩容为什么可能被下一次 `kubectl apply` 覆盖，HPA 与 `.spec.replicas` 为什么要避免争抢，以及 `kubectl rollout pause/resume` 如何把多次模板修改合并成一次最终发布。

## 扩缩容解决什么问题

应用流量并不是永远固定。正常情况下 3 个 Pod 可能足够，活动期间流量上涨需要 6 个 Pod，活动结束后又可以缩回 3 个 Pod。这个过程就是 Scale Up 和 Scale Down，也就是水平扩缩容。Deployment 的优势是不用人工复制多份 Pod YAML，只需要修改期望副本数。

```mermaid
flowchart LR
  A["正常流量"] --> B["3 Pods"]
  C["活动流量升高"] --> D["6 Pods"]
  E["活动结束"] --> F["3 Pods"]
  B --> D
  D --> F
```

Deployment 的 `spec.replicas` 表示 Desired Replicas。如果从 `replicas: 3` 改成 `replicas: 6`，Deployment Controller 会协调底层 ReplicaSet，把实际 Pod 数量逐渐调整到 6。扩缩容修改的是 `.spec.replicas`，不是 `.spec.template`。

```mermaid
flowchart TD
  A["Deployment 修改"] --> B{"修改的是哪一部分?"}
  B -->|spec.template| C["创建新 ReplicaSet"]
  C --> D["Rollout"]
  B -->|spec.replicas| E["调整已有 ReplicaSet 副本数"]
  E --> F["Scale"]
```

## 扩缩容不会触发新的 Rollout

Deployment 只有 `.spec.template` 变化时才会产生新的 Rollout，例如镜像从 `nginx:1.27` 变成 `nginx:1.28`。而 `replicas: 3` 变成 `replicas: 6` 不会因为副本数变化创建新的版本 ReplicaSet，只是当前目标 ReplicaSet 的 Desired 副本数发生变化。

```bash
kubectl scale deployment/nginx-deploy --replicas=6
kubectl get deployment nginx-deploy
kubectl get rs
kubectl get pod -l app=nginx
```

扩容前 ReplicaSet A 的 Desired 是 3，扩容后仍然是 ReplicaSet A，只是 Desired 变成 6。Pod 数量变了，ReplicaSet 对象数量不变，所有新增 Pod 都来自同一套 Pod Template。

```mermaid
flowchart TD
  A["Deployment replicas=3"] --> B["ReplicaSet A replicas=3"]
  B --> C["Pod 1"]
  B --> D["Pod 2"]
  B --> E["Pod 3"]
  F["scale replicas=6"] --> A
  B --> G["Pod 4"]
  B --> H["Pod 5"]
  B --> I["Pod 6"]
```

缩容同样只是把副本数调小：

```bash
kubectl scale deployment/nginx-deploy --replicas=3
kubectl get pod -l app=nginx -w
```

缩容时不要依赖一定删除最新创建的 Pod 或名字最大的 Pod。对于普通无状态应用来说，任何一个副本都应该可以被替换。如果实例需要稳定身份、固定存储顺序等语义，通常就不是普通 Deployment 的使用场景。

## 缩容也会走正常终止流程

缩容不是瞬间删除容器。多余 Pod 正常会经历 `Terminating`、PreStop、TERM、Graceful Shutdown 等终止流程，所以前面学习的生命周期机制在缩容时同样会参与。

```mermaid
flowchart TD
  A["replicas 6 -> 3"] --> B["Controller 选择多余 Pod"]
  B --> C["Pod Terminating"]
  C --> D["PreStop"]
  D --> E["TERM"]
  E --> F["Graceful Shutdown"]
  F --> G["Pod 删除"]
```

Deployment 也可以 scale 到 0：

```bash
kubectl scale deployment/nginx-deploy --replicas=0
```

这表示 Deployment 对象仍然存在，ReplicaSet 对象仍然存在，Pod 数量变成 0。它和 `kubectl delete deployment nginx-deploy` 完全不同。`scale 0` 更像应用暂时停机但配置保留，常用于开发环境夜间暂停、临时维护、调试、成本控制、暂时停止 Worker。

## current-replicas 的并发保护

`kubectl scale` 支持 `--current-replicas`，表示只有当前副本数符合预期时才允许修改。

```bash
kubectl scale deployment/nginx-deploy \
  --current-replicas=3 \
  --replicas=6
```

这对自动化脚本很有价值。假设运维 A 看到 replicas=3，准备扩到 6；同时运维 B 已经改成 5。如果 A 直接执行 `--replicas=6`，会覆盖 B 的修改；加上 `--current-replicas=3` 后，只有当前仍然是 3 时才执行这次修改。

## 手工 scale 可能被 apply 覆盖

手工 Scale 修改的是集群当前 Desired State，不会自动修改 Git 或 YAML。假设 Git 中 `replicas: 3`，线上临时活动时执行 `kubectl scale --replicas=6`，随后有人执行 `kubectl apply -f nginx-deploy.yaml`，而 YAML 仍然是 3，那么集群会重新变回 3。

```mermaid
flowchart TD
  A["Git YAML replicas=3"] --> B["集群 initially 3"]
  C["kubectl scale replicas=6"] --> D["集群变成 6"]
  A --> E["kubectl apply"]
  E --> F["集群重新变成 3"]
```

GitOps 环境中更要注意。如果 Argo CD、Flux 等控制器发现 Live State 不等于 Git Desired State，可能会自动把手工 scale 的 6 改回 Git 中的 3。这种环境下扩容应该通过修改 Git、发布平台或 HPA 等规范入口完成。

## HPA 与 replicas 的归属

如果使用 HorizontalPodAutoscaler，HPA 会根据 CPU、Memory 或自定义指标持续修改 `.spec.replicas`。这种情况下不要让 Git YAML、`kubectl scale`、HPA 三者同时争抢同一个字段。真正的生产配置应该明确：**谁拥有 replicas 字段**。

```mermaid
flowchart TD
  A["HPA"] --> D["spec.replicas"]
  B["kubectl scale"] --> D
  C["kubectl apply YAML"] --> D
  D --> E["多个控制来源容易互相覆盖"]
```

手工扩缩容适合可预测活动、临时压测、故障期间临时加容量、开发测试环境、人工运维和简单系统。如果流量不可预测，更适合 HPA 自动扩缩容。

## 为什么需要暂停 Rollout

Deployment 的 `pause` 和 `resume` 解决的是：准备连续修改多项 Pod Template 配置，但不希望每改一次就触发一次新的 Rollout。比如一次发布同时修改镜像、CPU Request、Memory Request、CPU Limit、Memory Limit、环境变量，如果不暂停，可能每一次 `spec.template` 修改都形成一个中间 Revision 和 ReplicaSet。

更好的流程是先暂停 Deployment，连续修改 Image、Request、Limit、Env，最后 Resume，让 Deployment 按照最终 Pod Template 执行一次 Rollout。

```mermaid
flowchart TD
  A["当前稳定版本"] --> B["rollout pause"]
  B --> C["修改 Image"]
  C --> D["修改 Request"]
  D --> E["修改 Limit"]
  E --> F["修改 Env"]
  F --> G["rollout resume"]
  G --> H["根据最终 Template 创建新 ReplicaSet"]
  H --> I["执行一次 Rollout"]
```

## Pause 到底暂停什么

暂停 Deployment：

```bash
kubectl rollout pause deployment/nginx-deploy
kubectl get deployment nginx-deploy -o jsonpath='{.spec.paused}'
```

Pause 本质上是 `.spec.paused = true`。它阻止 Deployment 因 PodTemplateSpec 的新变化而启动新的 Rollout。暂停不是停止 Pod，不是把应用停机，不是把 replicas 变成 0，也不是冻结所有 Kubernetes 操作。现有 Pod 会继续运行并继续接流量。

Pause 和 scale 不是一回事。暂停 Deployment 后仍然可以扩缩容：

```bash
kubectl rollout pause deploy/nginx-deploy
kubectl scale deploy/nginx-deploy --replicas=6
```

## 暂停期间修改模板

暂停后可以连续修改 Pod Template，例如镜像、资源和环境变量：

```bash
kubectl set image deploy/nginx-deploy nginx=nginx:1.28-alpine

kubectl set resources deployment/nginx-deploy \
  -c nginx \
  --requests=cpu=100m,memory=128Mi

kubectl set resources deployment/nginx-deploy \
  -c nginx \
  --limits=cpu=500m,memory=512Mi

kubectl set env deployment/nginx-deploy APP_ENV=production
```

这些配置会进入 `spec.template`，但不会立即按每一次修改分别进行 Rollout。可以用下面命令确认仍然暂停：

```bash
kubectl get deployment nginx-deploy -o jsonpath='{.spec.paused}'
kubectl get rs
```

这就是 Pause 的价值：把多个中间配置修改合并到最终期望模板，减少无意义的中间 Rollout、中间 ReplicaSet 和中间版本切换。

```mermaid
flowchart LR
  A["修改 Image"] --> B["Rollout A"]
  B --> C["修改 Request"]
  C --> D["Rollout B"]
  D --> E["修改 Limit"]
  E --> F["Rollout C"]
```

```mermaid
flowchart LR
  A["Pause"] --> B["修改 Image"]
  B --> C["修改 Request"]
  C --> D["修改 Limit"]
  D --> E["Resume"]
  E --> F["一次最终 Rollout"]
```

## Resume 后发生什么

完成所有修改后恢复 Deployment：

```bash
kubectl rollout resume deployment/nginx-deploy
kubectl rollout status deployment/nginx-deploy --timeout=5m
```

Deployment Controller 会重新处理当前 Deployment，发现最终 Pod Template 已经不同于当前运行版本，于是创建一个新的目标 ReplicaSet，并执行 RollingUpdate。Pause 期间连续改了很多次，但真正 Resume 后发布的是最终状态，而不是逐个发布每个中间状态。

```mermaid
flowchart TD
  A["Pause"] --> B["Image 修改"]
  B --> C["Request 修改"]
  C --> D["Limit 修改"]
  D --> E["Env 修改"]
  E --> F["Resume"]
  F --> G["最终 Pod Template"]
  G --> H["创建一个新的目标 ReplicaSet"]
  H --> I["RollingUpdate"]
```

查看新 Revision：

```bash
kubectl rollout history deployment/nginx-deploy
kubectl rollout history deployment/nginx-deploy --revision=REVISION
```

Resume 后可以验证最终配置：

```bash
kubectl get deployment nginx-deploy -o jsonpath='{.spec.template.spec.containers[0].image}'
kubectl get deployment nginx-deploy -o jsonpath='{.spec.template.spec.containers[0].resources}'
kubectl get deployment nginx-deploy -o jsonpath='{.spec.template.spec.containers[0].env}'
```

## Pause 的限制

暂停期间 `progressDeadlineSeconds` 不会继续追责，Kubernetes 不会因为 Deployment 暂停时间过长就判定 ProgressDeadlineExceeded。但 Pause 不适合长期当“冻结配置”，否则以后修改镜像、环境变量、Probe 时会发现配置已经改了，Pod 却一直没有更新。

暂停状态下不能直接执行标准回滚，需要先 Resume 再考虑 `rollout undo`：

```bash
kubectl rollout resume deployment/nginx-deploy
kubectl rollout undo deployment/nginx-deploy
```

如果 Rollout 已经开始，中途也可以 Pause。此时可能已经存在旧 ReplicaSet 和新 ReplicaSet，并且两个 ReplicaSet 都还有 Pod。Pause 可以用于更新过程中暂时冻结进一步版本推进。

## Proportional Scaling

Deployment 在正在 Rollout 或 Paused 状态下执行 Scale 时，会对当前仍然活跃的多个 ReplicaSet 做 Proportional Scaling，也就是按一定比例分配新增副本，避免把所有新增副本都压到某一个版本上造成更大风险。

```mermaid
flowchart TD
  A["Deployment Rollout 中"] --> B["Old RS 6"]
  A --> C["New RS 4"]
  D["Scale 10 -> 20"] --> E["Deployment Controller"]
  E --> F["按活跃 RS 状态做 proportional scaling"]
  F --> B
  F --> C
```

普通入门阶段不用死记具体算法，只要知道 Rollout 中扩容时，Kubernetes 会考虑新旧 ReplicaSet 的当前比例和风险，而不是简单粗暴地只扩某一个 RS。

## 常用命令

扩缩容：

```bash
kubectl scale deploy/nginx-deploy --replicas=6
kubectl scale deploy/nginx-deploy --replicas=3
kubectl scale deploy/nginx-deploy --replicas=0
kubectl scale deploy/nginx-deploy --current-replicas=3 --replicas=6
kubectl get deploy nginx-deploy
```

暂停和恢复：

```bash
kubectl rollout pause deploy/nginx-deploy
kubectl rollout resume deploy/nginx-deploy
kubectl get deploy nginx-deploy -o jsonpath='{.spec.paused}'
kubectl rollout history deploy/nginx-deploy
kubectl rollout status deploy/nginx-deploy --timeout=5m
```

## 可运行示例：扩缩容与暂停恢复

下面这个示例创建一个 3 副本 Nginx Deployment，适合观察 scale、pause、template 修改和 resume 后的一次最终 Rollout。

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nginx-scale-pause
  namespace: default
  labels:
    app: nginx-scale-pause
spec:
  replicas: 3
  revisionHistoryLimit: 10
  selector:
    matchLabels:
      app: nginx-scale-pause
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  template:
    metadata:
      labels:
        app: nginx-scale-pause
    spec:
      terminationGracePeriodSeconds: 30
      containers:
        - name: nginx
          image: nginx:1.27-alpine
          imagePullPolicy: IfNotPresent
          ports:
            - name: http
              containerPort: 80
          resources:
            requests:
              cpu: 25m
              memory: 32Mi
            limits:
              cpu: 100m
              memory: 64Mi
```

示例文件也放在 `docs/src/ops/container-orchestration/kubernetes/examples/nginx-scale-pause-resume.yaml`，可以直接运行：

```bash
kubectl apply -f docs/src/ops/container-orchestration/kubernetes/examples/nginx-scale-pause-resume.yaml
kubectl get deploy nginx-scale-pause
kubectl get rs -l app=nginx-scale-pause
kubectl get pod -l app=nginx-scale-pause
```

验证扩容和缩容：

```bash
kubectl scale deploy/nginx-scale-pause --replicas=6
kubectl get pod -l app=nginx-scale-pause -w
kubectl get rs -l app=nginx-scale-pause
kubectl scale deploy/nginx-scale-pause --replicas=3
```

验证 scale 到 0 和恢复：

```bash
kubectl scale deploy/nginx-scale-pause --replicas=0
kubectl get deploy nginx-scale-pause
kubectl get pod -l app=nginx-scale-pause
kubectl scale deploy/nginx-scale-pause --replicas=3
```

验证 Pause / Resume：

```bash
kubectl rollout pause deploy/nginx-scale-pause
kubectl set image deploy/nginx-scale-pause nginx=nginx:1.28-alpine
kubectl set resources deploy/nginx-scale-pause -c nginx --requests=cpu=100m,memory=128Mi
kubectl set resources deploy/nginx-scale-pause -c nginx --limits=cpu=500m,memory=512Mi
kubectl set env deploy/nginx-scale-pause APP_ENV=production
kubectl get deploy nginx-scale-pause -o jsonpath='{.spec.paused}'
kubectl get rs -l app=nginx-scale-pause
kubectl rollout resume deploy/nginx-scale-pause
kubectl rollout status deploy/nginx-scale-pause --timeout=5m
```

验证最终配置：

```bash
kubectl get deployment nginx-scale-pause -o jsonpath='{.spec.template.spec.containers[0].image}'
kubectl get deployment nginx-scale-pause -o jsonpath='{.spec.template.spec.containers[0].resources}'
kubectl get deployment nginx-scale-pause -o jsonpath='{.spec.template.spec.containers[0].env}'
```

清理示例：

```bash
kubectl delete -f docs/src/ops/container-orchestration/kubernetes/examples/nginx-scale-pause-resume.yaml
```

## 常见错误

| 错误 | 正确理解 |
| --- | --- |
| 认为扩容会创建新 ReplicaSet | 扩缩容只是修改 `spec.replicas` |
| 手工 scale 后忘了 Git 中还是旧值 | 下一次 apply 或 GitOps 可能覆盖回来 |
| Pause 后以为应用暂停运行 | Pause 暂停的是 Rollout，不是 Pod |
| Pause 后修改模板却等 Pod 自动更新 | Paused 状态不会启动新的 Rollout，需要 Resume |
| Paused 状态直接 rollback | 需要先 Resume，再考虑 undo |
| HPA 和人工 scale 同时使用 | 多个系统争抢 `spec.replicas` |
| 以为 paused=true 会停止所有 Controller 行为 | 扩缩容仍然可以发生 |

## 总结

Deployment 的控制思路可以拆成两部分：`replicas` 控制我要多少个实例，`template` 控制这些实例应该长什么样。`scale` 调整实例数量，`rollout` 调整实例版本，`pause/resume` 控制模板变化什么时候真正开始发布。`kubectl scale` 修改的是 `spec.replicas`，扩缩容不等于新的 Pod Template，也不等于新的 Deployment Revision；`rollout pause` 暂停的是 PodTemplate 变化触发新的 Rollout，不是停止应用，Paused Deployment 仍然可以扩缩容，但不能直接 Rollback。

参考资料：[Deployments](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/)、[Horizontal Manual Scaling for a Deployment](https://kubernetes.io/docs/tasks/run-application/scale-deployment/)、[kubectl scale](https://kubernetes.io/docs/reference/kubectl/generated/kubectl_scale/)、[kubectl rollout pause](https://kubernetes.io/docs/reference/kubectl/generated/kubectl_rollout/kubectl_rollout_pause/)、[kubectl rollout resume](https://kubernetes.io/docs/reference/kubectl/generated/kubectl_rollout/kubectl_rollout_resume/)
