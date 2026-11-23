---
title: K8s-Service 与 Ingress
---

# K8s-Service 与 Ingress

前面已经学习了 Deployment、StatefulSet、DaemonSet、Job、CronJob，这些资源主要解决的是 Pod 应该以什么方式运行。但是应用真正运行起来以后，还会出现另外一个非常现实的问题：Pod 之间怎么互相访问？Kubernetes 集群外面的用户怎么访问集群里面的应用？这就是 Service 和 Ingress 主要解决的问题。可以先建立一个最简单的认识：**Service 主要解决集群内部服务访问和稳定寻址，Ingress 主要解决 HTTP/HTTPS 服务从集群外部进入集群的问题**。

## 先理解东西流量与南北流量

在 Kubernetes 和微服务架构里，经常会听到东西流量和南北流量，这两个词描述的是流量方向。

**东西流量**通常指系统内部服务之间的横向通信。例如订单服务创建订单时需要查询商品信息，后面又可能需要调用库存服务，这种微服务到微服务，或者 Pod 到 Service 再到 Pod 的内部调用，通常称为 East-West Traffic。在 Kubernetes 中，Service 是处理这类访问非常核心的资源。

**南北流量**通常指集群外部与集群内部之间的访问。例如用户访问 `https://shop.example.com`，请求进入 Kubernetes 后再到 Gateway 和业务服务，这种外部用户到 Kubernetes 内部应用的访问就是典型的 North-South Traffic。Ingress 主要解决的就是这种 HTTP/HTTPS 入口流量。

所以可以先记住：**Service 更多关注内部怎么找到服务，Ingress 更多关注外部 HTTP 请求怎么进入集群**。

## 为什么需要 Service

假设现在部署了一个商品服务，Deployment 创建了三个 Pod：`product-7c8df-a`、`product-7c8df-b`、`product-7c8df-c`，它们可能分别运行在 Node-1、Node-2、Node-3 上，每个 Pod 都会有自己的 Pod IP，例如 `10.244.1.12`、`10.244.2.18`、`10.244.3.21`。

订单服务现在需要调用商品服务，最直接的想法是访问 `http://10.244.1.12:8088`，但马上就会出现问题。因为 Pod 是临时资源，`product-a` 挂掉以后，Deployment 创建新的 `product-d`，新的 IP 可能变成 `10.244.2.35`，之前写死的 `10.244.1.12` 就失效了。所以业务服务不能依赖某一个具体 Pod IP，这就是 Service 出现的重要原因。

## Service 是什么

Service 可以理解成：**为一组 Pod 提供一个稳定访问入口的 Kubernetes 资源**。例如商品服务有三个 Pod：`product-a`、`product-b`、`product-c`，创建 `product-svc` 以后，其他服务不再关心商品 Pod 到底在哪台机器，也不关心当前商品 Pod IP 是多少，只需要访问 `product-svc` 即可。

Service 会把后面的 Pod 抽象成一个稳定的服务。逻辑上可以理解成：

1. 订单服务
2. product-svc
3. product-a / product-b / product-c

## Service 解决稳定地址

Pod 会变化，Service 相对稳定。今天 `product-svc` 后面可能是 `10.244.1.12`、`10.244.2.18`、`10.244.3.21`，明天其中一个 Pod 重建以后可能变成 `10.244.1.12`、`10.244.2.35`、`10.244.3.21`。对于订单服务来说，它仍然访问 `product-svc`，不需要修改任何配置。

所以 **Service 把不稳定的 Pod 变成了稳定的服务访问入口**，这也是 Kubernetes 服务发现机制的重要基础。

## Service 怎么知道自己应该管理哪些 Pod

这里又会使用前面学习过的 Label + Selector。例如商品 Pod 带有标签 `app: product`，Service 的 selector 也是 `app: product`，那么 Service 就会找到所有 `app=product` 的 Pod。

```yaml
metadata:
  labels:
    app: product
---
spec:
  selector:
    app: product
```

