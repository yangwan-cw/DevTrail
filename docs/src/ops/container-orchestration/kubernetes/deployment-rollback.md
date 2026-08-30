---
title: K8s-Deployment 回滚
---

# K8s-Deployment 回滚

这一篇只聚焦 Deployment 的回滚能力。默认已经理解 Deployment、ReplicaSet、Pod 和滚动更新，所以这里重点理解 Revision 到底是什么，为什么错误镜像会让 Rollout 卡住，如何查看历史版本，如何回滚到上一个版本或指定 Revision，回滚时 ReplicaSet 如何变化，以及 `revisionHistoryLimit` 为什么会直接影响能否回滚。

## Deployment 为什么能够回滚

Deployment 每次发生新的 Rollout，本质上都会产生一份新的 Pod Template。例如 Revision 1 是 `nginx:1.27-alpine`，Revision 2 是 `nginx:1.28-alpine`，Revision 3 是 `nginx:bad-version`。Deployment 会利用不同 ReplicaSet 保存这些历史 Pod Template，只要历史 ReplicaSet 还被保留，旧 Pod Template 就还存在，Deployment 就可以重新使用旧版本配置完成回滚。

```mermaid
flowchart TD
  A["Deployment nginx-deploy"] --> B["Revision 1"]
  B --> B1["ReplicaSet A"]
  B1 --> B2["nginx:1.27"]
  A --> C["Revision 2"]
  C --> C1["ReplicaSet B"]
  C1 --> C2["nginx:1.28"]
  A --> D["Revision 3"]
  D --> D1["ReplicaSet C"]
  D1 --> D2["nginx:bad-version"]
```

Revision 不是 Deployment 任意修改都会产生。只有 `.spec.template` 发生变化并触发新的 Rollout 时，才会形成新的 Deployment Revision。修改 `spec.replicas` 是扩缩容，不会生成新 Revision；修改 Deployment 自己的 `metadata.labels` 也不会生成新的 Pod Template Revision。更准确地说，Revision 是 Deployment 的 Pod Template 发布历史。

## 准备一个可回滚的 Deployment

先创建 3 副本 Deployment，并保留 10 个历史版本。这个示例用 `maxUnavailable: 0`，所以坏版本发布时旧 Pod 会尽量继续保持可用。

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nginx-rollback
  namespace: default
spec:
  replicas: 3
  revisionHistoryLimit: 10
  selector:
    matchLabels:
      app: nginx-rollback
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  template:
    metadata:
      labels:
        app: nginx-rollback
    spec:
      containers:
        - name: nginx
          image: nginx:1.27-alpine
          ports:
            - name: http
              containerPort: 80
```

创建并等待完成：

```bash
kubectl apply -f nginx-rollback.yaml
kubectl rollout status deployment/nginx-rollback
kubectl get deployment nginx-rollback
```

## 发布正常版本和错误版本

先发布第二个正常版本：

```bash
kubectl annotate deployment/nginx-rollback \
  kubernetes.io/change-cause="upgrade nginx to 1.28-alpine" \
  --overwrite

kubectl set image deployment/nginx-rollback nginx=nginx:1.28-alpine
kubectl rollout status deployment/nginx-rollback
```

再故意发布一个错误镜像，稳定复现故障：

```bash
kubectl annotate deployment/nginx-rollback \
  kubernetes.io/change-cause="bad release nginx missing tag" \
  --overwrite

kubectl set image deployment/nginx-rollback nginx=nginx:this-tag-does-not-exist
kubectl rollout status deployment/nginx-rollback
```

新 Pod 会因为镜像不存在进入 `ImagePullBackOff`，Rollout 可能一直等待。但如果策略是 `maxUnavailable: 0`，旧版本 Pod 仍可能继续保持可用。此时 `READY=3/3` 不代表发布成功，因为 `UP-TO-DATE` 可能不是 3，新 Pod 也可能没有 Ready。

```mermaid
flowchart TD
  A["旧版本 3 个 Ready"] --> B["发布坏版本"]
  B --> C["新 RS 创建 1 个 Pod"]
  C --> D["ImagePullBackOff"]
  D --> E["旧版本继续保留"]
  E --> F["Rollout 卡住但业务可能仍可用"]
