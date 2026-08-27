---
title: K8s-架构与核心组件
---

### 什么是 Borg?

Borg 是 Google 内部使用的集群管理系统，用于管理 Google 内部数以万计的服务器和数百万个任务。Borg 系统在 Google 内部运行了超过 10 年，是 Google 基础设施的核心。

Borg 的关键特点：

- 管理数万台服务器
- 运行数百万个任务（Job）
- 高可用性和容错能力
- 资源利用率极高
- 支持多种工作负载（批处理、在线服务等）

Borg 的局限性：

- 闭源系统，仅 Google 内部使用
- 架构复杂，学习曲线陡峭
- 与 Google 基础设施深度耦合

#### Borg 架构

Borg 采用主从架构（Master-Slave），主要组件包括：

##### 1. BorgMaster（主节点）

BorgMaster 是集群的大脑，负责：

\- 调度决策：决定将任务分配到哪个机器上

\- 状态管理：维护集群的全局状态

\- API 服务：提供 Borg API 供用户提交任务

\- 监控和告警：监控集群健康状态

BorgMaster 组件：

\- Scheduler：调度器，负责任务调度

\- Paxos Store：使用 Paxos 算法保证高可用

\- Borglet Monitor：监控各个 Borglet 的状态

##### 2. Borglet（工作节点代理）

Borglet 运行在每个工作节点上，负责：

\- 任务管理：启动、停止、监控任务

\- 资源管理：管理节点的 CPU、内存、磁盘等资源

\- 健康检查：检查任务和节点的健康状态

\- 状态上报：向 BorgMaster 报告节点状态

##### 3. 任务（Job）和任务实例（Task）

\- Job：一个作业，包含多个任务实例

\- Task：任务实例，是实际运行的工作单元

\- Alloc：资源分配单元，为任务分配资源

```mermaid
flowchart TB
    subgraph Cell["Cell (集群)"]
        subgraph BorgMaster["BorgMaster (主节点)"]
            PaxosStore[("persistent store<br/>(Paxos)")]
            ReadShard["read/UI shard"]
            LinkShard["link shard"]
            
            PaxosStore -.-> ReadShard
            PaxosStore -.-> LinkShard
        end
        
        Scheduler["scheduler<br/>(调度器)"] --> BorgMaster
        
        subgraph Borglet1["Borglet (Node 1)"]
            Task11["Task"]
            Task12["Task"]
            Task13["Task"]
        end
        
        subgraph Borglet2["Borglet (Node 2)"]
            Task21["Task"]
            Task22["Task"]
            Task23["Task"]
        end
        
        subgraph BorgletN["Borglet (Node N)"]
            TaskN1["Task"]
            TaskN2["Task"]
            TaskN3["Task"]
        end
        
        LinkShard --> Borglet1
        LinkShard --> Borglet2
        LinkShard --> BorgletN
    end
    
    ConfigFile[📄 config file] --> Borgcfg[borgcfg]
    Borgcfg --> BorgMaster
    CLI["command-line<br/>tools"] --> BorgMaster
    Browser["🌐 web browsers"] --> ReadShard
    
    style Cell fill:#f9f9f9,stroke:#333,stroke-width:2px
    style BorgMaster fill:#fff4cc,stroke:#333,stroke-width:2px
    style Scheduler fill:#fff4cc,stroke:#333
    style ReadShard fill:#fff4cc,stroke:#333
    style LinkShard fill:#d5e8d4,stroke:#333
    style PaxosStore fill:#dae8fc,stroke:#333
    style Borglet1 fill:#e1d5e7,stroke:#333
    style Borglet2 fill:#e1d5e7,stroke:#333
    style BorgletN fill:#e1d5e7,stroke:#333
    style Borgcfg fill:#f8cecc,stroke:#333
    style CLI fill:#f8cecc,stroke:#333
    style Browser fill:#f8cecc,stroke:#333
```

## K8s

K8s 是基于 Borg 的经验开发的开源容器编排平台，采用了类似的架构理念，但做了很多改进和抽象。

##### K8s 架构层次

K8s 采用控制平面（Control Plane）和工作节点（Worker Node）的架构：

###### 1. 控制平面（Control Plane / Master 节点）

控制平面是集群的大脑，包含以下核心组件：

kube-apiserver（API 服务器）

- 提供 K8s API 的统一入口
- 所有组件都通过 API Server 通信
- 负责认证、授权、准入控制
- 是唯一与 etcd 交互的组件

etcd（分布式键值存储）

- 存储集群的所有配置和状态数据
- 使用 Raft 算法保证一致性
- 是集群的"唯一真实来源"（Single Source of Truth）

kube-scheduler（调度器）

- 负责 Pod 的调度决策
- 根据资源需求、亲和性规则等选择最合适的节点
- 可扩展，支持自定义调度策略

