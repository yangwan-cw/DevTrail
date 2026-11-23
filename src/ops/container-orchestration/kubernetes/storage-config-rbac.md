---
title: K8s-存储、配置、Downward API 与 RBAC
---

# K8s-存储、配置、Downward API 与 RBAC

前面学习的 Deployment、StatefulSet、DaemonSet、Job、Service、Ingress，主要解决的是应用怎么运行，以及应用之间怎么访问。但是一个真正能够投入使用的 Kubernetes 应用，还会继续遇到几类问题：数据应该保存在哪里？配置应该放在哪里？密码、Token 这类敏感信息怎么管理？容器怎么知道自己运行在哪个 Pod、哪个 Namespace？谁可以操作 Kubernetes 中的这些资源？这就对应 Volume、PV / PVC、CSI、ConfigMap、Secret、Downward API、Role / RoleBinding、ClusterRole / ClusterRoleBinding。

这些资源看起来分散，实际上可以归为三类：

| 分类 | 主要资源 | 解决的问题 |
| --- | --- | --- |
| 存储 | Volume、PV、PVC、CSI | 数据放在哪里 |
| 配置 | ConfigMap、Secret、Downward API | 应用运行时需要什么信息 |
| 权限 | Role、RoleBinding、ClusterRole、ClusterRoleBinding | 谁可以操作什么 |

## Volume：Pod 中的数据怎么保存

容器自身的文件系统通常不应该被当作可靠的持久化存储。例如一个 MySQL Container 在自己的文件系统中写入数据，如果 Pod 被删除并重新创建，新的 Container 重新生成，那么之前 Container 文件系统中的数据可能也会消失。所以 Kubernetes 提供了 Volume。

Volume 可以理解成：**挂载到 Pod 中，供容器使用的一块存储空间**。例如 MySQL 写入 `/var/lib/mysql`，实际上对应的是挂载进来的 Volume。这样就可以把应用运行环境和数据存储位置分离开。

## Volume 不等于一定持久化

这里很容易产生误解：有了 Volume，数据就一定永久保存。并不是。Volume 是一个比较大的概念，不同 Volume 类型生命周期不同，某些临时 Volume 的生命周期可能仍然跟随 Pod，Pod 删除以后 Volume 中的数据也可能一起消失。

真正需要跨 Pod 生命周期长期保存的数据，通常需要使用 PersistentVolume，也就是 PV。所以更准确的理解是：**Volume 解决的是 Pod 怎么使用存储，PV / PVC 进一步解决持久化存储怎么管理**。

## 多个 Container 通过 Volume 共享文件

同一个 Pod 中的多个 Container 默认共享网络，但是文件系统默认并不是完全共享的。如果两个 Container 需要共享数据，可以把同一个 Volume 分别挂载进去。例如 Java Container 挂载 `/logs`，Log Agent Container 也挂载 `/logs`，Java 写入 `/logs/app.log`，Log Agent 读取 `/logs/app.log`，于是两个 Container 就通过 Volume 实现了数据共享。

所以 Volume 有两个很常见的作用：**容器之间共享数据，以及把数据从 Container 自身文件系统中分离出来**。

## PersistentVolume：PV

PersistentVolume 简称 PV，它代表 Kubernetes 集群中的一份可供应用使用的持久化存储资源。这块存储实际可能来自本地磁盘、NFS、Ceph、云硬盘、SAN、NAS 或其他存储系统。

所以 PV 并不是“Kubernetes 自己创造了一块磁盘”，而是 Kubernetes 对底层存储资源的一层抽象。例如底层可能是一块 100Gi NFS Storage，到了 Kubernetes 中可以被抽象成一个 `capacity: 100Gi` 的 PV。应用不用直接关心这块存储到底是 NFS、Ceph，还是某个云厂商的磁盘。

## PersistentVolumeClaim：PVC

PersistentVolumeClaim 简称 PVC，Claim 的意思是申请。所以 PVC 可以理解成：**应用向 Kubernetes 提出的存储申请**。例如应用说“我要 20Gi 存储”，这就是 PVC 的 `request: 20Gi`，Kubernetes 再为它找到或者创建合适的持久化存储。

可以把 PV 理解成已经存在的存储资源，把 PVC 理解成应用对存储资源提出的需求。

## PV 和 PVC 的关系

PV 和 PVC 的关系可以简单理解成：

1. Pod
2. PVC
3. PV
4. 真正的存储系统

