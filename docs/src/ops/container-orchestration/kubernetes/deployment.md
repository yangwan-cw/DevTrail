---
title: K8s-Deployment
---

# K8s-Deployment

直接管理 Pod 适合学习 Kubernetes 最基础的运行单元，但实际应用部署中通常不会长期手工维护裸 Pod。业务真正需要的是副本维持、故障恢复、扩缩容、版本更新和回滚，这些能力应该由控制器负责。对于典型的无状态 Web 服务、Java 微服务、Go API、前端 Nginx 等应用，最常见的 Workload 就是 Deployment。

## 为什么不直接管理裸 Pod

裸 Pod 可以运行，但它本身没有 `replicas` 这样的副本控制能力。如果希望从 1 个 Pod 扩成 3 个 Pod，或者 Pod 被删除后自动恢复，裸 Pod 都无法独立完成。实际需求不是“创建一个 Pod”，而是声明“我希望这个应用始终保持多少个副本，以及版本变化时应该如何替换这些副本”。

```mermaid
flowchart LR
  A["开发 / 运维"] --> B["Deployment"]
  B --> C["ReplicaSet"]
  C --> D["Pod 1"]
  C --> E["Pod 2"]
  C --> F["Pod 3"]
  B --> G["副本控制"]
  B --> H["滚动更新"]
  B --> I["回滚"]
  B --> J["暂停 / 恢复"]
```

Deployment 最适合无状态应用。无状态并不是完全不用数据库，而是某一个 Pod 本身没有必须永久绑定在这个实例上的独占状态。比如三个订单服务 Pod 中任意一个被删除重建，业务仍然依赖数据库、Redis、MQ 等外部系统继续工作，这类服务就很适合 Deployment。

## Deployment、ReplicaSet、Pod 的关系

Deployment 并不是直接以“创建几个独立 Pod”的方式管理应用。典型结构是 Deployment 管理 ReplicaSet，ReplicaSet 维持指定数量的 Pod，Pod 真正运行容器。

```mermaid
flowchart TD
  A["Deployment nginx-deploy"] --> B["ReplicaSet nginx-deploy-xxxxx"]
  B --> C["Pod nginx-deploy-xxxxx-aaaaa"]
  B --> D["Pod nginx-deploy-xxxxx-bbbbb"]
  B --> E["Pod nginx-deploy-xxxxx-ccccc"]
```

创建一个最简单的 Deployment：

```bash
kubectl create deployment nginx-deploy --image=nginx:1.27-alpine
kubectl get deploy
kubectl get rs
kubectl get pod
```

从名字上可以看到 `nginx-deploy -> nginx-deploy-6b79d5b69 -> nginx-deploy-6b79d5b69-pkq9n` 这样的层级关系，但名字相似只是方便识别，不是 Kubernetes 判断所有权的根本依据。真正的控制关系应该看 `ownerReferences`。

```bash
kubectl describe pod POD_NAME
kubectl describe rs RS_NAME
kubectl get pod POD_NAME -o jsonpath='{.metadata.ownerReferences}'
kubectl get rs RS_NAME -o jsonpath='{.metadata.ownerReferences}'
```

```mermaid
flowchart TD
  A["Deployment"] -->|"OwnerReference"| B["ReplicaSet"]
  B -->|"OwnerReference"| C["Pod"]
```

## Selector 不等于直接找 ReplicaSet

Deployment 的 `spec.selector.matchLabels` 定义的是目标 Pod 标签集合，并且必须匹配 `spec.template.metadata.labels`。Deployment 与 ReplicaSet 之间的所有权关系主要通过控制器和 `ownerReferences` 维护，不要简单记成 `Deployment selector -> ReplicaSet`。

```mermaid
flowchart TD
  A["Deployment"]
  A -->|"管理"| B["ReplicaSet"]
  B -->|"Selector"| C["Pod 集合"]
  D["Deployment spec.selector"] -. "定义目标 Pod 标签集合" .-> C
```

selector 和 template label 必须匹配。例如 selector 是 `app=nginx`，Pod Template 里也必须包含 `app=nginx`。如果 selector 是 `app=nginx`，但模板创建的是 `app=apache`，API Server 会拒绝，因为控制器无法形成稳定的管理关系。

