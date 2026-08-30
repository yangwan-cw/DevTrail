---
title: K8s-标签
---

# K8s-标签

在学习 Deployment、ReplicaSet、Service 等控制器之前，必须真正理解 Kubernetes 的 Label 与 Selector。Label 并不只是给资源加备注，它承担着资源分组、筛选和关联能力；后续很多控制器都会通过 Selector 找到自己需要管理的 Pod，所以 Label 与 Selector 可以看作 Kubernetes 控制器体系中最基础的关联机制之一。

## 为什么大量使用 Label

传统系统中，如果两个对象存在关系，常见做法是在对象 A 中保存对象 B 的 ID，这种方式直接但绑定很强。Kubernetes 更倾向于使用 Label 和 Selector 建立动态集合关系。Selector 不是保存某个固定 Pod ID，而是在描述“我要找到所有满足这些标签条件的资源”，所以控制器面对的是资源集合，而不是某一个固定对象。

```mermaid
flowchart LR
  A["资源对象"] --> B["Label"]
  C["控制器 / Service / kubectl"] --> D["Selector"]
  D --> E{"匹配 Label"}
  B --> E
  E --> F["得到资源集合"]
```

Label 的价值在于适应动态环境：Pod 会删除、重建，Pod IP 会变化，Pod Name 会变化，副本数量会变化，版本会滚动更新；只要新的对象仍然满足正确的 Label 规则，控制器和 Service 就能重新找到它。

## Label 本质是什么

Label 是附加在 Kubernetes 对象上的 Key/Value，例如：

```yaml
metadata:
  labels:
    app: nginx
    environment: production
    version: v1
    tier: frontend
```

一个资源可以拥有多个 Label，同一个 Label 也可以同时存在于大量资源上。因此 Label 不保证唯一性，这恰恰是 Selector 可以进行集合筛选的基础。

```mermaid
flowchart TD
  A["Pod nginx-01"]
  A --> B["app=nginx"]
  A --> C["environment=production"]
  A --> D["version=v1"]
  A --> E["tier=frontend"]
```

Label 适合保存需要被查询、需要被选择、需要参与资源分组的信息。常见维度包括：

| Label | 含义 |
| --- | --- |
| `app` | 应用名称 |
| `environment` | `dev` / `test` / `production` |
| `version` | 应用版本 |
| `tier` | `frontend` / `backend` |
| `role` | `master` / `replica` |
| `release` | `stable` / `canary` |
| `team` | 所属团队 |

## Label 与 Annotation

如果信息只是用于描述构建信息、Git Commit、负责人说明、长文本、监控说明、外部系统 ID，并且不需要通过它选择资源，通常更适合放在 `metadata.annotations`。简单理解：**Label 给机器筛选，Annotation 给系统或人员记录附加信息**。不要为了保存大量描述信息而无限增加 Label。

## Pod 和 Deployment 中的 Label 位置

普通 Pod 的 `metadata.labels` 就是 Pod 自己的 Label。

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: nginx-po
  labels:
    app: nginx
    type: web
    version: v1
spec:
  containers:
    - name: nginx
      image: nginx:1.27-alpine
```

Deployment 里会同时看到 `metadata.labels` 和 `spec.template.metadata.labels`，它们不是一回事。`metadata.labels` 描述 Deployment 对象本身，`spec.template.metadata.labels` 描述将来由模板创建出来的 Pod。

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nginx
  labels:
    app: nginx-controller
spec:
  selector:
    matchLabels:
      app: nginx
  template:
    metadata:
      labels:
        app: nginx
    spec:
      containers:
        - name: nginx
          image: nginx:1.27-alpine
```

执行 `kubectl label deployment nginx team=backend` 修改的是 Deployment 对象自己的 `metadata.labels`，并不会自动给 Deployment 创建的 Pod 增加 `team=backend`。如果目标是未来创建出来的 Pod 都带这个 Label，应该修改 `spec.template.metadata.labels`。

## Deployment Selector 匹配谁