```

## 查看历史版本

查看 Deployment 历史：

```bash
kubectl rollout history deployment/nginx-rollback
```

如果没有主动记录发布原因，`CHANGE-CAUSE` 会显示 `<none>`，实际排障时很不友好。旧教程经常使用 `--record`，但它已经是废弃用法，现在更推荐维护 `kubernetes.io/change-cause` Annotation。

查看指定 Revision 的内容：

```bash
kubectl rollout history deployment/nginx-rollback --revision=1
kubectl rollout history deployment/nginx-rollback --revision=2
kubectl rollout history deployment/nginx-rollback --revision=3
```

不要看到 Revision 2 就直接回滚，应该先确认这个 Revision 到底是什么镜像、什么 Pod Template。生产操作应该知道“我要退到哪个版本”，而不是“先退一个看看”。

```mermaid
flowchart TD
  A["发现新版本异常"] --> B["kubectl rollout history"]
  B --> C["确认 Revision 列表"]
  C --> D["kubectl rollout history --revision=N"]
  D --> E["确认镜像 / Pod Template"]
  E --> F["kubectl rollout undo --to-revision=N"]
  F --> G["kubectl rollout status"]
  G --> H["验证 Pod / Service / 业务"]
```

## 回滚到上一个版本或指定 Revision

回滚到上一个 Revision：

```bash
kubectl rollout undo deployment/nginx-rollback
kubectl rollout status deployment/nginx-rollback
```

生产环境更推荐明确指定目标版本：

```bash
kubectl rollout undo deployment/nginx-rollback --to-revision=2
kubectl rollout status deployment/nginx-rollback --timeout=5m
```

`kubectl rollout undo` 只表示 API Server 接受了回滚操作，不代表线上已经恢复，所以必须继续等待 `rollout status` 并做业务验证。

## 回滚本质上恢复什么

Deployment 回滚主要恢复的是 Pod Template，不是把整个 Deployment 对象完整恢复到历史时间点。比如当前 `replicas` 已经扩到 5，而 Revision 2 当时是 3 个副本，执行 `rollout undo --to-revision=2` 主要恢复 Revision 2 对应的 Pod Template，不会因为 Revision 2 当时是 3 个副本就自动把现在的 `replicas: 5` 回滚成 3，因为扩缩容本身不会形成新的 Deployment Revision。

可以随历史版本恢复的通常是 Pod Template 内的内容，例如 Container Image、Environment、Command、Args、Pod Labels、Pod Annotations、Probe、Resource、Volume Mount。Deployment 外层其他字段不应该简单理解为都会时间倒流。

## 回滚时 ReplicaSet 如何变化

假设 Revision 2 对应稳定 RS-B，Revision 3 对应错误 RS-C。执行 `rollout undo --to-revision=2` 后，Deployment 会重新把目标 Pod Template 切换为 Revision 2 的模板，然后 Controller 重新协调 ReplicaSet：扩容稳定版本 ReplicaSet，缩容错误版本 ReplicaSet。回滚过程本身仍然是一次 Rollout，不是瞬间切换。

```mermaid
flowchart TD
  A["当前错误版本 RS-C"] --> B["执行 rollout undo"]
  B --> C["Deployment Template 恢复为稳定版本"]
  C --> D["重新扩容稳定版本 ReplicaSet RS-B"]
  D --> E["逐步缩容错误 ReplicaSet RS-C"]
  E --> F["稳定版本达到期望副本数"]
  F --> G["错误版本副本数降到 0"]
```

回滚同样遵守 RollingUpdate 策略，不会一次性杀光坏版本或瞬间启动旧版本。可以用多个终端观察：

```bash
kubectl get deployment nginx-rollback -w
kubectl get rs -l app=nginx-rollback -w
kubectl get pod -l app=nginx-rollback -w
kubectl rollout undo deployment/nginx-rollback --to-revision=2
kubectl rollout status deployment/nginx-rollback
```

回滚完成后，错误 ReplicaSet 可能仍然保留，只是 `DESIRED=0`，等待历史清理策略处理。

## 回滚后验证

不要只看 `successfully rolled out`。它只代表 Kubernetes 层面的 Rollout 成功，不代表业务一定恢复。完整验证应该包括 Pod、ReplicaSet、Deployment、Service Endpoint、业务健康检查、核心接口、监控、日志和错误率。

```mermaid
flowchart TD
  A["kubectl rollout undo"] --> B["kubectl rollout status"]
  B --> C["Pod Ready"]
  C --> D["ReplicaSet 副本正确"]
  D --> E["Service Endpoint 正常"]
  E --> F["业务 Health Check"]
  F --> G["核心接口验证"]
  G --> H["监控 / 日志 / 错误率确认"]
```

常用验证命令：

```bash
kubectl get deployment nginx-rollback
kubectl get rs -l app=nginx-rollback
kubectl get pod -l app=nginx-rollback -o wide
kubectl get pod \
  -l app=nginx-rollback \
  -o custom-columns=NAME:.metadata.name,IMAGE:.spec.containers[0].image,READY:.status.containerStatuses[0].ready
