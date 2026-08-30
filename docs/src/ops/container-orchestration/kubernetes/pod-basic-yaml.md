---
title: K8s-Pod 基础操作与 YAML 配置
---

# K8s-Pod 基础操作与 YAML 配置

这一节真正开始进入 Kubernetes 的实际操作。前面更多是在讲 Kubernetes 的基本概念、命令行、API、资源对象，而这一节开始围绕 Pod 展开：如何删除旧资源、如何编写 Pod YAML、如何通过配置文件创建 Pod、如何查看 Pod 状态、如何排查 Pod 创建过程，以及如何理解 Pod IP 和集群内部网络。这几块内容会把 Pod 最基础的一条完整操作链路串起来。

## Pod 和 Deployment 的关系

前面通过 Deployment 创建过 Pod，所以当我们执行 `kubectl get pods` 看到 Pod 时，这个 Pod 很可能不是我们直接创建出来的，而是 Deployment 管理出来的。如果直接删除 Deployment，那么 Deployment 管理的 Pod 也会被删除。

```mermaid
flowchart TD
  A["Deployment"] --> B["管理 Pod"]
  B --> C["删除 Deployment"]
  C --> D["被管理的 Pod 随之删除"]
```

这说明 Pod 虽然是 Kubernetes 中非常重要的基础资源，但在实际生产环境中，我们通常不会长期维护一个孤立的 Pod，而是会通过 Deployment、StatefulSet 等更高层的控制器管理 Pod。

## Service 和 Pod 不是一回事

可以通过 `kubectl get services` 查看 Service，也可以通过 `kubectl delete svc xxx` 删除 Service。这里要注意：Deployment、Pod、Service 是不同类型的 Kubernetes Resource。Deployment 主要负责管理 Pod，Pod 主要负责真正运行容器，Service 主要负责给一组 Pod 提供相对稳定的访问入口。

它们虽然经常一起出现，但不是同一种东西。

## Kubernetes 更推荐使用配置文件

前面可以直接通过 kubectl 命令创建资源，但后面真正使用 Kubernetes 时，更重要的是 YAML 配置文件。也就是说，我们不是每次都手工执行很多复杂命令，而是把资源希望变成什么样写在 YAML 中，然后执行 `kubectl create -f 文件` 或 `kubectl apply -f 文件`，让 Kubernetes 根据配置文件创建资源。

```mermaid
flowchart TD
  A["编写 YAML"] --> B["kubectl create/apply -f"]
  B --> C["提交给 kube-apiserver"]
  C --> D["Kubernetes 创建或更新资源"]
```

这个思路从手工执行命令逐渐变成声明配置再提交，这就是 Kubernetes 很重要的声明式管理思想。

## Pod YAML 的核心结构

一个最基础的 Kubernetes YAML，可以重点认识四个部分：`apiVersion`、`kind`、`metadata`、`spec`。`apiVersion` 告诉 Kubernetes 使用哪个 API，`kind` 告诉 Kubernetes 要创建什么资源，`metadata` 描述这个资源是谁，`spec` 描述这个资源应该怎么运行。

```mermaid
mindmap
  root((Pod YAML))
    apiVersion
      API 版本
    kind
      资源类型
    metadata
      name
      namespace
      labels
    spec
      containers
      restartPolicy
      imagePullSecrets
      nodeSelector
```

## apiVersion

`apiVersion` 表示当前资源使用哪个 Kubernetes API 版本。Pod 属于 Kubernetes 比较核心的资源，因此通常使用 `apiVersion: v1`。这里的 `v1` 和我们自己给应用定义的版本号不是一回事，比如 labels 里面可能写 `version: 1.0.0`，这个 `1.0.0` 是我们自己定义的标签，而 `apiVersion: v1` 是 Kubernetes API 自己的版本。

## kind

`kind` 表示当前 YAML 描述的到底是什么 Kubernetes 资源。例如 `kind: Pod` 表示创建 Pod，后面也会看到 `kind: Deployment`、`kind: Service`、`kind: ConfigMap`、`kind: Secret`、`kind: StatefulSet`。可以简单理解成：`apiVersion` 告诉 Kubernetes 用哪个 API，`kind` 告诉 Kubernetes 我要创建什么东西。

## metadata