Deployment 的 `spec.selector.matchLabels` 匹配的是 Pod 集合。Deployment 与 ReplicaSet 之间还存在 ownerReferences 这样的所有权关系，ReplicaSet 再负责维持 Pod 副本。不能简单理解成 Deployment Selector 是去找 ReplicaSet；更准确的是 Deployment 管理 ReplicaSet，ReplicaSet 通过 Selector 维持目标 Pod 集合。

```mermaid
flowchart TD
  A["Deployment"]
  A -->|"ownerReferences / Controller Ownership"| B["ReplicaSet"]
  B -->|"Selector 匹配"| C["Pod 1"]
  B -->|"Selector 匹配"| D["Pod 2"]
  B -->|"Selector 匹配"| E["Pod 3"]
  A -. "Deployment selector targets Pods" .-> C
  A -. "Deployment selector targets Pods" .-> D
  A -. "Deployment selector targets Pods" .-> E
```

Deployment 的 selector 必须和 Pod Template Label 匹配。例如 selector 是 `app=nginx`，template 里也必须包含 `app=nginx`。如果 selector 是 `app=nginx`，但模板不断创建 `app=apache` 的 Pod，控制器就会面临“我要管理 nginx，但我一直创建 apache”的矛盾，所以 Kubernetes 会拒绝这种配置。

在 `apps/v1` Deployment 中，`.spec.selector` 创建后是不可修改的重要字段。Label 设计不是完全随意的，尤其是用于 Deployment、ReplicaSet、Service 这类控制器选择关系时，需要提前规划。

## kubectl 管理 Label

临时给 Pod 增加 Label：

```bash
kubectl label pod nginx-po owner=xiaoliu
kubectl get pod nginx-po --show-labels
```

修改已有 Label 需要 `--overwrite`：

```bash
kubectl label pod nginx-po owner=wolfcode --overwrite
```

删除 Label 时，在 key 后面加 `-`：

```bash
kubectl label pod nginx-po owner-
```

批量给资源增加 Label 可以结合 Selector：

```bash
kubectl label pods -l app=nginx tier=frontend
```

查看 Label：

```bash
kubectl get pod --show-labels
kubectl get pod -L app
kubectl get pod -L app,version,environment
kubectl get pod -A --show-labels
kubectl get pod -n kube-system --show-labels
```

`--show-labels` 会显示所有 Label，但 Label 很多时输出会比较乱；`-L app,version,environment` 会把指定 Label 变成单独的列，生产排查时通常更清晰。

## Selector 基本语法

Selector 主要分为 Equality-based 和 Set-based，也就是等值选择和集合选择。等值选择中，`=` 和 `==` 都表示相等，`!=` 表示不相等。

```bash
kubectl get pod -l app=nginx
kubectl get pod -l 'app==nginx'
kubectl get pod -l 'environment!=production'
```

需要特别注意，`!=` 还会匹配没有这个 Label 的资源。例如 `environment!=production` 会匹配 `environment=test` 的 Pod，也会匹配完全没有 `environment` Label 的 Pod。如果必须要求 Key 存在，可以写成：

```bash
kubectl get pod -l 'environment,environment!=production'
```

多个条件之间是 AND，不是 OR：

```bash
kubectl get pod -l 'app=nginx,environment=production'
```

```mermaid
flowchart TD
  A["Pod"] --> B{"app=nginx?"}
  B -->|否| E["不匹配"]
  B -->|是| C{"environment=production?"}
  C -->|否| E
  C -->|是| D["匹配"]
```

集合选择中，`in` 表示一个 Key 对多个 Value 做集合匹配：

```bash
kubectl get pod -l 'version in (v1,v2,v3)'
```

```mermaid
flowchart TD
  A["Pod.version"] --> B{"v1 / v2 / v3 ?"}
  B -->|v1| C["匹配"]
  B -->|v2| C
  B -->|v3| C
  B -->|其他| D["不匹配"]
```

`notin` 表示不在集合中，同样会匹配没有该 Label 的资源：