例如 MySQL Pod 使用 `mysql-data PVC`，PVC 绑定到 `mysql-pv`，最终落到底层 NFS、Ceph 或 Disk。应用真正使用时，通常不会直接说“我要绑定某块物理磁盘”，而是说“我要申请一块符合要求的存储”，这就是 PVC。这样做以后，应用和底层基础设施就解耦了。

## 为什么 StatefulSet 会使用 volumeClaimTemplates

StatefulSet 创建 `mysql-0`、`mysql-1`、`mysql-2` 时，每个实例都需要自己的数据，于是可以通过 `volumeClaimTemplates` 为每个 Pod 自动创建 PVC。最终类似 `mysql-0 -> PVC-0 -> Storage-0`，`mysql-1 -> PVC-1 -> Storage-1`，`mysql-2 -> PVC-2 -> Storage-2`。

所以 StatefulSet 能够做到：**Pod 可以重建，但是同一个身份的 Pod 可以重新找到属于自己的存储**。这就是 StatefulSet 所说的稳定存储。

## CSI：Kubernetes 怎么支持不同存储厂商

Kubernetes 可能运行在 VMware、AWS、Azure、阿里云、Ceph、NFS、企业 SAN、各类分布式存储等环境。如果 Kubernetes 自己针对每一种存储写完全不同的接入逻辑，维护成本会非常高。因此出现了 CSI，全称 Container Storage Interface，也就是容器存储接口。

CSI 可以理解成 Kubernetes 与存储系统之间的标准接口。可以类比 Java JDBC：Java 操作 MySQL、PostgreSQL、Oracle，不需要让业务代码理解每一种数据库最底层的通信实现，大家遵循 JDBC 接口即可。存储也是类似，Kubernetes 面对 Ceph、云硬盘、企业存储、其他存储厂商，只需要大家按照 CSI 标准实现对应驱动。

从运维角度可以这样记：**PV/PVC 是 Kubernetes 给用户看的存储抽象，CSI 是 Kubernetes 和底层存储系统之间的标准接口**。

## ConfigMap：把配置从镜像中分离出来

容器化以后，一个很重要的原则是：镜像尽量保持稳定，环境相关配置不要全部写死在镜像中。例如 Java 应用需要日志级别、文件路径、业务开关、服务地址、功能参数，如果这些配置都直接打进 Jar，再打进 Docker Image，每改一次配置就可能需要修改文件、重新打包、重新构建镜像、重新部署，显然比较麻烦。

ConfigMap 可以理解成：**专门保存非敏感配置数据的 Kubernetes 资源**。最简单的形式就是 `key = value`，例如 `LOG_LEVEL=INFO`、`UPLOAD_PATH=/data/upload`、`FEATURE_ENABLED=true`。这些内容可以放进 ConfigMap，然后 Pod 再读取 ConfigMap，于是应用和配置就实现了解耦。

## ConfigMap 可以怎么进入 Container

ConfigMap 常见使用方式主要有环境变量、命令参数、文件挂载。例如 ConfigMap 中有 `LOG_LEVEL=INFO`，可以让 Container 中出现 `LOG_LEVEL=INFO` 环境变量，也可以把 ConfigMap 挂载成 `/etc/config/application.properties` 文件，让应用正常读取文件。

## 修改 ConfigMap 后是否会自动更新

不能简单记成“修改 ConfigMap，Container 里面马上自动全部更新”。实际要看使用方式。如果 ConfigMap 被作为环境变量注入到 Container，Pod 已经启动以后修改 ConfigMap，现有进程的环境变量不会自动变化，通常需要重新创建 Pod。

如果 ConfigMap 以 Volume 文件方式挂载，Kubernetes 通常会在一段时间后更新挂载文件。但是文件变了，不代表应用程序一定自动重新读取配置，应用是否能够热加载还取决于应用自己的实现。另外，如果使用 `subPath` 挂载 ConfigMap 文件，更新行为还有额外限制。

所以生产环境更准确的理解应该是：**ConfigMap 负责配置分离，不等于应用天然拥有配置中心的动态刷新能力**。这和 Nacos 这类动态配置中心还是有区别的。

## Secret：敏感配置应该放哪里

有些配置不适合放 ConfigMap，例如数据库密码、API Token、证书、私钥、Registry Credential，这些属于敏感数据。Kubernetes 提供 Secret 来管理这类信息。

Secret 和 ConfigMap 的使用方式非常类似，都可以保存键值数据、作为环境变量注入、作为文件挂载到 Pod。区别主要在于语义：**ConfigMap 用于普通配置，Secret 用于敏感配置**。