`metadata` 是资源的元数据，不是直接描述 Pod 怎么运行，而是在描述这个 Pod 本身的一些身份信息。最常见的字段包括 `name`、`labels`、`namespace`。`name` 是资源名称，后面可以通过 `kubectl describe pod nginx-demo` 或 `kubectl delete pod nginx-demo` 操作这个 Pod。`namespace` 可以理解成 Kubernetes 中的逻辑隔离空间，如果没有指定 namespace，通常就会使用 `default`。

`labels` 是 Kubernetes 非常重要的概念，例如可以写 `app: nginx`、`env: test`、`version: 1.0.0`、`team: backend`。这些标签不是 Kubernetes 强制规定的，而是根据项目约定定义的。标签的主要作用不是为了好看，而是方便 Kubernetes 对资源进行分类、查找、匹配、选择和关联，后面 Service、Deployment、NodeSelector 等很多功能都会大量依赖 Label。

## spec 才是真正描述 Pod 怎么运行

`metadata` 更多是在描述这个 Pod 是谁，而 `spec` 描述的是这个 Pod 应该怎么运行。可以把它理解成：**metadata 是身份信息，spec 是运行说明书**。Pod 中最核心的容器配置就放在 spec 里面。

```mermaid
flowchart TD
  A["Pod"] --> B["spec"]
  B --> C["containers"]
  C --> D["Container"]
  D --> E["Image"]
```

Pod 自己并不是最终运行应用程序的东西，真正运行程序的是 Container。一个 Pod 至少会有一个容器，也可以有多个容器。所以想创建 Pod，就必须告诉 Kubernetes 这个 Pod 里面运行哪些容器，以及这些容器使用什么镜像。

## containers

`spec.containers` 是 Pod 中最重要的配置之一。因为一个 Pod 可以包含多个容器，所以 containers 是一个列表。每个容器都可以配置 `name`、`image`、`imagePullPolicy`、`command`、`args`、`workingDir`、`ports`、`env`、`resources`、`volumeMounts` 等字段。

容器的 `name` 用于区分 Pod 中的不同容器。如果一个 Pod 只有一个容器，看起来名字没那么重要；但如果以后一个 Pod 中有业务容器、日志 Sidecar、代理容器、监控容器，名字就非常重要。`image` 指定容器使用哪个镜像，例如 `nginx:1.27`，其中 `nginx` 是镜像名称，`1.27` 是镜像 Tag，这和 Docker 的镜像概念是一致的。

## imagePullPolicy

`imagePullPolicy` 表示 Kubernetes 启动容器时镜像应该怎么获取，常见策略包括 `Always`、`Never`、`IfNotPresent`。`Always` 表示每次启动容器时都尝试拉取镜像，适合镜像 Tag 经常变化的场景。`Never` 表示绝对不从远程拉取，只使用节点本地已经存在的镜像，如果本地没有就失败，适合离线环境或预先导入镜像的场景。`IfNotPresent` 表示本地有镜像就直接使用，本地没有才从远程仓库拉取，兼顾启动速度、减少重复下载和镜像不存在时自动获取，实际环境中非常常见。

## command、args 和 workingDir

`command` 用于指定容器启动之后执行什么命令，`args` 决定给这个程序传什么参数，`workingDir` 指定容器启动之后默认工作目录是什么。容器的主进程一旦结束，容器就结束，所以如果使用 Nginx 这类服务，通常要让主进程持续在前台运行。

## ports、containerPort 和 hostPort

`ports` 用来描述容器会使用哪些端口，例如 Nginx 通常监听 80，可以配置 `containerPort: 80`。这不是说写了 containerPort 以后外部机器就自动能访问，containerPort 更多是在描述容器内部使用哪个端口提供服务。真正需要让集群外部或者其他应用稳定访问，通常还要结合 Service、Ingress、NodePort、LoadBalancer 等机制。

`containerPort` 是容器内部监听端口，`hostPort` 是把这个端口直接绑定到节点机器端口。hostPort 的问题是一个节点的某个端口只能被占用一次，如果大量 Pod 都配置 `hostPort: 80`，多个 Pod 被调度到同一个 Node 时就很容易端口冲突。所以 hostPort 在普通 Kubernetes 应用中并不推荐大量使用，更常见的做法还是通过 Service 实现网络访问。

## env 和 resources

`env` 用来给容器设置环境变量，例如 `JVM_OPTS`、`JAVA_OPTS`、`SPRING_PROFILES_ACTIVE`、`MYSQL_HOST`、`REDIS_HOST`。应用启动以后就可以读取这些环境变量。在容器环境中，我们通常不会把所有配置硬编码到程序里面，而会通过环境变量、ConfigMap、Secret 等方式注入配置。