```bash
kubectl get pod -l 'environment notin (dev,test)'
kubectl get pod -l 'environment,environment notin (dev,test)'
```

`exists` 只判断 Key 是否存在，命令行里直接写 key 即可；DoesNotExist 可以用 `!key`，建议加引号避免 Shell 处理特殊字符。

```bash
kubectl get pod -l environment
kubectl get pod -l '!environment'
```

混合条件依然全部是 AND：

```bash
kubectl get pod -l 'app=nginx,version in (v1,v2),environment!=dev'
```

## YAML 中的 matchLabels 和 matchExpressions

Deployment、ReplicaSet、DaemonSet、Job 等资源中经常看到 `matchLabels`。它等价于多个等值条件 AND。

```yaml
selector:
  matchLabels:
    app: nginx
    environment: production
```

复杂条件使用 `matchExpressions`，常用 operator 包括 `In`、`NotIn`、`Exists`、`DoesNotExist`。

```yaml
selector:
  matchExpressions:
    - key: environment
      operator: In
      values:
        - production
        - qa
    - key: tier
      operator: NotIn
      values:
        - frontend
```

`matchLabels` 和 `matchExpressions` 可以同时存在，所有条件依然是 AND。

```yaml
selector:
  matchLabels:
    app: nginx
  matchExpressions:
    - key: environment
      operator: In
      values:
        - production
        - qa
    - key: tier
      operator: Exists
```

## 完整 Deployment Selector 示例

下面这个 Deployment 的 Pod 有 `app=nginx`、`environment=production`、`version=v1` 三个 Label，而 Deployment selector 只需要 `app=nginx` 和 `environment=production` 就可以匹配。Selector 不要求 Pod 只能拥有这些 Label，Pod 完全可以拥有额外 Label。

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nginx
spec:
  replicas: 3
  selector:
    matchLabels:
      app: nginx
      environment: production
  template:
    metadata:
      labels:
        app: nginx
        environment: production
        version: v1
    spec:
      containers:
        - name: nginx
          image: nginx:1.27-alpine
```

Selector 过宽非常危险。例如只用 `app=nginx`，如果同一个 Namespace 还有其他 `app=nginx` 的 Pod，就可能产生管理范围冲突。生产环境 Label 设计不能只有一个维度，更合理的是同时使用 `app`、`environment`、`component`、`instance` 等维度。

## 不要随便改控制器管理的 Pod Label

假设 ReplicaSet 的 Selector 是 `app=nginx`，某个 Pod 也有 `app=nginx`。如果你手工把这个 Pod 改成 `app=apache`，它可能不再匹配 ReplicaSet 的 Selector。ReplicaSet 发现当前符合 Selector 的 Pod 少了一个，就可能再创建一个新的 `app=nginx` Pod。

```mermaid
flowchart TD
  A["ReplicaSet replicas=3"] --> B["3 个 app=nginx Pod"]
  B --> C["人工把 Pod A 改成 app=apache"]
  C --> D["Selector 只剩 2 个匹配 Pod"]
  D --> E["ReplicaSet 再创建 1 个 app=nginx Pod"]
```

手工给 Deployment 管理的 Pod 增加 Label 也可能会丢失。因为 Deployment 发生滚动更新、Pod 被删除、Pod 故障重建、扩缩容时，新 Pod 是根据 `spec.template` 重新创建的。如果模板里没有这个 Label，新 Pod 就不会有它。长期配置应该写进 `spec.template.metadata.labels`。

## Service 也依赖 Selector

Service Selector 用于找到目标 Pod。Service 不需要保存固定 Pod IP，Pod 即使不断重建，Name、IP、UID 都变化，只要 Label 仍然满足 Service 的 selector，Service 就能找到新的后端。

```yaml
apiVersion: v1
kind: Service
metadata:
  name: nginx
spec:
  selector:
    app: nginx
  ports:
    - port: 80
      targetPort: 80