所以再次看到 Selector 时，可以继续使用之前的理解：**Selector 决定这个资源应该找到谁**。

## Service 解决流量分发

假设 `product-svc` 后面有三个 Pod，订单服务连续发送请求，Service 可以将流量转发到不同后端 Pod。所以 Service 不只是“给 Pod 起了一个固定名字”，它还提供一组 Pod 的统一访问入口和流量分发能力。

从调用方角度看，我只知道 `product-svc`；至于真正是哪一个 Pod 处理请求，调用方不需要关心。

## Service 不是部署在某一台 Node 上的服务

不能把 Service 理解成 Node-3 上运行的一个程序。Service 本身不是普通 Pod，它是 Kubernetes 中的**虚拟网络抽象**，所以不能简单理解成 Service 绑定到了某一台 Node。

例如 `product-svc` 可以代理 Node-1、Node-2、Node-3 上的 Pod。调用方只需要访问 Service，至于后端 Pod 是否跨 Node，由 Kubernetes 网络负责处理。

## Pod 本身可以跨 Node 通信

不能理解成两个 Pod 在不同 Node 上，所以天然无法直接通信。Kubernetes 网络模型本身要求 Pod 应该能够在集群网络中彼此通信。也就是说，在集群网络正常的情况下，Node-1 上的 Pod-A 是可以访问 Node-2 上 Pod-B 的 Pod IP 的。

Service 并不是为了“把原来不通的 Node 网络打通”，它真正解决的是：**Pod 地址不稳定，以及一组 Pod 需要稳定统一的访问入口**。这个区别非常重要。

## Service 的端口怎么理解

Service 中经常看到几个端口概念。例如：

```yaml
ports:
  - port: 80
    targetPort: 8088
```

`port` 表示 Service 自己提供的服务端口，例如 `product-svc:80`；`targetPort` 表示最终转发到 Pod 中哪个端口，例如商品程序运行在 `8088`，那么 Service 80 会转发到 Pod 8088。调用方访问 `product-svc:80`，最终流量进入商品 Pod 的 `8088`。

在集群内部，最常见的是直接使用 Service 自己的 `port`，不需要为了 Service 随便设计一个类似 `28088` 的 Node 端口。

## Service DNS

创建 `product-svc` 以后，Kubernetes 通常会提供 DNS 服务发现。例如同一个 Namespace 中，订单服务可以直接访问 `product-svc`。如果商品 Service `product-svc` 位于 `shop` Namespace，那么更完整的名称可以类似 `product-svc.shop.svc.cluster.local`。

所以业务代码通常不需要写 `10.244.x.x`，而是使用 `product-svc` 这样的稳定名称。这就是 Service Discovery，也就是服务发现。

## Service 与注册中心不是完全一回事

Java 微服务体系里可能会有 Nacos、Eureka、Consul，这些同样提供服务注册与发现。Kubernetes 本身通过 Service + DNS 也提供了一套服务发现机制。所以 Nacos 服务发现和 Kubernetes Service 服务发现虽然解决的问题有相似之处，但不是完全相同的一套机制。

现阶段只需要知道：**在 Kubernetes 内部，Service 是连接 Pod 和服务访问的重要抽象**。

## Service 常见类型

Service 并不是只有一种，常见类型包括 ClusterIP、NodePort、LoadBalancer。其中日常集群内部访问最常见的是 **ClusterIP**，它提供 Kubernetes 集群内部的稳定访问地址。例如 `order-service -> product-svc -> product Pods`，这种场景通常就是 ClusterIP。

## 什么是 Ingress

Service 解决了内部服务访问以后，又会出现新的问题：外部用户怎么办？例如用户访问 `https://shop.example.com`，最终需要访问 Kubernetes 中的 `gateway-service`。如果每一个业务 Service 都单独对外暴露，不但管理复杂，也很难统一管理域名、HTTPS、路径、路由和外部入口。

所以 Kubernetes 提供了 Ingress。**Ingress 可以理解成描述外部 HTTP/HTTPS 请求应该怎样路由到 Kubernetes Service 的规则**。