`apps/v1` Deployment 的 `.spec.selector` 创建后不可随意修改，直接把 `app=nginx` 改成 `app=nginx-v2` 通常会遇到 `field is immutable`。所以用于控制器的 Label 和 Selector 需要在创建时设计清楚。

## 生成和导出 YAML

如果不记得 Deployment YAML 怎么写，可以用 `--dry-run=client -o yaml` 生成干净模板，它不会真正创建资源。

```bash
kubectl create deployment nginx-deploy \
  --image=nginx:1.27-alpine \
  --replicas=3 \
  --dry-run=client \
  -o yaml

kubectl create deployment nginx-deploy \
  --image=nginx:1.27-alpine \
  --replicas=3 \
  --dry-run=client \
  -o yaml \
  > nginx-deploy.yaml
```

如果 Deployment 已经存在，也可以导出线上真实对象：

```bash
kubectl get deployment nginx-deploy -o yaml
```

这适合排查当前真实配置、查看服务端默认值、确认线上实际状态。但它会包含 `creationTimestamp`、`generation`、`resourceVersion`、`uid`、`managedFields`、`status` 等自动生成信息，这些通常不应该直接复制进自己长期维护的声明式 YAML。

## 一个干净的 Deployment YAML

下面是一个相对干净的 Nginx Deployment。它声明 3 个副本，保留 10 个历史版本，使用 RollingUpdate 策略，Pod Template 中定义真正运行的容器。

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nginx-deploy
  namespace: default
  labels:
    app: nginx
spec:
  replicas: 3
  revisionHistoryLimit: 10
  selector:
    matchLabels:
      app: nginx
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 25%
      maxUnavailable: 25%
  template:
    metadata:
      labels:
        app: nginx
    spec:
      containers:
        - name: nginx
          image: nginx:1.27-alpine
          imagePullPolicy: IfNotPresent
      terminationGracePeriodSeconds: 30
```

`apiVersion: apps/v1` 表示 Deployment 属于 apps API Group 的 v1 版本，完整 API 路径属于 `/apis/apps/v1`。`kind: Deployment` 表示当前 YAML 创建的是 Deployment，而不是 Pod、Service、ReplicaSet 或 StatefulSet。

`metadata.labels` 描述的是 Deployment 对象自己，不要和 `spec.template.metadata.labels` 混淆。执行 `kubectl get deployment --show-labels` 看到的是 Deployment Label，执行 `kubectl get pod --show-labels` 看到的是 Pod Label，Deployment 自己的 Label 不会自动下发给 Pod。

## replicas

`spec.replicas: 3` 表示期望副本数为 3，也就是控制器最终希望维持 3 个匹配该 Deployment 的 Pod。如果当前匹配 Pod 少于 3 个就创建，多于 3 个就缩减，等于 3 个就保持。

```mermaid
flowchart TD
  A["replicas = 3"] --> B["当前匹配 Pod 数量"]
  B --> C{"数量 = 3 ?"}
  C -->|少于 3| D["创建 Pod"]
  C -->|等于 3| E["保持"]
  C -->|多于 3| F["缩减 Pod"]
```

## template

`spec.template` 本质就是 Pod Template。Deployment 后续创建 Pod 时，Pod 的 metadata、labels、containers、volumes、terminationGracePeriodSeconds 等都由这里定义。前面学习 Pod 并不是浪费，Deployment 只是把 Pod Spec 放进模板，再在外层增加控制器能力。

```mermaid
flowchart TD
  A["Deployment"] --> B["spec.template"]
  B --> C["Pod metadata"]
  B --> D["Pod spec"]
  D --> E["containers"]
  D --> F["volumes"]
  D --> G["restart / termination"]
  D --> H["其他 Pod 配置"]