`resources` 主要用于控制容器能够使用多少 CPU 和 Memory，通常分为 `requests` 和 `limits`。`requests` 表示这个容器运行时希望至少获得多少资源，Kubernetes 调度 Pod 时会参考 requests。`limits` 表示这个容器最多允许使用多少资源。可以理解成：**requests 是资源需求基线，limits 是资源使用上限**，通常会保持 `requests <= limits`。

CPU 中 `1000m = 1 个 CPU 核心`，所以 `100m = 0.1 个 CPU 核心`，`200m = 0.2 个 CPU 核心`，`500m = 0.5 个 CPU 核心`。

## restartPolicy

Pod 可以配置重启策略，主要有 `Always`、`OnFailure`、`Never`。`Always` 表示容器退出之后总是尝试重新启动，这是长期运行服务很常见的策略。`OnFailure` 表示只有程序异常退出时才重启，通常就是进程返回非 0 状态码，适合任务型程序和批处理程序。`Never` 表示无论什么原因退出都不重新启动。

这里有一个容易写错的地方：**restartPolicy 属于 Pod，而不是 Container**。也就是说，`restartPolicy` 和 `containers` 是同一级，都在 `spec` 下面，不是写在某个 container 里面。理解 YAML 时一定要关注缩进，因为 YAML 的缩进本身就是数据结构的一部分。

## imagePullSecrets 和 nodeSelector

如果镜像来自 Docker Hub 公共镜像，可能不需要认证；但如果是 Harbor、企业私有镜像仓库、云厂商私有 Registry，拉镜像之前往往需要用户名、密码、Token。Kubernetes 不建议直接把这些认证信息明文写在 Pod YAML 中，通常会使用 Secret 保存认证信息，然后通过 `imagePullSecrets` 告诉 Pod 拉镜像时使用哪个 Secret。

```mermaid
flowchart TD
  A["Private Registry"] --> B["Secret 保存认证信息"]
  B --> C["Pod imagePullSecrets 引用 Secret"]
  C --> D["Kubernetes 使用认证信息拉取镜像"]
```

`nodeSelector` 用于控制 Pod 希望被调度到哪些 Node。例如 Node 可以有 Label `gpu=true`，Pod 使用 `nodeSelector: gpu=true`，Kubernetes 就会尽量把这个 Pod 调度到具有该标签的节点。这再次说明 Label 是 Kubernetes 非常核心的资源组织方式。

## YAML 缩进非常重要

YAML 层级写错时，常见报错可能是 `unknown field`、`invalid`、`cannot unmarshal`。例如 `ports`、`env`、`resources` 这些字段必须处于正确层级，否则 API Server 解析资源时就会认为这个字段不属于当前对象。YAML 没有大括号帮助我们明确结构，它主要依赖缩进描述父子关系，所以同级字段必须保持同级缩进，子级字段必须进一步缩进。

## kubectl create -f 的创建链路

当 YAML 写好以后，可以通过 `kubectl create -f nginx-demo.yaml` 创建 Pod。这里的 `-f` 表示使用指定文件。

```mermaid
flowchart TD
  A["YAML 文件"] --> B["kubectl 读取"]
  B --> C["发送给 kube-apiserver"]
  C --> D["API Server 校验"]
  D --> E["创建 Pod Resource"]
  E --> F["Scheduler 选择 Node"]
  F --> G["kubelet 处理 Pod"]
  G --> H["容器运行时拉取镜像"]
  H --> I["CNI 创建 Pod 网络"]
  I --> J["创建并启动 Container"]
  J --> K["Pod Running"]
```

这实际上把 Kubernetes API 和 Pod 实操连接起来了。

## Pod 创建之后并不会瞬间 Running

刚创建 Pod 时执行 `kubectl get pods`，可能看到 `ContainerCreating`。这说明 Pod 对象已经创建，但是里面的 Container 还在准备，例如正在选择 Node、创建网络、拉镜像、创建容器、挂载 Volume。所以 Pod 创建成功和容器已经完全运行不是同一个时间点。

`READY` 表示这个 Pod 中需要 Ready 的容器数量，例如 `1/1` 表示总共一个容器，一个已经 Ready；`1/2` 表示 Pod 里面有两个容器，目前只有一个 Ready。`STATUS` 常见状态包括 Pending、ContainerCreating、Running、Completed、Error、CrashLoopBackOff、ImagePullBackOff、ErrImagePull 等。排查 Pod 时，STATUS 和 READY 都很重要。

