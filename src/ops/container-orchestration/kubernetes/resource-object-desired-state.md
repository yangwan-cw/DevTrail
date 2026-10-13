---
title: Kubernetes 资源、对象与期望状态
---

# Kubernetes 资源、对象与期望状态

学习 Kubernetes 时，经常会看到 Resource、Object、Manifest、Spec、Status、Controller 这些词。它们看起来很多，但实际上描述的是同一套 Kubernetes 工作方式：我们通过 YAML 描述自己想要什么，Kubernetes 负责尽可能把集群调整成我们描述的样子。这就是 Kubernetes 很重要的声明式管理思想。

## Kubernetes 中的资源是什么

Kubernetes 中存在很多不同类型的资源，例如 Pod、Deployment、Service、ConfigMap、Secret、Namespace、Node、StatefulSet、DaemonSet、Job、CronJob。这些资源描述了 Kubernetes 可以管理的不同类型实体。

Pod 表示一类 Pod 资源，Service 表示一类 Service 资源，Deployment 表示一类 Deployment 资源。可以先把 Resource 理解为 Kubernetes 提供的一种资源类型或者资源模型。如果用 Java 来类比，可以粗略理解成：Resource 接近 Class，Object 接近 Instance。

例如 Java 中 `class User {}` 是一个类，创建 `User user1 = new User();` 和 `User user2 = new User();` 以后，就有了两个 User 对象。Kubernetes 中也类似，Pod 是一种资源类型，而 `nginx-7c8d9f` 可能就是一个具体的 Pod 对象。

所以资源描述“这一类东西是什么”，对象表示实际创建出来的某一个实例。不过这只是帮助理解，Kubernetes Resource 与 Java Class 并不是完全等价的概念。

## 什么是 Kubernetes Object

Kubernetes Object 可以理解成 Kubernetes 集群中实际存在的一个实体。比如现在集群中有 `nginx-01`、`nginx-02`、`nginx-03`，它们都属于 Pod，那么 Pod 可以理解为一种资源类型，而 `nginx-01` 则是一个具体的 Kubernetes Object。

同样，Deployment 是一种资源，而 `deployment/nginx` 就是一个具体 Deployment 对象。Kubernetes 集群实际上就是由大量对象组成的，例如 Namespace、Deployment、Pod、Service、ConfigMap、Secret、PVC、Node，这些对象共同描述了整个集群当前的运行状态。

## 资源清单 Manifest

我们怎么告诉 Kubernetes：我要创建一个 Deployment，或者我要创建一个 Pod？通常不是直接调用底层 API，而是写一个资源配置文件。这种配置文件通常叫 Manifest，也可以叫资源清单。

Kubernetes Manifest 一般使用 YAML 或 JSON，其中 YAML 最常见。下面就是一个 Deployment 的资源清单：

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
  template:
    metadata:
      labels:
        app: nginx
    spec:
      containers:
        - name: nginx
          image: nginx:1.27
```

这份 Manifest 表达的是：我希望 Kubernetes 中存在一个叫 `nginx` 的 Deployment，并且运行 3 个 Nginx Pod。

## Kubernetes YAML 的基本结构

大多数 Kubernetes Manifest 都会包含几个非常重要的字段：`apiVersion`、`kind`、`metadata`、`spec`。资源运行以后，我们还经常可以看到 `status`。因此可以先把一个 Kubernetes 对象理解成 `apiVersion + kind + metadata + spec + status`。

## apiVersion

`apiVersion` 表示当前资源使用 Kubernetes 哪个 API 版本。例如 Deployment 通常写作 `apiVersion: apps/v1`，Pod 和 Service 通常写作 `apiVersion: v1`。

Kubernetes 需要 API Version，是因为 Kubernetes 本身也在不断演进。同一种资源在不同版本中可能增加字段、删除字段、修改行为或者升级 API，因此 Kubernetes 需要知道你正在使用哪一版 API 来描述这个资源。

## kind

`kind` 表示我要创建什么类型的 Kubernetes 资源。例如 `kind: Pod` 表示创建 Pod，`kind: Service` 表示创建 Service，`kind: ConfigMap` 表示创建 ConfigMap，`kind: StatefulSet` 表示创建 StatefulSet。

所以看到 Kubernetes YAML 时，第一个很值得关注的字段就是 `kind`，它告诉我们这份 YAML 到底是在描述什么东西。

## metadata

`metadata` 表示这个对象本身的基本身份信息，常见内容包括 `name`、`namespace`、`labels`、`annotations`。

```yaml
metadata:
  name: nginx
  namespace: default
  labels:
    app: nginx
    env: test