```

Deployment 对 Java、Go、Nginx 没有本质区别，它只负责根据 Pod Template 管理实例。生产中不建议长期使用 `latest`，更推荐明确镜像版本，例如 `order-service:1.8.3`，或者使用不可变 digest。

Deployment Pod Template 中 `restartPolicy` 只能是 `Always`，不写时默认也是 `Always`，所以很多 Deployment YAML 中不会显式写 `restartPolicy: Always`。

## revisionHistoryLimit 和更新策略

`revisionHistoryLimit: 10` 用于控制保留多少个旧 ReplicaSet，这些旧 ReplicaSet 可以用于 Deployment Revision 和 Rollback。它不是完整保存 10 份镜像，而是保留 Deployment 更新历史需要的旧 ReplicaSet。

Deployment 常见策略有 `RollingUpdate` 和 `Recreate`。RollingUpdate 会逐步创建新 Pod、逐步淘汰旧 Pod；Recreate 会先让旧 Pod 退出，再创建新 Pod。Deployment 默认策略是 RollingUpdate。

`maxSurge` 表示滚动更新过程中允许实际 Pod 数量最多比期望副本数多多少。假设 `replicas=4`、`maxSurge=25%`，百分比向上取整，更新过程中最多可以临时达到 5 个 Pod。

```mermaid
flowchart LR
  A["期望副本 4"] --> B["maxSurge 25%"]
  B --> C["最多额外 1 个"]
  C --> D["更新过程中最多 5 个 Pod"]
```

`maxUnavailable` 表示更新期间允许最多有多少个期望副本暂时不可用。假设 `replicas=4`、`maxUnavailable=25%`，百分比向下取整，更新过程中至少尽量保持 3 个可用副本。可以用一句话记住：**maxSurge 是最多可以多出来多少，maxUnavailable 是最多可以少掉多少可用实例**。

Deployment 滚动更新时旧 Pod 被终止，同样会经过 Pod 的正常终止过程。Deployment 并不会绕过 PreStop、SIGTERM、Graceful Shutdown，它只是决定什么时候替换哪个 Pod。

## pod-template-hash

Deployment 创建出的 Pod 往往会多出 `pod-template-hash=xxxxxxxxxx`。这个 Label 是 Deployment Controller 自动添加的，目的之一是区分不同 PodTemplate 对应的 ReplicaSet。当 Pod Template 发生变化，例如 image、environment、labels、containers 等字段变化，可能导致新的 ReplicaSet 被创建，不同 ReplicaSet 会有不同的 `pod-template-hash`。不要手工修改这个 Label。

```bash
kubectl get deploy --show-labels
kubectl get rs --show-labels
kubectl get pod --show-labels
```

## 查看 Deployment 状态

`kubectl describe deployment nginx-deploy` 是生产排查 Deployment 时非常重要的命令，重点关注 Replicas、Selector、StrategyType、RollingUpdateStrategy、Pod Template、Conditions、OldReplicaSets、NewReplicaSet 和 Events。

```bash
kubectl describe deployment nginx-deploy
```

执行 `kubectl get deployment` 时常见字段：

| 字段 | 含义 |
| --- | --- |
| READY | 已经 Ready 的副本数 / 期望副本数 |
| UP-TO-DATE | 已经使用当前最新 Pod Template 的副本数 |
| AVAILABLE | 已经满足可用条件的副本数 |

稳定状态通常希望 READY、UP-TO-DATE、AVAILABLE 都达到期望副本数。`kubectl get deployment nginx-deploy -o yaml` 中的 `status.availableReplicas`、`status.readyReplicas`、`status.replicas`、`status.updatedReplicas`、`status.conditions` 属于当前实际状态，不是声明式配置。

```mermaid
flowchart LR
  A["spec.replicas = 3"] --> B["Deployment Controller"]
  C["status.readyReplicas = 2"] --> B
  B --> D["继续协调"]
  D --> E["最终趋向 3"]
```

## 实际 Java 服务示例

一个更接近实际 Java 服务的 Deployment 会包含标准 Label、明确副本、滚动更新策略、资源请求和限制、终止宽限期等基础结构。Probe、ConfigMap、Secret、Environment、Volume、Affinity、HPA、Service 等能力后续都可以继续围绕 `spec.template` 扩展。

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: order-service
  namespace: production
  labels:
    app.kubernetes.io/name: order-service
    app.kubernetes.io/component: backend
spec:
  replicas: 3
  revisionHistoryLimit: 10
  selector:
    matchLabels:
      app.kubernetes.io/name: order-service
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  template:
    metadata:
      labels:
        app.kubernetes.io/name: order-service
        app.kubernetes.io/component: backend
    spec:
      terminationGracePeriodSeconds: 45
      containers:
        - name: order-service
          image: registry.example.com/order-service:1.0.0
          ports:
            - containerPort: 8080
          resources:
            requests:
              cpu: 500m
              memory: 512Mi
            limits:
              cpu: "2"
              memory: 2Gi
```

