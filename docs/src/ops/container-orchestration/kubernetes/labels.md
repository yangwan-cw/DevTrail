---
title: K8s-标签
---

# K8s-标签

为了解决 pod 的不便性。

### Label 是什么

Label（标签） 是附着在 Kubernetes 对象（如 Pod、Node、Service）上的键值对，用来标识、分类或描述资源，便于筛选和组合。Label 不会直接决定系统行为，而是给 Selector（选择器） 用，由使用 Selector 的控制器或服务来决定“选哪些资源”。

### Selector 是什么

Selector（选择器） 根据 Label 来筛选资源。声明了 Selector 的对象（如 Service、Deployment、ReplicaSet）只会匹配到 Label 满足条件的 Pod（或其它资源），从而实现“把流量打到哪些 Pod”“由谁管理哪些 Pod”等逻辑。

### Label 的语法与约定

| 规则       | 说明                                                         |
| ---------- | ------------------------------------------------------------ |
| 键的格式   | 由前缀（可选）+ 名称组成，如 `app.kubernetes.io/name` 或 `env`。前缀若存在，必须是 DNS 子域；名称与前缀用 `/` 分隔。 |
| 长度与字符 | 键名最多 63 字符，可含字母、数字、`-`、`_`、`.`；值最多 63 字符（可 0 长度）。 |
| 推荐前缀   | 第三方常用 `app.kubernetes.io/xxx` 等，自建可用 `yourcompany.com/xxx` 避免冲突。 |
| 多 Label   | 一个对象可挂多个 Label，Selector 可同时按多个条件筛选。      |

### Selector 的两种写法

#### 基于等式的选择（Equality-based）

| 运算符      | 含义       | 示例        |
| ----------- | ---------- | ----------- |
| `=` 或 `==` | 键值相等   | `env=prod`  |
| `!=`        | 键值不相等 | `env!=test` |

多个条件在同一层级为且关系（都满足才选中）。

#### 基于集合的选择（Set-based

| 运算符   | 含义                 | 示例                         |
| -------- | -------------------- | ---------------------------- |
| `in`     | 值在给定集合内       | `env in (prod, staging)`     |
| `notin`  | 值不在给定集合内     | `env notin (test)`           |
| `exists` | 存在该键（不关心值） | `env` 或 `!env` 表示键不存在 |

集合内多个条件为且，不同 `matchLabels`/`matchExpressions` 之间一般也是且（视具体 API 而定）。

### 常见使用场景

| 场景                | 谁用 Selector                                                | 选什么              | 作用                                                  |
| ------------------- | ------------------------------------------------------------ | ------------------- | ----------------------------------------------------- |
| Service 选 Pod      | Service 的 `spec.selector`                                   | 带指定 Label 的 Pod | 把 ClusterIP/NodePort 流量只转发到这些 Pod。          |
| Deployment 管理 Pod | Deployment 的 `spec.selector` 与 `spec.template.metadata.labels` | 自己创建的 Pod      | 只管理“属于本 Deployment”的 Pod，做扩缩容、滚动更新。 |
| 运维/排障           | `kubectl get pods -l env=prod`                               | 任意资源            | 按环境、版本、组件等快速筛选。                        |
| 调度/亲和           | NodeSelector、亲和性规则                                     | Node 的 Label       | 把 Pod 调度到带某 Label 的节点。                      |

### 完整示例

#### 为 Pod 打 Label

```YAML
apiVersion: v1
kind: Pod
metadata:
  name: nginx-prod
  labels:
    app: nginx
    env: prod
    version: "1.0"
spec:
  containers:
  - name: nginx
    image: nginx:1.21
    ports:
    - containerPort: 80
```

#### Service 用 Selector 选 Pod（等式）

只把流量转发到 `app=nginx` 且 `env=prod` 的 Pod：\

```YAML
apiVersion: v1
kind: Service
metadata:
  name: nginx-svc
spec:
  selector:
    app: nginx
    env: prod
  ports:
  - port: 80
    targetPort: 80
```

#### Deployment 的 Selector 与 template.labels

Deployment 通过 `selector` 选中“自己创建的 Pod”，这些 Pod 的 Label 必须落在 `template.metadata.labels` 里，且一般与 `selector.matchLabels` 一致：、

```YAML
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nginx-deploy
spec:
  replicas: 3
  selector:
    matchLabels:
      app: nginx
      env: prod
  template:
    metadata:
      labels:
        app: nginx
        env: prod
        version: "1.0"
    spec:
      containers:
      - name: nginx
        image: nginx:1.21
        ports:
        - containerPort: 80
```

#### 集合选择器示例（如用于亲和、HPA 等）

```YAML

selector:
  matchExpressions:
  - key: env
    operator: In
    values:
    - prod
    - staging
  - key: app
    operator: Exists
```

### *查看带某 Label 的* *Pod*

kubectl get pods -l app=nginx

kubectl get pods -l 'env in (prod,staging)'

### *查看某资源的所有 Label*

kubectl get pods --show-labels

### *给已有资源打/改 Label*

kubectl label pod nginx-prod tier=frontend

kubectl label pod nginx-prod env=test --overwrite

### *删除 Label（键后跟 -）*

kubectl label pod nginx-prod env-

```Plain
---

### 注意事项

1. Service 的 selector 不可为空：创建 Service 时必须指定 selector，否则无法确定转发到哪些 Pod（Headless 等特殊用法除外）。
2. Deployment 的 selector 不可变：创建后不能修改 `spec.selector`，否则会与已有 ReplicaSet/Pod 脱节；若必须改，应换新 Deployment。
3. template.labels 必须满足 selector：Pod 的 Label 必须包含 selector 要求的所有键值，否则会被认为“不属于该 Deployment”，可能产生孤儿 Pod。
4. Label 与 注解（Annotation）：Label 用于标识和选择；注解用于存非标识类元数据（如构建信息、配置摘要），一般不被 Selector 使用。
```

### 关联关系

RS 与 Deployment，对象与对象的方案，对象与节点的方案：label 与  selector 进行查询关联