```

`metadata.name` 表示对象名称，`metadata.namespace` 表示对象所属 Namespace，`metadata.labels` 表示对象标签。一定要注意：`name`、`namespace`、`labels` 属于 metadata，不是 spec。

## Spec 是什么

`spec` 是 Specification 的缩写，可以理解成期望状态的描述，也就是“我希望这个资源最终变成什么样子”。

例如 `spec.replicas: 3` 表达的是：我希望运行三个副本。注意这里说的是“希望”，而不是现在已经真的有三个 Pod。这就是 Kubernetes 的声明式思想：我们只需要告诉 Kubernetes 我希望有三个实例，至于怎么创建、创建到哪个 Node、某个实例挂了怎么办、要不要重新创建，这些事情由 Kubernetes 自己负责。

## 什么叫期望状态

假设 `spec.replicas: 3`，那么 Desired State 就是 3，也就是我希望有三个 Pod。如果现在 Kubernetes 里面真的运行了 `Pod-1`、`Pod-2`、`Pod-3`，那么 Desired 是 3，Actual 也是 3，期望状态和实际状态一致。

## Status 是什么

如果 spec 表示“我希望系统是什么样”，那么 status 表示“系统现在实际上是什么样”。例如 `spec.replicas: 3`，但是当前可能只有两个 Pod 真正可用，一个 Pod 仍然处于 Pending，那么期望副本数是 3，实际可用副本数是 2，这时候 Spec 和 Status 就不一致。

与 spec 不同，status 一般不是用户手动维护的，它通常由 Kubernetes 系统、Controller 等组件维护。

## Spec 和 Status 是理解 Kubernetes 的关键

可以把它们理解成：Spec 是我希望系统是什么样，Status 是系统现在是什么样。例如 Spec 中 `replicas = 3`，Status 中 `availableReplicas = 2`，说明用户希望有三个实例，但是目前只有两个实例真正可用。

Kubernetes 会发现期望是 3，实际是 2，两者不一致，于是尝试再创建一个 Pod，最终变成期望 3、实际 3，这时就达到目标状态。

## 调谐机制 Reconciliation

这个过程有一个非常重要的名字：Reconciliation，通常翻译成调谐。简单理解就是 Kubernetes 不断比较期望状态和实际状态，然后尽可能让实际状态接近期望状态。

例如 Spec 是 3，Status 是 2，Controller 发现少了一个，于是创建一个，最后 Spec 是 3，Status 也是 3。整个过程可以理解成：期望状态、Controller 比较、观察当前状态、发现差异、执行操作、逐渐达到期望状态。这是 Kubernetes 最核心的运行思想之一。

## Pod 挂掉以后为什么会自动恢复

假设 Deployment 中配置 `spec.replicas: 3`，当前有 `Pod-A`、`Pod-B`、`Pod-C` 一共三个。这个时候 `Pod-B` 突然挂掉，实际状态就变成 2，但是用户定义的期望状态依然是 3。

于是 Desired 是 3，Actual 是 2，Controller 发现当前状态不符合期望状态，就会创建 `Pod-D`，于是集群又恢复成 `Pod-A`、`Pod-C`、`Pod-D`，总数重新变成 3。

所以 Kubernetes 并不是简单地“发现 Pod 挂了，所以重启 Pod”，它背后的思想其实是：实际状态偏离了期望状态，所以 Controller 要进行调谐。这个理解非常重要。

## Controller 是什么

Controller 可以暂时理解成不断观察资源状态，并负责把实际状态调整到期望状态的控制器。它不断做类似这样的事情：读取 Spec、观察 Status、比较差异、执行动作、再次观察。

所以 Controller 本质上是在运行一个控制循环。例如期望副本是 3，实际副本是 2，Controller 就创建一个；如果期望副本是 3，实际副本是 4，Controller 就删除一个。最终目标始终是让 Actual State 尽可能接近 Desired State。

## Kubernetes 为什么叫声明式系统

传统命令式操作可能是：启动服务器 A、启动服务器 B、启动服务器 C。你告诉系统的是每一步具体要怎么做，这叫 Imperative，也就是命令式。

而 Kubernetes 更强调 `replicas: 3`。我们不告诉 Kubernetes 具体怎么创建三个 Pod，只告诉它“我要三个”。至于创建哪些 Pod、放在哪个 Node、Pod 挂了怎么办、怎么恢复，由 Kubernetes 决定。这种方式就是 Declarative，也就是声明式。

所以 Kubernetes 最核心的思想可以概括成：用户声明期望状态，Kubernetes 负责维护实际状态。

## kubectl 扮演什么角色

通常我们不会自己直接调用 Kubernetes REST API，日常使用最多的是 `kubectl`。例如 `kubectl apply -f deployment.yaml`，大概可以理解为：`deployment.yaml` 经过 `kubectl` 提交给 Kubernetes API Server，然后创建或修改 Kubernetes Object。

所以 kubectl 本质上是用于操作 Kubernetes API 的命令行客户端。`kubectl get pods` 实际上是在查询 Kubernetes API 中的 Pod 数据，`kubectl delete pod nginx` 实际上是在请求 Kubernetes API 删除对应对象，`kubectl apply -f nginx.yaml` 实际上是在把 YAML 描述的期望状态提交给 Kubernetes。

## Kubernetes 的 API

Kubernetes 本身是一个高度 API 化的系统。Pods、Deployments、Services、Nodes、ConfigMaps、Secrets 这些资源背后都会通过 Kubernetes API 暴露，kubectl 只是帮我们封装了 API 调用。

因此可以简单理解为：我们使用 kubectl，kubectl 调用 API Server，API Server 操作 Kubernetes Resource 和 Object。后面学习 Kubernetes 时会经常看到 API Server，因为绝大多数集群操作最终都会经过 API Server。

## YAML 不需要死记所有字段

Kubernetes 的 YAML 配置非常多，一个完整 Kubernetes Resource 可能包含几十甚至上百个字段，但没有必要全部背下来。真正需要首先掌握的是 `apiVersion`、`kind`、`metadata`、`spec`。

然后根据具体资源，再慢慢学习它自己的 spec。例如学习 Deployment，就重点学习 `Deployment.spec`；学习 Service，就重点学习 `Service.spec`；学习 Pod，就重点学习 `Pod.spec`。因为不同资源的 spec 结构是不一样的，这也是后面学习 Kubernetes 各种资源的主要内容。

## 不同资源的 Spec 不一样

Pod 的 spec 主要关心运行什么容器：

```yaml
spec:
  containers:
    - name: nginx
      image: nginx