## 常用命令

```bash
kubectl get deployment
kubectl get deploy
kubectl get rs
kubectl get pod
kubectl get deploy --show-labels
kubectl get rs --show-labels
kubectl get pod --show-labels
kubectl describe deployment nginx-deploy
kubectl get deployment nginx-deploy -o yaml
kubectl describe rs RS_NAME
kubectl describe pod POD_NAME
```

学习阶段可以用命令快速创建，生产和长期配置管理更推荐把 YAML 进入 Git，经过代码审查，再通过 `kubectl apply`、GitOps 或 Helm 进入集群，而不是把配置只保存在命令历史里。

## 可运行示例：3 副本 Nginx Deployment

下面这个示例创建一个 3 副本 Nginx Deployment，使用滚动更新策略，附带资源限制和标准的 Pod Template Label。它适合观察 Deployment、ReplicaSet、Pod 的层级关系、Label、`pod-template-hash` 和副本维持能力。

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nginx-deploy
  namespace: default
  labels:
    app: nginx
spec:
  replicas: 3
  revisionHistoryLimit: 10
  selector:
    matchLabels:
      app: nginx
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  template:
    metadata:
      labels:
        app: nginx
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

示例文件也放在 `docs/src/ops/container-orchestration/kubernetes/examples/nginx-deployment.yaml`，可以直接运行：

```bash
kubectl apply -f docs/src/ops/container-orchestration/kubernetes/examples/nginx-deployment.yaml
kubectl get deploy nginx-deploy
kubectl get rs
kubectl get pod -l app=nginx -o wide
kubectl get pod -l app=nginx --show-labels
```

观察控制关系：

```bash
POD=$(kubectl get pod -l app=nginx -o jsonpath='{.items[0].metadata.name}')
RS=$(kubectl get pod "$POD" -o jsonpath='{.metadata.ownerReferences[0].name}')
kubectl describe pod "$POD"
kubectl describe rs "$RS"
kubectl describe deployment nginx-deploy
```

验证副本自愈：

```bash
kubectl delete pod "$POD"
kubectl get pod -l app=nginx -w
```

删除其中一个 Pod 后，ReplicaSet 会发现实际匹配副本少于 3 个，并重新创建一个新 Pod。

清理示例：

```bash
kubectl delete -f docs/src/ops/container-orchestration/kubernetes/examples/nginx-deployment.yaml
```

## 常见错误

| 错误 | 正确理解 |
| --- | --- |
| 把 Deployment 当成更复杂的 Pod | Deployment 是 Controller，真正运行容器的是 Pod |
| 认为 Deployment selector 是为了找 RS | selector 的核心语义是目标 Pod 标签集合 |
| 直接修改 Pod 解决 Deployment 配置问题 | 长期配置应该修改 Deployment Pod Template |
| 把服务器生成字段复制回 YAML | 自己维护的 YAML 应尽量只保存期望状态 |
| 手工修改 `pod-template-hash` | 它是 Deployment 自动管理的版本归属标签 |

## 总结

Pod 真正运行容器，ReplicaSet 维持 Pod 副本数量，Deployment 在 ReplicaSet 之上管理应用发布。`spec.template` 是 Pod 的创建模板，`spec.selector` 是 Deployment 的目标 Pod 标签集合，`spec` 是期望状态，`status` 是当前实际状态。扩容、缩容、滚动更新、回滚、暂停和恢复，本质上都在修改 Deployment 的期望状态，再由 Deployment Controller 协调 ReplicaSet 和 Pod，让实际运行状态逐步达到新的目标。

参考资料：[Deployments](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/)、[kubectl create deployment](https://kubernetes.io/docs/reference/kubectl/generated/kubectl_create/kubectl_create_deployment/)、[ReplicaSet](https://kubernetes.io/docs/concepts/workloads/controllers/replicaset/)、[Owners and Dependents](https://kubernetes.io/docs/concepts/overview/working-with-objects/owners-dependents/)
