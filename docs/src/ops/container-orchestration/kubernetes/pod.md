---
title: K8s-Pod
---

# K8s-Pod

Pod 是 Kubernetes 中最核心、最基础的资源之一。前面学习容器时，我们经常会把 Pod 暂时理解成“容器”，但严格来说，**Pod 不等于 Container**。更准确地说，**Pod 是 Kubernetes 中最小的可部署、可调度单元，它内部可以运行一个或多个紧密协作的容器**。通常情况下，一个 Pod 中运行一个主要业务容器；只有当多个容器之间存在非常紧密的生命周期、网络或存储协作关系时，才会将它们放进同一个 Pod。

## 为什么 Kubernetes 不直接管理 Container

如果 Kubernetes 直接把 Container 作为最小管理单位，会遇到一个问题：有些容器不是完全独立运行的，它们需要非常紧密地协作。例如一个业务程序可能同时需要主业务容器、日志采集容器、配置同步容器、网络代理容器，它们之间可能需要使用相同的网络、通过 localhost 通信、共享某个目录、一起启动和销毁、被调度到同一台 Node。如果 Kubernetes 分别管理这些容器，就很难表达“这几个容器实际上属于一个完整的应用实例”。因此 Kubernetes 在 Container 外面增加了一层 Pod，可以把 Pod 理解成**一组需要一起运行的容器的运行环境**。

## Pod 和 Container 的关系

一个 Pod 中最少需要一个业务容器，也可以包含多个容器。**Pod 是容器的运行载体，Container 才是真正运行应用程序的地方**。最常见的方式是一个 Pod 里只有一个 Java Container，也可能是一个 Pod 里同时包含 Java Container 和 Log Agent Container，两个容器共同组成一个应用实例。

所以不要把 Pod 理解成一种新的容器技术。Pod 更像是 Kubernetes 为一组容器提供的**管理边界和运行环境**。

## 同一个 Pod 中为什么可以通过 localhost 通信

这是 Pod 非常重要的特点。假设一个 Pod 中有 Container A 和 Container B，两个容器共享同一个 Network Namespace，因此它们共享 Pod IP、网络接口、路由和端口空间。所以 Container A 可以直接访问 `localhost:8080` 来调用 Container B 中监听 8080 端口的服务。

例如一个 Pod 中有 App Container 监听 `8080`，Proxy Container 监听 `15001`，App 可以访问 `localhost:15001`，Proxy 也可以访问 `localhost:8080`，因为从网络角度看，它们处于同一个网络空间。

## 为什么不同容器直接使用 localhost 不行

如果是两个完全独立的 Docker Container，Container A 中的 localhost 表示的是 Container A 自己，而不是 Container B。因为正常情况下，每个容器都有自己的 Network Namespace，所以 Container A 访问 `localhost:3306` 只会寻找 Container A 自己内部的 3306，不会访问另一个容器。这也是 Pod 提供共享网络环境的重要意义之一。

## Pod 有自己的 IP

Kubernetes 中通常不是每个 Container 一个独立 IP，而是**每个 Pod 一个 IP**。例如 Pod A 的 IP 是 `10.244.1.10`，它内部有 Container 1 和 Container 2，那么两个容器对外看到的是同一个 `10.244.1.10`。

如果 Container 1 监听 `8080`，Container 2 监听 `9090`，那么其他 Pod 可以访问 `10.244.1.10:8080` 和 `10.244.1.10:9090`，实际上都是在访问同一个 Pod 中不同容器提供的端口。因此，**Pod 是 Kubernetes 网络中的基本通信单位之一**。

## 同一个 Pod 中不能出现端口冲突

因为 Pod 内多个容器共享网络空间，所以也会带来一个很重要的限制：**多个容器不能监听相同的端口**。例如 Container A 监听 `8080`，Container B 也监听 `8080`，就会发生冲突，因为它们实际上共享同一套网络协议栈。合理的方式是 Container A 使用 `8080`，Container B 使用 `9090`，但不能都占用 `8080`。