## kubectl describe pod 和 Events

当 Pod 创建比较慢或者出现错误时，不要只盯着 `kubectl get pods`，应该进一步执行 `kubectl describe pod Pod名称`。describe 会展示 Pod 被调度到哪个 Node、使用什么镜像、容器状态、IP 地址、资源限制、Volume、Condition、Event 等详细信息。

Events 是排查 Kubernetes 问题非常重要的地方。Pod 正常创建过程一般会出现 Scheduled、Pulling、Pulled、Created、Started，也就是调度到某个 Node、开始拉镜像、镜像拉取成功、创建容器、启动容器。通过 Events，基本可以知道 Pod 卡在哪一步。例如 FailedScheduling 说明调度失败，FailedMount 说明 Volume 挂载失败，ErrImagePull 说明镜像拉取失败。

```mermaid
sequenceDiagram
  participant S as Scheduler
  participant K as kubelet
  participant R as Runtime
  participant C as CNI
  S->>K: Scheduled
  K->>R: Pulling Image
  R-->>K: Pulled
  K->>C: Create Pod Network
  K->>R: Created Container
  R-->>K: Started
```

## kubectl get pods -o wide

普通 `kubectl get pods` 显示的信息有限，使用 `-o wide` 可以看到更多信息，通常包括 Pod IP、Node、Nominate Node、Readiness Gates 等。其中最值得关注的是 Pod IP 和 Node，因为这两个信息能帮助我们理解 Pod 在哪台机器运行，以及 Pod 在 Kubernetes 网络里获得了什么地址。

## Pod IP 和 CNI 网络

Pod 启动以后会获得一个 Pod IP，例如 `10.244.x.x`。这个 IP 通常不是物理服务器网卡的 IP，而是 Kubernetes CNI 网络分配给 Pod 的地址。也就是说，Node 有 Node IP，Pod 有 Pod IP，两者不是一回事。

Pod 在 Node2 上运行，但是在其他 Kubernetes 节点上仍然可以访问它，核心原因是 CNI 网络插件。CNI 插件负责建立 Pod 网络、路由、虚拟网卡、跨 Node 通信等能力。

```mermaid
flowchart LR
  A["Pod A"] --> B["CNI 网络"]
  B --> C["Node 网络"]
  C --> D["另一个 Node"]
  D --> E["Pod B"]
```

如果通过 `route -n` 查看 Linux 路由表，本质上是在看访问某个 Pod 网段时流量应该发到哪里。CNI 插件会帮助 Kubernetes 节点维护这些网络关系。当前阶段先知道 Pod 有自己的 IP，Pod 网络由 CNI 插件负责，不同 Node 上的 Pod 可以通过 Kubernetes 网络通信，Node 之间会建立必要的路由关系即可。

## Pod 创建背后的生命周期认识

从用户操作角度看，是编写 YAML、执行 `kubectl create`、Pod 创建。但是 Kubernetes 内部实际上经历了很多步骤。

```mermaid
flowchart TD
  A["提交 Pod YAML"] --> B["kube-apiserver 接收"]
  B --> C["创建 Pod API Resource"]
  C --> D["Scheduler 找合适 Node"]
  D --> E["Pod 被分配给 Node"]
  E --> F["kubelet 开始处理"]
  F --> G["容器运行时拉取 Image"]
  G --> H["CNI 创建 Pod 网络"]
  H --> I["创建 Container"]
  I --> J["启动 Container"]
  J --> K["健康状态正常"]
  K --> L["Pod Running"]
```

一个简单的 `kubectl create -f` 背后，实际上涉及 Kubernetes 多个核心组件协作。

## 当前阶段不需要死记所有字段

这节一次性出现了很多字段，如果强行全部背下来，反而会增加学习负担。当前真正应该掌握的是：知道 Kubernetes YAML 大概怎么组织，知道 `apiVersion`、`kind`、`metadata`、`spec` 分别负责什么，知道 `containers` 是 Pod 最重要的一部分，知道容器需要 image，知道可以配置端口、环境变量、资源、启动命令，知道不会的字段可以查 Kubernetes 官方文档。

## Pod 最核心的理解

Pod 是 Kubernetes 中运行容器的基本单元，它自己不是应用程序，真正的应用仍然运行在 Container 中。

