---
title: K8s-资源对象
---

# K8s-资源对象

### 资源（Resource）

> 资源 = Kubernetes 中可管理的一类东西的类型

关注“类别”，不是具体实例

它描述 Kubernetes 能管理哪些类型的实体

每个资源都有 API 名称、版本、属性规范

#### 资源清单

> 资源清单 = 一份 YAML 或 JSON 文件，定义了一个或多个 Kubernetes 资源对象的期望状态

- 它本质上就是 你告诉 Kubernetes “我希望集群里有什么资源，以及它们应该是什么样子”
- 可以包含 Pod、Deployment、Service、ConfigMap、Secret 等
- 文件里通常包含：
  - `apiVersion`：API 版本
  - `kind`：资源类型（Pod、Deployment 等）
  - `metadata`：资源名字、标签、命名空间
  - `spec`：期望状态（容器镜像、端口、副本数等）

## 对象（Object）

> 对象 = 具体的资源实例，是资源的具体落地表现

- 对应一个具体的 YAML / JSON 配置
- 有名字、命名空间、属性等
- 是 Kubernetes 真正操作的实体

## 对象的规约（Spec）

描述对象的预期状态

## 对象的状态（Status）

> 状态（Status） = 系统对资源对象的“实际状态”汇报，也就是说，你期望限制对象的情况

- `status` 由 Kubernetes 系统填充，不由用户直接指定

- 描述对象当前真实情况，比如 Pod 是否在运行、是否就绪、IP 分配情况

## 资源分类

1. 元数据
2. 集群级
3. 命名空间级

## 资源分类的核心概念

  在 Kubernetes 中，资源可以按作用域和访问范围分为三类：

| 分类                               | 含义                                             | 范围/特点                                                    |
| ---------------------------------- | ------------------------------------------------ | ------------------------------------------------------------ |
| 元数据资源（Metadata）             | 主要用于描述对象信息，如名称、标签、注解、版本等 | 存储在 etcd，通常由 Master（控制平面）管理，不直接影响 Node 的运行 |
| 集群级资源（Cluster-scoped）       | 对整个集群生效，不属于某个命名空间               | 例如 Node、PersistentVolume、ClusterRole 等                  |
| 命名空间级资源（Namespace-scoped） | 只在某个 Namespace 内有效                        | 例如 Pod、Service、Deployment、ConfigMap 等                  |

## 资源元数据型

1. Horizontal Pod Autoscaler
2. PodTemplate
3. LimitRage

> 这些资源主要用于描述对象信息、配置或者管理规则，是 Kubernetes 内部用来控制对象行为的辅助资源。

### Horizontal Pod Autoscaler（HPA）（可通过接口自动扩容）

- 作用：自动根据 Pod 的 CPU/内存等指标调整副本数量
- 使用场景：Web 服务或微服务负载不均匀时自动扩缩容
- 简单理解：监控 Pod 状态（CPU/内存） → 自动增加或减少 Pod 副本

### PodTemplate

- 作用：定义 Pod 的模板，用于 Deployment、ReplicaSet、Job 等控制器创建 Pod
- 使用场景：控制器需要批量创建 Pod 时使用
- 简单理解：Pod 的“蓝图”，告诉控制器如何创建 Pod

### LimitRange

- 作用：限制 Namespace 内 Pod 或容器的资源使用（CPU、内存）
- 使用场景：防止单个 Pod 占用过多资源，保护集群稳定
- 简单理解：Namespace 内的资源配额规则



## 资源集群型

1. NameSpace
2. Node
3. ClusterRole
4. ClusterRoleBinding

### Namespace

- 作用：逻辑隔离集群资源，用于多团队或多项目分区管理
- 使用场景：开发、测试、生产环境隔离；多团队共享集群
- 简单理解：集群里的“逻辑文件夹”

### Node

> 注意：Node 实际上是集群级资源（Cluster-scoped），但很多教材可能列在 Namespace 下混用。严格说，Node 是集群级。

- 作用：集群中的工作节点，运行 Pod
- 使用场景：所有 Pod 的运行宿主
- 简单理解：集群的计算资源和运行环境

### ClusterRole

- 作用：定义跨 Namespace 的权限（RBAC）
- 使用场景：管理员需要给用户或服务账户赋予全局权限
- 简单理解：集群级的权限模板

### ClusterRoleBinding

- 作用：把 ClusterRole 绑定给用户或 ServiceAccount
- 使用场景：用户 / 服务账户需要在集群范围内访问资源
- 简单理解：把权限模板应用到具体身份上

### 资源命名空间型