## Pod 内的文件系统是否共享

Pod 中的多个容器默认仍然拥有各自独立的容器文件系统。并不是放进同一个 Pod，文件系统就会自动全部共享。例如 Container A 中的 `/tmp/a.txt`，Container B 默认不一定能看到。

如果希望两个容器共享文件，需要使用 Volume。例如 Container A 和 Container B 都把同一个 Volume 挂载到 `/data`，这时 Container A 写入 `/data/test.txt`，Container B 访问自己的 `/data/test.txt` 就可以读取到同一份数据。所以更准确的记法是：**Pod 内容器天然共享网络，文件数据需要通过 Volume 显式共享**。

## Pause Container 是什么

Pod 能够让多个容器共享网络，底层需要有一个基础运行环境，这里经常会提到 Pause Container。它是 Kubernetes Pod 实现机制中的一个基础容器，可以简单理解成：**Pause Container 先创建并持有 Pod 的基础 Namespace，其他业务容器加入这些 Namespace**。

例如一个 Pod 中可能包含 Pause Container、Java Container 和 Sidecar Container，网络 Namespace 由 Pod Sandbox 或 Pause Container 维持，因此 Java 和 Sidecar 才能够处于同一个 Pod 网络空间。不过学习 Kubernetes 时，不需要一直想着 Pause Container。从使用者角度，直接理解“同一个 Pod 中的容器共享 Pod 网络”就够了，Pause Container 更适合在理解 Kubernetes 和容器运行时底层实现时再深入。

## Pod 内并不是所有东西都共享

这一点很容易记错。Pod 内多个容器主要默认共享的是 Network Namespace，所以可以通过 localhost 互相访问；存储需要通过 Volume 显式共享；进程默认情况下并不是所有容器都能直接看到其他容器的进程，只有配置 `spec.shareProcessNamespace: true` 才可以共享 Pod 进程命名空间。

所以不要简单记成“Pod 里面网络、文件、内存、进程全部共享”，这并不准确。更准确的理解是：**网络默认共享，存储通过 Volume 共享，进程需要额外配置才共享**。

## 什么容器应该放到同一个 Pod

非常重要的一条原则是：**只有紧耦合的容器才应该放进同一个 Pod**。所谓紧耦合，可以理解成这几个容器本来就是为了共同组成一个应用实例而存在，它们通常一起启动、一起销毁、一起调度，经常通过 localhost 通信，需要共享 Volume，并且生命周期密切相关。

例如 Application + Log Collector，或者 Application + Proxy，这种关系比较适合放进同一个 Pod。

## Java 和 MySQL 一般不要放在同一个 Pod

实际生产环境通常不会设计成一个 Pod 中同时放 Java 和 MySQL。因为 Java 和 MySQL 的生命周期并没有紧密到必须一起创建、一起销毁。Java 可以有 10 个实例，MySQL 可能只有 1 个主库和 2 个从库，它们的扩缩容策略、升级方式、数据存储、故障恢复、生命周期都完全不同。

更合理的是 Java Pods 通过网络访问 MySQL，而不是把 Java 和 MySQL 塞到同一个 Pod。因此要记住：**网络调用关系并不等于紧耦合关系**。

## 一个 Pod 通常只有一个主容器

虽然 Pod 支持多个 Container，但实际应用中最常见的是 **One Main Container Per Pod**。例如 Pod A、Pod B、Pod C 各自运行一个 Java 容器，而不是一个 Pod 里塞进 Java1、Java2、Java3、MySQL、Redis、Nginx。

如果全部塞进一个 Pod，它们就失去了独立扩容、升级、调度和故障恢复的能力。所以 Pod 并不是容器越多越好，而应该遵循：**能独立部署的服务就独立 Pod，只有必须紧密协作的容器才放到同一个 Pod**。

## 多容器 Pod 常见场景