kubectl get deployment nginx-rollback \
  -o jsonpath='{.spec.template.spec.containers[*].image}'
```

如果有 Service，还应该查看 EndpointSlice：

```bash
kubectl get endpointslice -l kubernetes.io/service-name=nginx-rollback -o yaml
```

## revisionHistoryLimit

Deployment 的历史配置存储在它管理的 ReplicaSet 中，ReplicaSet 不只是副本控制器，也承担了 Deployment 历史 Pod Template 的载体作用。

```mermaid
flowchart TD
  A["Deployment Revision History"] --> B["RS Revision 1"]
  A --> C["RS Revision 2"]
  A --> D["RS Revision 3"]
  B --> B1["PodTemplate v1"]
  C --> C1["PodTemplate v2"]
  D --> D1["PodTemplate v3"]
```

`revisionHistoryLimit: 10` 表示保留多少个旧 ReplicaSet 用于 Deployment Rollback。它不是“任意时刻最多只能看到 10 个 RS”的严格实时限制，历史清理通常发生在 Deployment 达到完整状态以后。如果 Deployment 一直 Rollout Failed、CrashLoopBackOff 或不断连续发布，可能暂时看到超过配置限制的 ReplicaSet。

如果 `revisionHistoryLimit: 0`，旧 ReplicaSet 在满足清理条件后会被删除，历史 Pod Template 不存在后，Deployment 也就失去了使用 `kubectl rollout undo` 回到旧 Revision 的能力。如果需要 Kubernetes 原生回滚能力，不要把它设置为 0。历史 ReplicaSet 虽然副本数通常为 0，不运行实际 Pod，但仍会占用 etcd 中的资源对象存储，所以也不是无限保留越多越好。

## Revision 不是 Git，也不是 Helm Revision

Deployment Revision 只是 Kubernetes 运行时的一段历史，不是完整配置版本管理系统。真正的配置源仍然应该是 Git、Helm、Kustomize、GitOps 或发布平台数据库。

```mermaid
flowchart LR
  A["Git Commit"] --> B["Build Image"]
  B --> C["CI/CD"]
  C --> D["Deployment Revision"]
  D --> E["Kubernetes Runtime"]
```

如果使用 Argo CD、Flux 等 GitOps Controller，而 Git 中当前声明仍然是坏版本，手工 `kubectl rollout undo` 后，GitOps 可能再次把坏版本同步回来。这种系统中真正的回滚应该是 Git Revert 后 GitOps Sync，或者使用平台提供的标准 Rollback 流程。

如果 Deployment 由 Helm 管理，`kubectl rollout undo` 只改变 Kubernetes Deployment 的 Pod Template；Helm 还有自己的 Release Revision 和 `helm rollback`。Deployment Revision 不等于 Helm Revision，生产环境必须知道谁才是配置 Source of Truth。

查看当前 Deployment Revision：

```bash
kubectl get deployment nginx-rollback \
  -o jsonpath='{.metadata.annotations.deployment\.kubernetes\.io/revision}'
```

查看 ReplicaSet Revision：

```bash
kubectl get rs \
  -o custom-columns=NAME:.metadata.name,REVISION:.metadata.annotations.deployment\\.kubernetes\\.io/revision,DESIRED:.spec.replicas