```mermaid
flowchart TD
  A["Image"] --> B["Container"]
  B --> C["Pod"]
  C --> D["Deployment 等控制器管理 Pod"]
  C --> E["Service 负责访问 Pod"]
```

这一条关系要慢慢建立起来。

## 和 Kubernetes API 的关系

前面已经学过 Kubernetes 是 API 驱动系统，这一节实际上就是在实践这个概念。我们编写 `apiVersion`、`kind`、`metadata`、`spec`，本质上是在创建一个 Kubernetes API Object，然后 `kubectl create -f` 把这个对象提交给 kube-apiserver。所以 YAML 并不是一个单纯的 Kubernetes 配置文件，更准确地说，**YAML 是 Kubernetes API Resource 的一种描述形式**。

## 最终学习脉络

这一节可以整理成一条线：删除旧 Deployment 和 Service，观察 Deployment、Pod、Service 的关系，开始自己写 Pod YAML，学习 apiVersion、kind、metadata、labels、spec、containers，指定 image，配置 imagePullPolicy、command、ports、env、resources、restartPolicy，使用 `kubectl create -f` 创建 Pod，发现 YAML 错误并修正，观察 Pod ContainerCreating，使用 `kubectl describe` 查看 Events，等待镜像拉取、容器启动、Pod Running，再用 `kubectl get pods -o wide` 查看 Pod IP 和 Node，最后初步理解 CNI 和 Pod 网络。

## 可运行示例：内部工具 Nginx Pod

下面这个示例模拟一个真实场景：在 Kubernetes 集群里临时启动一个内部工具页，用 Nginx 对外提供一个静态页面，用环境变量标记运行环境，并设置合理的资源 requests / limits。这个例子适合用来练习 Pod YAML、镜像拉取、端口、环境变量、资源限制、Pod 状态查看和日志排查。

示例文件位置：[pod-nginx-tools.yaml](/Users/wangzhaobin/Desktop/项目/DevTrail/docs/src/ops/container-orchestration/kubernetes/examples/pod-nginx-tools.yaml)

完整 YAML：

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: internal-tools-nginx
  namespace: default
  labels:
    app: internal-tools
    component: nginx
    env: dev
spec:
  restartPolicy: Always
  containers:
    - name: nginx
      image: nginx:1.27-alpine
      imagePullPolicy: IfNotPresent
      ports:
        - name: http
          containerPort: 80
          protocol: TCP
      env:
        - name: APP_ENV
          value: dev
        - name: APP_NAME
          value: internal-tools
      resources:
        requests:
          cpu: 50m
          memory: 64Mi
        limits:
          cpu: 200m
          memory: 128Mi
```

运行命令：

```bash
kubectl apply -f docs/src/ops/container-orchestration/kubernetes/examples/pod-nginx-tools.yaml
kubectl get pod internal-tools-nginx -o wide
kubectl describe pod internal-tools-nginx
kubectl logs internal-tools-nginx
kubectl port-forward pod/internal-tools-nginx 8080:80
```

然后在本机访问 `http://127.0.0.1:8080`，就可以看到这个 Nginx Pod 返回页面。清理命令：

```bash
kubectl delete -f docs/src/ops/container-orchestration/kubernetes/examples/pod-nginx-tools.yaml
```

## 总结

这一节可以浓缩成一句话：**Kubernetes 中最基本的运行单元是 Pod，我们可以通过 YAML 描述 Pod 的期望状态，再通过 kubectl 把配置提交给 kube-apiserver，由 Kubernetes 完成调度、拉取镜像、创建容器和网络配置，最终让 Pod 进入 Running 状态**。

当前最需要掌握的点是：Pod 是容器的运行载体，Pod 中可以运行一个或多个容器，YAML 的核心结构是 `apiVersion`、`kind`、`metadata`、`spec`，metadata 描述资源是谁，spec 描述资源应该怎么运行，containers 描述 Pod 中真正运行的容器，image 决定使用哪个容器镜像，imagePullPolicy 决定镜像如何拉取，ports 描述容器使用的端口，env 提供环境变量，resources 控制 CPU 和内存资源，restartPolicy 控制容器退出后的重启方式。Pod 出问题时首先学会看 `kubectl describe`，Events 可以帮助判断 Pod 卡在调度、拉镜像还是启动阶段。到这里以后，你已经不只是会执行 `kubectl get pods` 了，而是开始真正理解一个 Pod 到底是如何被描述、创建、运行和排查的。