#### 1. Pod

- 作用：Kubernetes 最小调度单元，封装一个或多个容器，提供共享网络、存储和生命周期。
- 使用场景：
  - 运行单个应用容器，如 Nginx、Java 微服务
  - Sidecar 模式：多个相关容器共享网络和 Volume，例如日志收集 agent

底层有一个 pause 容器处理，数据卷共享

#### 2. 副本（Replicas）

- 作用：指定 Pod 的副本数量，保证高可用和负载均衡。
- 使用场景：
  - Web 服务、微服务需要多实例保证请求可用性
  - 配合 Deployment 或 ReplicaSet 管理 Pod 副本

### 工作负载型 / 控制器

#### 1. ReplicationController

- 作用：保证指定数量的 Pod 副本持续运行。
- 使用场景：
  - 早期的 Pod 副本管理
  - 现在多用 ReplicaSet 取代

#### 2. ReplicaSet (RS)

- 作用：保证指定数量的 Pod 副本运行，通过 Label 和 Selector 选择 Pod。
- 使用场景：
  - Deployment 的底层资源，用于管理 Pod 副本
  - 单独保证 Pod 副本数的稳定性



### Deployment

- 作用：管理 ReplicaSet，支持滚动升级、回滚和扩缩容。
- 使用场景：
  - 微服务应用部署
  - Web 服务的持续交付和滚动更新

#### Label 和 Selector

- 作用：Label 给资源打标签，Selector 根据标签选择资源。
- 使用场景：
  - Deployment 选择 Pod
  - Service 负载均衡流量
  - 用户查询 Pod / 执行批量操作

### StatefulSet

- 作用：管理有状态 Pod，提供稳定标识和持久化存储。
- 使用场景：
  - 数据库（MySQL、PostgreSQL）
  - 缓存（Redis） 
  - 消息队列（Kafka）

组成： headlesss service  和 volumeClaimTemplate

### DaemonSet

- 作用：确保每个 Node 上都运行一个 Pod。
- 使用场景：
  - 日志收集 agent（Fluentd）
  - 监控 agent（Prometheus Node Exporter）
  - 系统守护进程或网络代理

### Job

- 作用：一次性任务，保证 Pod 成功完成一次执行。
- 使用场景：
  - 数据迁移
  - 批量计算任务
  - 临时处理任务

### CronJob

- 作用：定时任务，根据计划执行 Job。
- 使用场景：
  - 定期备份数据库
  - 定时清理日志或临时文件
  - 定时触发 ETL 作业

### 服务发现

#### 1. Service

- 作用：为 Pod 提供稳定访问入口，支持 ClusterIP、NodePort、LoadBalancer。
- 使用场景：
  - 微服务内部通信
  - 前端访问后端服务
  - Pod 动态变化时仍然保持访问稳定

#### 2. Ingress

- 作用：HTTP/HTTPS 流量入口，提供域名和路径路由，支持 TLS。
- 使用场景：
  - Web 应用对外访问
  - 按路径或域名分发流量
  - 统一管理 TLS/HTTPS

### 配置存储

#### 1. Volume

- 作用：为 Pod 提供持久化存储，Pod 内的容器共享数据。
- 使用场景：
  - 数据库持久化
  - 文件共享
  - 日志或缓存存储

#### 2. CSI（Container Storage Interface）

- 作用：统一接口挂载外部存储系统。
- 使用场景：
  - 使用第三方存储（Ceph、NFS、云存储卷）
  - 动态创建持久卷（PVC）

### 特殊存储

#### ConfigMap

- 作用：存储配置数据，可挂载或注入到 Pod。
- 使用场景：
  - 应用配置文件
  - 环境变量注入
  - 动态修改配置无需重建镜像

#### 2. Secret

- 作用：存储敏感信息，如密码、token、证书。
- 使用场景：
  - 数据库密码
  - TLS 证书
  - API token 或密钥

#### Downward API

- 作用：将 Pod 的元信息注入到容器（如 Pod 名、Namespace、标签）。
- 使用场景：
  - 容器获取自身名称、IP 或标签
  - 日志或监控采集 Pod 信息

### 其他

#### 1. Role

- 作用：定义 Namespace 内的权限规则。
- 使用场景：
  - 授权开发人员或服务账户管理某个 Namespace 的资源
  - 限制操作范围，例如只允许 CRUD Pod

#### 2. RoleBinding

- 作用：把 Role 绑定到用户或 ServiceAccount。
- 使用场景：
  - 将 Role 权限应用到具体用户或服务账户
  - Namespace 内权限控制