```

```mermaid
flowchart TD
  A["Service selector app=nginx"]
  A --> B["Pod A app=nginx"]
  A --> C["Pod B app=nginx"]
  A --> D["Pod C app=nginx"]
  E["Pod X app=redis"]
  A -. "不匹配" .-> E
```

Label 让控制器面对的是集合。例如 `app=order,environment=production` 可能同时匹配多个 Pod，ReplicaSet 关心的是当前匹配 Pod 数量是否等于 `replicas`，少了就创建，多了就删除，正好就保持。

```mermaid
flowchart TD
  A["ReplicaSet"] --> B["Selector: app=order"]
  B --> C["当前匹配 Pod 数量"]
  C --> D{"是否等于 replicas=3?"}
  D -->|少于 3| E["创建 Pod"]
  D -->|多于 3| F["删除 Pod"]
  D -->|等于 3| G["保持"]
```

## Label 与资源调度

Node 同样可以拥有 Label，Pod 可以通过 `nodeSelector` 或 Node Affinity 选择特定 Node。

```bash
kubectl label node worker01 disktype=ssd
kubectl get node --show-labels
```

```yaml
spec:
  nodeSelector:
    disktype: ssd
```

Label 的底层思想非常统一：给对象打属性，再通过条件选择对象。

## 推荐 Label 规范

生产环境最好形成统一标准，不要随意出现 `a=x`、`b=y`、`aaa=111`、`test=1` 这类难以维护的 Label。Kubernetes 官方推荐 `app.kubernetes.io/*` 这一组通用 Label，在企业环境中适合统一 Helm、GitOps、监控、日志、成本分析和资源查询。

```yaml
labels:
  app.kubernetes.io/name: order-service
  app.kubernetes.io/instance: order-service-prod
  app.kubernetes.io/version: "2.1.0"
  app.kubernetes.io/component: backend
  app.kubernetes.io/part-of: ecommerce
  app.kubernetes.io/managed-by: helm
```

Label Key 可以是 `name`，也可以是 `prefix/name`，其中 prefix 通常应该是 DNS Subdomain。企业自定义可以使用 `platform.example.com/team`、`platform.example.com/environment` 这类形式。`kubernetes.io/` 和 `k8s.io/` 前缀由 Kubernetes 核心组件保留使用。

Label Value 不适合保存复杂内容，不要把长 Git Commit Message、JSON、几十行配置、用户备注、URL 参数放到 Label。Label 应保持短、稳定、可查询、有明确分类含义，复杂描述放 Annotation 更合理。

## 常用命令速查

```bash
kubectl get pod --show-labels
kubectl get pod -L app,version
kubectl label pod nginx-po owner=wolfcode
kubectl label pod nginx-po owner=xiaoliu --overwrite
kubectl label pod nginx-po owner-
kubectl get pod -l app=nginx
kubectl get pod -l 'app=nginx,environment=production'
kubectl get pod -l 'version in (v1,v2)'
kubectl get pod -l 'version notin (v3,v4)'
kubectl get pod -l environment
kubectl get pod -l '!environment'
```

## 可运行实验：Label Selector 查询

下面准备三个 Pod：`nginx-v1`、`nginx-v2`、`nginx-test`。它们都属于 `app=nginx`，但环境和版本不同，适合练习等值选择、集合选择、多条件 AND 和不等于查询。

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: nginx-v1
  namespace: default
  labels:
    app: nginx
    environment: production
    version: v1
spec:
  containers:
    - name: nginx
      image: nginx:1.27-alpine
      resources:
        requests:
          cpu: 25m
          memory: 32Mi
        limits:
          cpu: 100m
          memory: 64Mi
---
apiVersion: v1
kind: Pod
metadata:
  name: nginx-v2
  namespace: default
  labels:
    app: nginx
    environment: production
    version: v2
spec:
  containers:
    - name: nginx
      image: nginx:1.27-alpine
      resources:
        requests:
          cpu: 25m
          memory: 32Mi
        limits:
          cpu: 100m
          memory: 64Mi
---
apiVersion: v1
kind: Pod
metadata:
  name: nginx-test
  namespace: default
  labels:
    app: nginx
    environment: test
    version: v2
spec:
  containers:
    - name: nginx
      image: nginx:1.27-alpine
      resources:
        requests:
          cpu: 25m
          memory: 32Mi
        limits:
          cpu: 100m
          memory: 64Mi
```

示例文件也放在 `docs/src/ops/container-orchestration/kubernetes/examples/label-selector-demo.yaml`，可以直接运行：

```bash
kubectl apply -f docs/src/ops/container-orchestration/kubernetes/examples/label-selector-demo.yaml
kubectl get pod --show-labels
kubectl get pod -L app,environment,version
```

查询 `production`：

```bash
kubectl get pod -l environment=production
```

查询 `production + v2`：

```bash
kubectl get pod -l 'environment=production,version=v2'
```

查询多个版本：

```bash
kubectl get pod -l 'version in (v1,v2)'
```

排除 `test`：

```bash
kubectl get pod -l 'environment!=test'
kubectl get pod -l 'environment,environment!=test'
```

清理示例：

```bash
kubectl delete -f docs/src/ops/container-orchestration/kubernetes/examples/label-selector-demo.yaml
```

## 常见错误

| 错误 | 正确理解 |
| --- | --- |
| 把 Label 当成唯一 ID | Label 是多对象分组机制 |
| 认为 Deployment `metadata.labels` 就是 Pod Label | Pod Label 来自 `spec.template.metadata.labels` |
| 认为多个 Selector 条件是 OR | 多个条件是 AND |
| 认为 `!=` 只匹配存在但不同 | `!=` 也匹配没有该 Label 的资源 |
| 随便改控制器依赖的关键 Label | 可能导致控制器重新创建 Pod |
| 只在运行 Pod 上打长期 Label | Pod 重建后可能丢失，应写入 Pod Template |

## 排查思路

如果出现 Service 没有后端、Deployment Pod 数量异常、ReplicaSet 创建了额外 Pod、Pod 没有被某个控制器识别，第一时间检查 Label、Selector 和 OwnerReference。

```bash
kubectl get pod --show-labels
kubectl get deployment NAME -o yaml
kubectl get rs NAME -o yaml
kubectl get pod POD_NAME -o jsonpath='{.metadata.ownerReferences}'
kubectl describe pod POD_NAME
kubectl describe rs RS_NAME
```

Pod 的 `describe` 中可以看到 `Controlled By`，例如 `Controlled By: ReplicaSet/nginx-7c8456d8f`；ReplicaSet 的 `describe` 中可以看到 `Controlled By: Deployment/nginx`。谁拥有谁应该看 ownerReferences 或 Controlled By，而不是仅仅根据 Label 猜测。

```mermaid
flowchart TD
  A["Deployment nginx"] --> B["ReplicaSet nginx-7c8456d8f"]
  B --> C["Pod nginx-xxx"]
```

Selector 和 Ownership 是两套概念。Selector 解决哪些对象符合我的管理条件，OwnerReference 解决这个对象到底是谁创建和拥有的。两者经常同时存在，但不能认为 Selector 就等于 OwnerReference。

```mermaid
flowchart LR
  A["Selector"] --> B["集合匹配关系"]
  C["OwnerReference"] --> D["所有权 / 依赖关系"]
```

## 总结

Label 是给资源增加可查询维度，Selector 是根据这些维度动态找到资源集合。多个 Selector 条件默认是 AND，`in` 是同一个 Key 下多个 Value 的集合匹配。Deployment、ReplicaSet、Service、Node Scheduling 都大量依赖 Label 与 Selector。OwnerReference 则表示资源真正的所有权关系，不能和 Selector 混为一谈。

参考资料：[Labels and Selectors](https://kubernetes.io/docs/concepts/overview/working-with-objects/labels/)、[ReplicaSet](https://kubernetes.io/docs/concepts/workloads/controllers/replicaset/)、[Deployment](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/)、[Owners and Dependents](https://kubernetes.io/docs/concepts/overview/working-with-objects/owners-dependents/)