## Ingress 主要解决南北流量

例如用户访问 `shop.example.com`，请求经过 Ingress 后进入 `gateway-svc`，再到 Gateway Pods。或者 `api.example.com/user` 进入 `user-svc`，`api.example.com/order` 进入 `order-svc`。所以 Ingress 可以根据 Host 和 Path 做不同的 HTTP 路由。

## Ingress 是七层入口

Service 常见的网络转发更接近 TCP/UDP 层面的服务访问，而 Ingress 主要针对 HTTP / HTTPS。因此 Ingress 能够根据 Host 和 Path 判断请求应该去哪里。例如 `shop.example.com/api/user` 可以转发到 `user-svc`，`shop.example.com/api/order` 可以转发到 `order-svc`，这就是典型的七层 HTTP 路由能力。

## Ingress 和 Nginx 是什么关系

Ingress 并不等于 Nginx。Ingress 本身描述的是路由规则，例如 `shop.example.com -> shop-service`。真正执行这些规则的程序叫 **Ingress Controller**，其中一种常见实现是 NGINX Ingress Controller，也可以有其他实现。

关系应该理解成：**Ingress 描述路由规则，Ingress Controller 读取这些规则并真正处理流量**。不能只创建一个 Ingress YAML，就认为外部请求一定能进来了，必须有 Ingress Controller 真正负责处理流量。

## Ingress Resource 和 Ingress Controller

这两个概念一定要区分。Ingress Resource 告诉 Kubernetes 什么域名、什么路径应该转发到哪个 Service，它本质上是规则。Ingress Controller 是真正运行的程序，例如反向代理组件，它负责读取 Ingress 规则，然后真正接收和转发请求。

可以理解成：**Ingress 是配置，Ingress Controller 是真正执行配置的程序**。这和 Nginx 很像，`nginx.conf` 只是配置，真正处理请求的是 nginx process。

## Service 与 Ingress 如何配合

实际访问链路中，经常是：

1. Internet
2. Ingress Controller
3. Ingress Rule
4. Service
5. Pod

例如用户访问 `https://shop.example.com`，请求进入 Ingress Controller，再转发到 `gateway-svc`，最后进入 Gateway Pod。随后 Gateway 再调用内部服务，例如 `Gateway -> order-svc -> Order Pod`。

所以 Ingress 通常不会直接把业务访问绑到某一个具体 Pod，而是走 **Ingress -> Service -> Pod**。这样 Pod 即使重建，Ingress 层也不用关心 Pod IP。

## 为什么 Ingress 后面还需要 Service

如果 Ingress 直接记住 Pod IP，又回到了 Pod 地址不稳定的问题。今天 product Pod 可能是 `10.244.1.10`，明天可能是 `10.244.2.18`。

所以通常是 Ingress 指向 Service，Service 再指向 Pod。**Service 负责提供稳定后端服务，Ingress 负责提供外部 HTTP 路由入口**，两者职责非常清楚。

## 东西流量和南北流量放在一起看

例如系统中有 Gateway、Order Service、Product Service。外部用户访问 Gateway 的链路是 `用户 -> Ingress -> gateway-svc -> Gateway`，这是南北流量。Gateway 再调用订单服务的链路是 `Gateway -> order-svc -> Order Pod`，订单再调用商品服务的链路是 `Order Pod -> product-svc -> Product Pod`，这些属于东西流量。

可以简单理解成：外部进入集群的部分是南北流量，集群内部服务互调是东西流量。

## 从运维角度理解 Service

出现 Service 访问问题时，可以按几个层次检查。首先检查 Service 是否存在，例如 `kubectl get svc`；然后看 Service 的 Selector 是否正确，因为 Service 能不能找到 Pod 很大程度上依赖 Label + Selector；然后检查 Pod 是否正常运行；再进一步检查 `port` 和 `targetPort` 是否正确。