kube-controller-manager（控制器管理器）

- 运行各种控制器，维护集群的期望状态
- 包含：Replication Controller、Deployment Controller、Node Controller 等
- 通过控制循环（Control Loop）不断调整实际状态到期望状态

cloud-controller-manager（云控制器管理器，可选）

- 与云服务提供商交互
- 管理云资源（负载均衡器、存储卷等）

###### 2. 工作节点（Worker Node）

工作节点是实际运行容器的工作机器：

kubelet（节点代理）

- 运行在每个节点上
- 负责 Pod 的生命周期管理（创建、删除、监控）
- 与容器运行时（如 containerd、Docker）交互
- 向 API Server 报告节点和 Pod 状态

### kubernetes Service 的角色

> Service 是 Kubernetes 提供的一种抽象，用来将一组 Pod 暴露成一个稳定的网络访问入口。

- Pod 会随时创建、销毁、重建，IP 会变化
- Service 提供 固定 IP（ClusterIP）或 DNS 名称
- Client 访问 Service → Kube-proxy / 网络插件会把流量路由到后端 Pod

kube-proxy（网络代理）

- 维护节点上的网络规则
- 实现 Service 的负载均衡
- 支持多种代理模式（iptables、ipvs）

                 用户
    
                  |
                  |
    
              Ingress
          (域名、HTTPS、路径)
    
                  |
                  |
    
              Service
       (稳定入口、负载均衡)
    
                  |
                  |
    
             kube-proxy
      (iptables/ipvs规则)
    
                  |
                  |
    
                Pod

容器运行时（Container Runtime）

- 负责运行容器
- 支持 Docker、containerd、CRI-O 

## 核心组件

### 一、命令行工具

Kubctl

`kubectl` 是 Kubernetes 的官方命令行客户端（CLI）

> 👉 你所有对集群的“操作指令”，几乎都是通过 kubectl 发给 kube-apiserver 的

Dashboard

Dashboard 是 Kubernetes 的“图形化管理界面（Web UI）”

> 👉 本质上是一个“跑在集群里的 Web 应用”，通过 API 操作 Kubernetes

Dashboard 除了官方携带以外还有各大社区，开源组织的工具，这里举例一些

1. kubernetes-dashboard
2. Lens
3. Rancher Dashboard
4. OpenShift Console
5. K9s
6. KubeSphere

### 二、kube-apiserver

kube-apiserver 是 Kubernetes 的“唯一入口 + 中央枢纽” 所有组件、所有操作，都必须通过它。

### 三、kube-controller-manager & cloude-controller-manager

控制器管理器负责控制运行控制器进程，每一个控制器都是一个进程。其中包含下方控制器。其核心的场景是让集群的“实际状态”不断逼近“期望状态”

1. NodeController
2. JobController
3. EndpointSlice Controller
4. ServiceAccount Controller

那么 cloude-controller-manager 是干嘛用的，其实是三方提供的控制器api管理工具

### 四、kube-scheduler

kube-scheduler 是 Kubernetes 的“调度器”，负责决定：一个 Pod 应该运行在哪个 Node 上。事实上他不做实际上的工作，kube-scheduler 实际上是结合 etcd + 算法讲 pod 分发下去

### 五、Etcd

#### 官方定义（通俗版）

etcd 是一个分布式、可靠、强一致的 KV 存储系统，常用于保存关键配置和状态数据。

- 项目来源：CoreOS（后来被 Red Hat 收购）
- 语言：Go
- 协议：Raft（一致性算法）

#### Etcd raft 算法

https://cloud.tencent.com/developer/article/2347149

#### etcd 在 Kubernetes 里是干嘛的？

##### 核心作用：存储整个集群的状态

Kubernetes 中几乎所有“对象”都会存到 etcd：

| 类型     | 示例                         |
| -------- | ---------------------------- |
| 集群资源 | Node、Pod、Service           |
| 控制对象 | Deployment、ReplicaSet       |
| 配置     | ConfigMap、Secret            |
| 元数据   | Namespace、Label、Annotation |
| 状态     | Pod 状态、Node Ready 状态    |

etcd = Kubernetes 的唯一可信数据源（Single Source of Truth）

### 六、kubelet 在 Kubernetes 里的角色

定位一句话

> kubelet = 节点上的执行者 + 汇报员

- 运行在 每一台 Worker Node（也包括 Control Plane 节点）
- 直接管理本机上的：
  - Pod
  - Container
  - Volume
  - 网络（通过 CNI）

### 七、kube-proxy 的角色定位

- 运行在 每个 Node 上
- 直接处理 Node 网络流量
- 不做调度、不管 Pod 生命周期
- 只做网络层的转发和规则管理

换句话说：