```

回滚到旧模板后，Revision 编号不一定回到旧数字。回滚本身也是一次 Deployment 变更，Revision 数字应该理解为发布演进顺序，而不是应用版本号。

## 生产回滚流程

一个更生产化的回滚流程可以是：暂停继续发布，确认当前 Deployment 状态，查看 rollout history，查看目标 Revision，确认镜像版本，执行 `rollout undo --to-revision`，等待 `rollout status`，检查 Pod、Endpoint、核心接口、错误率和日志，最后记录回滚原因。

```bash
kubectl rollout history deployment/order-service
kubectl rollout history deployment/order-service --revision=22
kubectl rollout undo deployment/order-service --to-revision=22
kubectl rollout status deployment/order-service --timeout=5m
kubectl get pod -l app=order-service -o wide
kubectl get rs -l app=order-service
kubectl get deployment order-service
kubectl get endpointslice -l kubernetes.io/service-name=order-service -o yaml
kubectl logs -l app=order-service --prefix
```

Deployment 回滚无法自动撤销数据库、消息、外部系统状态和已经产生的业务数据。比如 v2 发布时执行数据库 Migration 删除旧字段，再回滚到仍依赖旧字段的 v1，即使 Pod Template 成功回滚，业务仍可能启动失败。真正可回滚的发布需要向后兼容数据库迁移，例如先加字段、新旧版本共存、应用切换、最后再清理旧字段。

## 可运行示例：发布坏版本后回滚

下面这个示例创建 `nginx-rollback` Deployment，初始镜像是 `nginx:1.27-alpine`，保留 10 个历史版本，使用 `maxSurge: 1`、`maxUnavailable: 0`。

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nginx-rollback
  namespace: default
  labels:
    app: nginx-rollback
spec:
  replicas: 3
  revisionHistoryLimit: 10
  selector:
    matchLabels:
      app: nginx-rollback
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  template:
    metadata:
      labels:
        app: nginx-rollback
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

示例文件也放在 `docs/src/ops/container-orchestration/kubernetes/examples/nginx-rollback.yaml`，可以直接运行：

```bash
kubectl apply -f docs/src/ops/container-orchestration/kubernetes/examples/nginx-rollback.yaml
kubectl rollout status deployment/nginx-rollback
```

发布正常版本：

```bash
kubectl annotate deployment/nginx-rollback kubernetes.io/change-cause="upgrade nginx to 1.28-alpine" --overwrite
kubectl set image deployment/nginx-rollback nginx=nginx:1.28-alpine
kubectl rollout status deployment/nginx-rollback --timeout=5m
kubectl rollout history deployment/nginx-rollback
```

发布坏版本：

```bash
kubectl annotate deployment/nginx-rollback kubernetes.io/change-cause="bad release missing image tag" --overwrite
kubectl set image deployment/nginx-rollback nginx=nginx:this-tag-does-not-exist
kubectl rollout status deployment/nginx-rollback --timeout=1m
kubectl get deployment nginx-rollback
kubectl get rs -l app=nginx-rollback
kubectl get pod -l app=nginx-rollback
```

查看历史并回滚：

```bash
kubectl rollout history deployment/nginx-rollback
kubectl rollout history deployment/nginx-rollback --revision=2
kubectl rollout undo deployment/nginx-rollback --to-revision=2
kubectl rollout status deployment/nginx-rollback --timeout=5m
```

确认回滚结果：

```bash
kubectl get deployment nginx-rollback
kubectl get rs -l app=nginx-rollback
kubectl get pod \
  -l app=nginx-rollback \
  -o custom-columns=NAME:.metadata.name,IMAGE:.spec.containers[0].image,READY:.status.containerStatuses[0].ready
```

清理示例：

```bash
kubectl delete -f docs/src/ops/container-orchestration/kubernetes/examples/nginx-rollback.yaml
```

## 常见错误

| 错误 | 正确理解 |
| --- | --- |
| Rollout 卡住就等它自己恢复 | 如果镜像 Tag 明确错误，应该修复或回滚 |
| 看到 `READY=3/3` 就认为发布成功 | 还要看 UP-TO-DATE、AVAILABLE、Pod 状态和 rollout status |
| 直接回滚，不看 Revision 内容 | 先 `history --revision=N` 确认目标版本 |
| 把 rollback 当成完整 Deployment 配置恢复 | undo 主要恢复 Pod Template，不是整对象快照 |
| `revisionHistoryLimit=0` 还期待原生回滚 | 旧 RS 被清理后历史模板就不存在 |
| 继续使用 `--record` 作为新方案 | 推荐维护 `kubernetes.io/change-cause` 或发布平台元信息 |
| 回滚完成后不做业务验证 | Kubernetes Rollout 成功不等于业务完全恢复 |

## 总结

Deployment Revision 是 Pod Template 发布历史，历史配置保存在 Deployment 管理的 ReplicaSet 中。`kubectl rollout history` 用于查看历史版本，`--revision=N` 用于查看指定 Revision，`kubectl rollout undo` 可以回到上一个历史 Pod Template，`--to-revision=N` 可以明确回到指定历史版本，`revisionHistoryLimit` 控制保留多少旧 ReplicaSet。Deployment 回滚不是把整个系统恢复到过去某个时间点，它主要恢复 Pod Template；数据库、消息、外部系统状态和已经产生的业务数据不会因为 `kubectl rollout undo` 自动回退。

参考资料：[Deployments](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/)、[Update a Deployment Without Downtime](https://kubernetes.io/docs/tasks/run-application/update-deployment-rolling/)、[kubectl rollout history](https://kubernetes.io/docs/reference/kubectl/generated/kubectl_rollout/kubectl_rollout_history/)、[kubectl rollout undo](https://kubernetes.io/docs/reference/kubectl/generated/kubectl_rollout/kubectl_rollout_undo/)、[Well-Known Labels, Annotations and Taints](https://kubernetes.io/docs/reference/labels-annotations-taints/)