如果 Service port 是 80，targetPort 是 8088，但程序实际监听 8080，那 Service 显然访问不到。所以看到 Service 能创建但请求不通，不要只看 Service 本身，要沿着 `Service -> Selector -> Pod -> Container Port` 去排查。

## 从运维角度理解 Ingress

Ingress 请求不通时，也可以顺着链路检查：域名、Ingress Controller、Ingress Rule、Service、Pod。例如域名解析对不对，Ingress Controller 是否运行，Ingress 规则有没有匹配 Host / Path，后面的 Service 是否正常，Pod 是否正常。

这种分层排查方式非常重要。用户看到的只是 `https://xxx.com` 访问失败，但问题可能出现在链路中的任意一层。

## Service 与 Ingress 的区别

| 对比 | Service | Ingress |
| --- | --- | --- |
| 核心作用 | 为 Pod 提供稳定服务入口 | 对外提供 HTTP/HTTPS 路由 |
| 主要场景 | 集群内部访问 | 集群外部访问 |
| 典型流量 | 东西流量 | 南北流量 |
| 后端目标 | Pod | Service |
| 服务发现 | 是 | 不是主要职责 |
| HTTP 路径路由 | 不是主要能力 | 支持 |
| 域名路由 | 不是主要能力 | 支持 |
| 是否需要额外控制器 | 一般由集群网络实现 | 需要 Ingress Controller |

但不要机械理解成 Service 只能内部访问，因为不同 Service 类型也可以提供外部访问能力。更准确地说：**ClusterIP Service 是最典型的内部服务入口，而 Ingress 是 Web 应用对外提供统一 HTTP/HTTPS 入口的常见方式**。

## 把前面的 Kubernetes 对象串起来

部署一个 Java 应用时，Deployment 创建 ReplicaSet，ReplicaSet 创建 Pod，Pod 中运行 Container。然后通过 Service 给这些 Pod 提供稳定访问入口，再通过 Ingress 对外暴露。

1. Internet
2. Ingress
3. Service
4. Pod
5. Container

到这里，一个最基础的 Kubernetes Web 应用链路已经形成了。

## 一个微服务场景

假设有 Gateway、Order、Product，每个服务都有自己的 Deployment，它们分别创建多个 Pod，然后分别创建 `gateway-svc`、`order-svc`、`product-svc`。内部访问时，Gateway 调用 `order-svc` 进入 Order Pod，Order Pod 调用 `product-svc` 进入 Product Pod。外部用户访问时，请求通过 Ingress 进入 `gateway-svc`，再到 Gateway Pod。

这样 Service 负责服务之间稳定寻址，Ingress 负责把外部 HTTP 流量引入集群，整个逻辑就非常清楚了。

## 总结

这一部分真正需要建立的是：Pod 是会变化的，因此不能让调用方依赖 Pod IP。所以 Kubernetes 提供 Service，把一组动态变化的 Pod 抽象成一个稳定服务。

Service 主要解决稳定服务地址、服务发现、Pod 选择、后端流量分发、集群内部服务调用。而外部 HTTP/HTTPS 请求需要统一进入 Kubernetes 时，可以使用 Ingress。Ingress 通常负责域名路由、Path 路由、HTTP/HTTPS 入口，并把请求转发给 Service。

但是要记住：**Ingress 是路由规则，Ingress Controller 才是真正执行这些规则、处理网络请求的组件**。

最终可以把这两个资源记成：**Service 帮 Kubernetes 内部找到服务，Ingress 帮 Kubernetes 外部用户找到内部 Service**。

<figure class="devtrail-structure-diagram" aria-label="结构示意"><pre v-pre>外部用户&#10;   ↓&#10;Ingress&#10;   ↓&#10;Service&#10;   ↓&#10;Pod&#10;   ↓&#10;Container&#10;&#10;Pod&#10; ↓&#10;Service&#10; ↓&#10;Pod</pre></figure>

理解这两条链路以后，后面继续学习 Service 类型、ClusterIP、NodePort、LoadBalancer、Ingress Controller 时，就不会再把这些概念混在一起。