> scheduler 决定 Pod 放哪，kube-proxy 决定访问 Pod 的流量怎么走

### 八、Kubernetes Service 的角色

> Service 是 Kubernetes 提供的一种抽象，用来将一组 Pod 暴露成一个稳定的网络访问入口。

- Pod 会随时创建、销毁、重建，IP 会变化
- Service 提供 固定 IP（ClusterIP）或 DNS 名称
- Client 访问 Service → Kube-proxy / 网络插件会把流量路由到后端 Pod

实现技术：iptables

### 九、prod

> Pod 是 Kubernetes 的最小部署单位，是一组一个或多个容器的集合，它们共享网络、存储和生命周期。

- Pod 里的容器：
  - 共享 同一个 IP 地址（Pod IP）
  - 可以通过 localhost 相互访问
  - 可以共享 Volume 存储
- Pod 是 Kubernetes 控制、调度、管理的最小单元

## 附加组件

1. DNS
2. Ingress
3. Heapster
4. Dashboard
5. Federation
6. Fluentd-elasticsearch

###  DNS（CoreDNS）

#### 概念

- Kubernetes 内置 DNS 服务，通常是 CoreDNS
- 自动为 Service 和 Pod 提供域名解析

#### 作用

- 让 Pod 通过 Service 名称访问其他 Pod
- 支持服务发现

#### 场景/用途

- Pod 内访问数据库或微服务：`curl ``http://my-service`
- 集群内 Service 之间通信

###  Ingress

#### 概念

- Kubernetes 的 HTTP / HTTPS 流量入口资源
- 配合 Ingress Controller 使用

#### 作用

- 提供域名路由、路径路由
- 支持 TLS / HTTPS
- 聚合多个 Service 的外部访问入口

#### 场景/用途

- 集群外部访问 Web 应用
- 按域名或路径分发请求到不同 Service
- TLS 加密流量终止

###  Heapster（已被 Metrics Server 替代）

#### 概念

- 旧版集群监控组件，用于收集资源使用情况（CPU / 内存）

#### 作用

- 提供节点和 Pod 的资源指标
- 支持自动扩缩容（HPA）

#### 场景/用途

- Horizontal Pod Autoscaler（HPA）需要 CPU/内存指标
- 集群监控和历史数据分析

###  Dashboard

#### 概念

- Kubernetes 官方图形化界面
- 提供 Web UI 管理集群资源

#### 作用

- 查看 Pod、Deployment、Service 等状态
- 创建 / 更新 / 删除资源
- 提供简易日志查看和集群监控

#### 场景/用途

- 集群管理可视化
- 快速调试或查看资源状态
- 新手学习和演示

###  Federation（集群联邦）

#### 概念

- 用于管理 多个 Kubernetes 集群 的统一控制平面

#### 作用

- 跨集群同步资源
- 支持多集群高可用和灾备

#### 场景/用途

- 多区域 / 多云部署
- 灾备和跨集群服务同步
- 全球服务统一管理

###  Fluentd + Elasticsearch（日志采集/分析）

#### 概念

- Fluentd：日志收集 agent
- Elasticsearch：日志存储和索引

#### 作用 

- 收集 Pod、Node 日志
- 聚合存储、支持搜索和分析

#### 场景/用途

- 集群日志集中化
- 调试和问题排查
- 审计和监控

## K8s 架构图



## Borg 和 K8s 架构对比

##### 架构对比表

| 对比维度     | Borg                             | Kubernetes (K8s)                                          |
| ------------ | -------------------------------- | --------------------------------------------------------- |
| 架构类型     | 主从架构（Master-Slave）         | 控制平面-工作节点（Control Plane-Worker Node）            |
| 主节点组件   | BorgMaster（单一组件）           | 多个独立组件（API Server、Scheduler、Controller Manager） |
| 状态存储     | Paxos Store                      | etcd（Raft 算法）                                         |
| API 设计     | 内部 API，与 Google 基础设施耦合 | RESTful API，标准化设计                                   |
| 调度器       | 内置调度器                       | 可插拔调度器，支持扩展                                    |
| 工作负载抽象 | Job/Task                         | Pod/Deployment/Service 等                                 |
| 服务发现     | 内置但简单                       | Service + DNS，功能完善                                   |
| 配置管理     | 与 Google 系统集成               | ConfigMap/Secret，独立管理                                |
| 网络模型     | 简单网络隔离                     | CNI 插件，支持多种网络方案                                |
| 存储管理     | 与 Google 存储集成               | PV/PVC，支持多种存储后端                                  |
| 扩展性       | 有限（闭源）                     | 高度可扩展（CRD、Operator）                               |
| 开源         | 否（Google 内部）                | 是（CNCF 项目）                                           |
| 学习资源     | 有限（仅论文）                   | 丰富（文档、教程、社区）                                  |