多容器 Pod 最经典的一种设计是 Sidecar Pattern。例如一个 Pod 中包含 Java Application 和 Log Sidecar，Java 负责业务功能，Sidecar 负责收集日志。两者共享 Volume，Java 写入 `/logs/app.log`，Sidecar 读取 `/logs/app.log`，然后上传到日志系统。

这种情况下，两个容器存在明确的协作关系，所以放到同一个 Pod 很合理。除此之外，还有 Sidecar、Adapter、Ambassador 等经典多容器模式。现阶段先重点理解 Sidecar 即可。

## Pod 是 Kubernetes 最小可部署单元

Pod 最重要的定义之一是：**Pod 是 Kubernetes 中最小的可部署和可调度计算单元**。Kubernetes Scheduler 调度的不是 Container，而是 Pod。

例如一个 Pod 中包含 Container 1 和 Container 2，这两个 Container 不会被 Kubernetes 分别调度到不同 Node，因为它们属于同一个 Pod，所以它们一定运行在同一个 Node 上。这也是 Pod 能共享网络和 Volume 的重要基础。

## Pod 是一个应用实例

一个 Pod 通常代表某个应用的一个运行实例。例如 Java 商城服务有一个 Pod `shop-api-1`，可以理解成商城服务的一个运行实例。如果需要三个实例，通常会运行 `shop-api-1`、`shop-api-2`、`shop-api-3` 三个 Pod，而不是一个 Pod 里面塞三个 Java Container。

错误理解是一个 Pod 中放三个 Java Container；正确的典型扩容方式是 Pod-1、Pod-2、Pod-3 各自运行一个 Java Container。这三个 Pod 才代表三个应用副本。

## Pod 本身没有 replicas

Pod YAML 本身通常是这样的：

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: nginx
spec:
  containers:
    - name: nginx
      image: nginx
```

这里没有 `replicas`，因为 **Pod 本身不负责维护多个副本**。真正管理副本的是 ReplicaSet、Deployment、StatefulSet 等 Controller。例如 Deployment 中才会出现：

```yaml
apiVersion: apps/v1
kind: Deployment
spec:
  replicas: 3
```

`replicas: 3` 的意思是我要维持三个 Pod 副本。所以应该记住：**Pod 描述单个应用实例，Controller 负责管理多个 Pod 副本**。

## Deployment 和 Pod 的关系

例如 Deployment 中配置 `spec.replicas: 3`，Deployment 最终会创建三个 Pod。可以暂时理解成 Deployment 管理多个 Pod：如果一个 Pod 挂了，Deployment 发现期望是 3，实际是 2，就会再创建一个新的 Pod，恢复成三个。

这正好和前面学习的 Spec、Status、Controller、Reconciliation 连接起来：用户声明期望状态，Controller 持续观察实际状态，并让实际状态尽可能接近期望状态。

## Pod 为什么通常不直接创建

虽然完全可以写 `kind: Pod`，然后执行 `kubectl apply -f pod.yaml` 直接创建 Pod，但是生产环境通常不会直接管理 Pod。原因是 **Pod 本身的自恢复能力非常有限**，例如直接创建的 Pod 被删除以后，不一定有人负责重新创建它。

所以实际业务一般通过 Deployment、StatefulSet、DaemonSet、Job、CronJob 这些更高层 Controller 来管理 Pod。例如常见关系是：Deployment 管理 ReplicaSet，ReplicaSet 管理 Pod，Pod 运行 Container。

## Pod 生命周期很短

Pod 应该被认为是**临时资源，而不是一台永久存在的小服务器**。Pod 可能因为 Node 故障、Deployment 更新、扩缩容、手动删除、调度变化、容器异常而被删除。然后重新创建出来的新 Pod，名字可能不同，UID 不同，IP 也可能不同。

所以不要依赖 Pod IP 永远不变，也不要假设某一个 Pod 永远存在。后面 Kubernetes 会使用 Service 解决 Pod 地址不稳定的问题，这一点在学习 Service 时会非常重要。