## Secret 中的 Base64 不是加密

Kubernetes YAML 中经常看到：

```yaml
data:
  password: cGFzc3dvcmQ=
```

这看起来像密码已经被加密，其实 **Base64 只是编码，不是加密**。拿到 Base64 内容后，可以很容易恢复原始内容。所以 Secret 的安全性绝对不能建立在 Base64 上，这是非常重要的认识。

Secret 的安全来自整个 Kubernetes 的安全体系，例如 RBAC 权限控制、限制谁可以读取 Secret、etcd 数据加密、TLS 通信、Namespace 隔离、审计、外部 Secret 管理系统。如果用户拥有 `get secrets` 权限，那么 Secret 是否 Base64 并不能真正阻止他读取内容。从运维角度应该理解成：**Secret 是敏感数据管理对象，不是一个天然的密码保险箱**。

## Downward API：让 Container 知道自己是谁

ConfigMap 和 Secret 的信息来自用户配置，但是有时候应用想知道自己运行在哪个 Pod、Pod 叫什么、属于哪个 Namespace、有什么 Label、当前分配了多少资源。这些信息不是业务提前写死的，而是 Kubernetes 在运行时产生的，这就需要 Downward API。

Downward API 可以理解成：**把 Pod 自身的信息暴露给 Pod 中的 Container**。平时是外部配置进入 Pod，而 Downward API 是 Pod 自身信息进入 Container，也可以理解为 Kubernetes 元信息向下传递到 Container。

## Downward API 可以暴露什么

Downward API 可以暴露 Pod Name、Namespace、Pod IP、Labels、Annotations、资源请求、资源限制等信息。这些信息可以让应用在运行时感知自己处于什么 Kubernetes 环境中。例如应用日志中想增加 `pod-name` 和 `namespace`，便于日志平台区分来自哪一个实例，就可以使用 Downward API。

Downward API 主要可以通过环境变量或者 Volume 文件暴露。例如 Pod Name 进入环境变量，Java Application 读取 `MY_POD_NAME`；也可以把 Pod Metadata 暴露成 Volume 文件，让应用读取文件。

可以记成：**ConfigMap 是外部普通配置给应用，Secret 是外部敏感配置给应用，Downward API 是 Kubernetes 自己的信息给应用**。

## RBAC：谁能操作 Kubernetes

前面的资源解决应用怎么运行，但是 Kubernetes 还有一个很重要的问题：谁能创建 Deployment？谁能删除 Pod？谁可以读取 Secret？谁只能看，不能修改？这就是 Kubernetes 权限管理。

Kubernetes 中非常重要的一套权限模型叫 RBAC，全称 Role-Based Access Control，也就是基于角色的访问控制。RBAC 的核心思想可以拆成两部分：**定义一组权限，然后把这组权限分配给某个人或某个身份**。

## Role 与 RoleBinding

Role 用来定义某个 Namespace 范围内的一组权限。例如允许读取 Pod、允许查看 Service、禁止删除 Deployment。Role 本身只是权限集合，它没有说谁拥有这些权限。

RoleBinding 负责把权限绑定给某个用户、组或者 ServiceAccount。例如 `developer-role -> RoleBinding -> user: wang`，于是 wang 就在这个 Namespace 中获得 `developer-role` 包含的权限。所以可以记成：**Role 定义权限，RoleBinding 分配权限**。

## ClusterRole 与 ClusterRoleBinding

Role 的权限范围主要在 Namespace 内，但 Kubernetes 中还有很多集群级资源，例如 Node、PersistentVolume、Namespace，这些资源本身不属于某一个 Namespace，这个时候需要 ClusterRole。

ClusterRole 可以定义集群级权限，也可以定义对 Namespace 资源的权限模板。最大的理解差异是：**Role 是 Namespace 级权限定义，ClusterRole 可以定义集群级权限，也可以作为跨 Namespace 重用的权限模板**。

ClusterRoleBinding 用于把一个 ClusterRole 授予整个集群范围内的用户、组或 ServiceAccount。例如 `cluster-admin -> ClusterRoleBinding -> admin-user`，意味着这个用户获得 ClusterRole 定义的集群范围权限。

## RoleBinding 可以绑定 ClusterRole

RoleBinding 不只是可以引用 Role，也可以引用 ClusterRole。但是通过 RoleBinding 绑定 ClusterRole 后，权限仍然只在这个 RoleBinding 所在的 Namespace 中生效。例如 ClusterRole `pod-reader` 定义可以读取 Pod，然后在 Namespace `dev` 中创建 RoleBinding 引用 `pod-reader`，用户得到的是 dev Namespace 内读取 Pod 的权限，不是整个集群。