```

Deployment 的 spec 会关心多少个副本：

```yaml
spec:
  replicas: 3
```

Service 的 spec 会关心怎么找到 Pod，以及怎么提供网络访问：

```yaml
spec:
  selector:
    app: nginx
  ports:
    - port: 80
      targetPort: 8080
```

所以学习 Kubernetes 大量资源，本质上很大一部分就是学习不同资源的 spec 能描述什么。

## 一个完整例子

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nginx
  namespace: default
  labels:
    app: nginx
spec:
  replicas: 3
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
          image: nginx:1.27
          ports:
            - containerPort: 80
```

可以按下面的方法阅读：`apiVersion: apps/v1` 表示使用 apps/v1 API，`kind: Deployment` 表示创建 Deployment，`metadata.name: nginx` 表示对象名称叫 nginx，`spec.replicas: 3` 表示期望运行三个副本，`template` 描述 Deployment 以后创建出来的 Pod 应该是什么样子，例如 `image: nginx:1.27` 表示 Pod 中运行 nginx:1.27 镜像。

## 核心关系

这一章真正需要建立的是下面这套关系：

| 概念 | 含义 |
| --- | --- |
| Resource | Kubernetes 可以管理的资源类型，例如 Pod、Deployment、Service |
| Object | 资源创建出来的具体实例，例如 Pod/nginx-123、Deployment/nginx |
| Manifest | 描述 Kubernetes 对象的 YAML 或 JSON 文件 |
| apiVersion | 当前资源使用哪个 Kubernetes API 版本 |
| kind | 当前 Manifest 描述的资源类型 |
| metadata | 对象的名称、Namespace、Label、Annotation 等身份信息 |
| spec | 用户声明的期望状态，也就是 Desired State |
| status | Kubernetes 观察到的实际状态，也就是 Observed 或 Current State |
| Controller | 负责观察对象并维护对象状态 |
| Reconciliation | 不断让实际状态接近期望状态的过程 |
| kubectl | 操作 Kubernetes API 的命令行客户端 |

## 最后记住 Kubernetes 的核心思想

学习完这些概念以后，可以把 Kubernetes 最核心的工作方式概括成一句话：用户声明期望状态，Kubernetes 持续维护实际状态，使实际状态尽可能接近期望状态。

例如 `replicas: 3` 真正表达的不是“现在一定已经有三个 Pod”，而是“我希望 Kubernetes 始终尽可能维持三个 Pod”。如果某一个 Pod 挂掉，实际变成 2，Kubernetes 会重新创建，让实际恢复成 3。如果你修改为 `replicas: 5`，那么期望变成 5，实际仍是 3，Kubernetes 会再创建两个，让实际逐渐变成 5。

这就是声明式配置、Controller 和 Reconciliation，也是理解 Deployment、StatefulSet、DaemonSet、Job 等各种资源的基础。如果只记一句话：Spec 是“我想要什么”，Status 是“现在是什么”，Controller 负责让两者尽量一致。理解这句话以后，Kubernetes 后面大量概念都会开始串起来。