这样一个 ClusterRole 就可以被 dev、test、uat 多个 Namespace 重复使用。

## ClusterRoleBinding 不能绑定 Role

不能理解成 ClusterRoleBinding 可以绑定普通 Role 或 ClusterRole。实际上 **ClusterRoleBinding 引用的是 ClusterRole**。因为普通 Role 本身属于某一个具体 Namespace，而 ClusterRoleBinding 是集群级绑定，所以它不能拿一个 Namespace 内的 Role 去直接扩展成整个集群权限。

## RBAC 可以这样理解

最简单的关系是：

<figure class="devtrail-structure-diagram" aria-label="结构示意"><pre v-pre>Role&#10;   ↓&#10;RoleBinding&#10;   ↓&#10;User / Group / ServiceAccount&#10;&#10;作用范围：Namespace&#10;&#10;ClusterRole&#10;      ↓&#10;ClusterRoleBinding&#10;      ↓&#10;User / Group / ServiceAccount&#10;&#10;作用范围：Cluster</pre></figure>

还有一种常见组合是 `ClusterRole -> RoleBinding -> User`，意思是使用 ClusterRole 定义好的权限模板，但是只授权到当前 Namespace。

## 从运维角度理解 RBAC

实际出现 Forbidden，例如 `User "xxx" cannot list resource "pods"`，不要第一反应去怀疑 Kubernetes 服务坏了，很多时候只是 RBAC 权限不足。这时候应该依次确认当前身份是谁、操作的是哪个资源、哪个 Verb 被拒绝、操作发生在哪个 Namespace、有没有 Role / ClusterRole、有没有 RoleBinding / ClusterRoleBinding。

RBAC 最核心的几个操作通常会看到 `get`、`list`、`watch`、`create`、`update`、`patch`、`delete`。例如 `get pods` 和 `delete pods` 是两个完全不同的权限。所以生产环境不应该为了方便直接给所有人 `cluster-admin`，而应该遵循**最小权限原则**。

## 把这几个资源串起来

存储链路是：

1. Pod
2. PVC
3. PV
4. CSI
5. 实际存储系统

配置链路是 ConfigMap、Secret、Downward API 进入 Pod，再进入 Container。其中 ConfigMap 提供普通配置，Secret 提供敏感配置，Downward API 提供 Kubernetes 运行时信息。

权限链路是 Role / ClusterRole 定义权限，RoleBinding / ClusterRoleBinding 绑定 User / Group / ServiceAccount，解决谁可以操作哪些 Kubernetes 资源。

## Kubernetes 核心资源开始形成体系

一个普通应用可能是 Deployment 创建 ReplicaSet，ReplicaSet 创建 Pod，Pod 中运行 Container。Pod 的配置来自 ConfigMap 和 Secret，Pod 自己的运行信息可以通过 Downward API 提供给 Container。如果应用需要存储，则链路是 `Pod -> PVC -> PV -> Storage`。对外访问则是 `Ingress -> Service -> Pod`。到这里，整个 Kubernetes 对象体系就开始真正串起来了。

## 总结

这一部分虽然概念很多，但是实际上可以清楚地分成三组。存储方面，Volume 解决 Pod / Container 怎么使用存储，PV 解决 Kubernetes 怎么抽象一块持久化存储资源，PVC 解决应用怎么申请存储，CSI 解决 Kubernetes 怎么用统一标准接入不同存储厂商，最重要的链路是 **Pod -> PVC -> PV -> 实际存储**。

配置方面，ConfigMap 保存非敏感配置，Secret 保存密码、Token、证书等敏感信息，但一定记住 Base64 是编码，不是加密。Downward API 解决 Container 怎么获得 Pod 自己的运行时信息。可以记成：**ConfigMap 告诉应用怎么运行，Secret 告诉应用敏感信息是什么，Downward API 告诉应用你现在是谁、在哪里运行**。

权限方面，Role 定义 Namespace 级权限，RoleBinding 把 Role 或 ClusterRole 的权限授权到某个 Namespace，ClusterRole 定义集群级权限或者可复用的权限模板，ClusterRoleBinding 把 ClusterRole 授权到整个集群范围。最终记住：**Role / ClusterRole 负责定义能做什么，RoleBinding / ClusterRoleBinding 负责定义谁拥有这些能力**。
