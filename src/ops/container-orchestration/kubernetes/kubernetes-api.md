---
title: K8s-Kubernetes API
---

# K8s-Kubernetes API

Kubernetes 是一个非常典型的 **API 驱动系统**。我们平时在 Kubernetes 中进行的很多操作，看起来是在执行命令，实际上最终都会转换成对 Kubernetes API 的调用。比如 `kubectl get pods`、`kubectl create`、`kubectl apply`、`kubectl delete` 这些命令本身并不会直接去操作 Pod、Deployment、Service 等资源，kubectl 更像是一个 Kubernetes API 的客户端，它会根据我们输入的命令组织请求，然后把请求发送给 Kubernetes 的 API Server。

```mermaid
flowchart TD
  A["用户输入 kubectl 命令"] --> B["kubectl 读取命令和参数"]
  B --> C["转换成 Kubernetes API 请求"]
  C --> D["发送给 kube-apiserver"]
  D --> E["认证、授权、校验和准入控制"]
  E --> F["查询或修改 Kubernetes 资源"]
```

也就是说，kubectl 只是我们操作 Kubernetes 的一种方式。除了 kubectl 之外，我们还可以使用 Java、Go、Python，甚至直接通过 HTTP 请求去调用 Kubernetes API。因此，从架构角度理解 Kubernetes 时，可以把 **kube-apiserver 看成整个 Kubernetes 控制面的统一入口**。

## Kubernetes 为什么大量使用 API

Kubernetes 中几乎所有资源都可以通过 API 管理，例如 Pod、Deployment、Service、ConfigMap、Secret、Namespace、Node、Job、CronJob、Ingress、Role、ClusterRole。这些资源最终都可以通过 Kubernetes API 创建、查询、修改和删除。所以我们平时所谓的创建 Deployment、删除 Pod、查询 Service、修改 ConfigMap，从 Kubernetes 的角度来看，本质上就是在操作不同类型的 API Resource。

例如 `kubectl get pods` 本质上相当于告诉 Kubernetes：我要查询 Pod 这种资源。`kubectl get deployments` 则相当于：我要查询 Deployment 这种资源。因此 Kubernetes 并不是针对每一种资源单独设计一套完全不同的操作方式，而是把绝大多数资源统一抽象成 API Resource。这也是 Kubernetes 使用方式非常统一的原因：创建、查询、修改、删除，也就是典型的 REST 风格资源管理方式。

## kube-apiserver 是统一入口

Kubernetes 控制平面中有一个非常重要的组件：**kube-apiserver**。它负责对外提供 Kubernetes API，我们平时使用 kubectl 时，真正连接的主要就是 kube-apiserver。

```mermaid
flowchart TD
  U["用户"] --> K["kubectl"]
  K --> A["kube-apiserver"]
  A --> C["Kubernetes 控制面"]
  C --> R["集群资源"]
```

很多时候我们说“操作 Kubernetes 集群”，实际上可以进一步理解为“调用 Kubernetes API Server”。这也是 kube-apiserver 是 Kubernetes 核心组件之一的原因。其他组件之间很多交互同样会围绕 API Server 进行，而不是随意直接修改 Kubernetes 中的数据。这种设计带来的好处是，整个 Kubernetes 有一个统一的控制入口，认证、授权、资源校验、准入控制等能力，也都可以集中在 API Server 这一层完成。

## YAML 中的 apiVersion 到底是什么

以后编写 Kubernetes YAML 时，会经常看到 `apiVersion: apps/v1` 和 `kind: Deployment`，或者 `apiVersion: v1` 和 `kind: Service`。这里的 apiVersion 非常重要，它并不是一个随便填写的固定字段，而是在告诉 Kubernetes：我接下来使用的是哪一个 Kubernetes API。

`apiVersion: apps/v1` 可以拆成两部分：`apps` 表示 API Group，也就是 API 组；`v1` 表示这个 API Group 中使用的 API 版本。所以 `apps/v1` 可以理解为使用 apps API Group 中的 v1 版本。然后 `kind: Deployment` 表示这个 API 下面，我们准备操作的是 Deployment 这种资源。组合起来就是：**我要使用 apps API Group 的 v1 API，创建或者操作一个 Deployment**。

## Kubernetes 的 API Group

Kubernetes 中的 API 很多，如果所有资源全部堆在一个地方，会非常混乱，所以 Kubernetes 对 API 进行了分组，这就是 API Group。例如 `apps`、`batch`、`networking.k8s.io`、`rbac.authorization.k8s.io`、`autoscaling` 都属于不同的 API Group。

Deployment 通常属于 `apps`，Job 和 CronJob 这类批处理资源通常属于 `batch`，Ingress 这类网络资源通常属于 `networking.k8s.io`，RBAC 相关资源则通常属于 `rbac.authorization.k8s.io`。所以以后看到 `apiVersion: apps/v1`，不要只把它当成模板，应该理解成：`apps` 是 API Group，`v1` 是 API Version，Deployment 是这个 API Group 中的一种资源。

## 为什么有些资源只有 v1

还有一种比较特殊的情况，例如 `apiVersion: v1` 和 `kind: Service`，这里为什么没有 `xxx/v1`，而直接就是 `v1`？因为 Kubernetes 有一组比较基础、比较核心的 API，被称为 **Core API Group**。Core API Group 不会在 apiVersion 中显式写出 Group 名称，所以 `apiVersion: v1` 实际上就是 Kubernetes 的核心 API。

很多基础资源都在 Core API Group 中，例如 Pod、Service、ConfigMap、Secret、Namespace、PersistentVolume、PersistentVolumeClaim。因此以后看到 `apiVersion: v1`，可以理解成这是 Kubernetes Core API Group 中的 v1 API；看到 `apiVersion: apps/v1`，则表示这是 apps API Group 中的 v1 API。

## 为什么 Kubernetes API 需要版本

Kubernetes 一直在不断发展，新的功能会不断加入，旧的设计也可能被修改。如果 Kubernetes API 一旦发布以后就永远不能改变，那么随着系统发展，就会产生大量历史设计包袱。所以 Kubernetes 给 API 引入了版本机制。同一个功能在发展的过程中，可能经历 `v1alpha1`、`v1beta1`、`v1`，这代表一个 Kubernetes API 从实验阶段逐渐走向成熟的过程。

```mermaid
flowchart LR
  A["Alpha<br/>实验版本"] --> B["Beta<br/>测试版本"]
  B --> C["Stable<br/>稳定版本"]
```

## Alpha API

Alpha 是非常早期的 API，常见名称类似 `v1alpha1`、`v1alpha2`、`v2alpha1`。Alpha API 的特点通常是功能还不够成熟，可能存在明显问题，API 字段可能发生很大变化，未来可能直接删除，功能本身甚至可能最终不会进入 Kubernetes 正式版本。

因此 Alpha API 更适合测试、尝鲜、研究 Kubernetes 新功能、开发环境验证，一般不建议在生产环境大量依赖。可以把 Alpha 简单理解成：**Kubernetes 官方允许你提前体验的新功能，但是不承诺这个 API 最终一定会按照现在的形式长期存在**。

## Beta API

Beta API 比 Alpha 成熟很多，名称通常类似 `v1beta1`、`v1beta2`、`v2beta1`。Beta 一般说明这个功能已经经过比较多测试，整体设计基本已经确定，功能通常比较稳定，但 API 的一些细节仍然可能调整。

相比 Alpha，Beta API 的稳定性会高很多。某些 Kubernetes 功能在很长一段时间里都可能处于 Beta 状态，因此实际环境中 Beta API 并不是绝对不能使用。特别是在一些功能还没有 Stable API 时，可能只能使用 Beta。但是使用 Beta API 时仍然要注意 Kubernetes 版本升级，因为 Beta API 最终往往会迁移到 Stable API，某些字段可能发生变化。

## Stable API

Stable 就是稳定 API，最典型的版本名称就是 `v1`、`v2`、`v3`，不会再带 `alpha`、`beta` 这类后缀。例如 `apps/v1` 就是稳定 API。Stable API 通常意味着 API 设计已经比较成熟，接口结构不会随意发生大的不兼容修改，Kubernetes 会尽量保证兼容性，生产环境应该优先使用 Stable API。

以后自己编写 Kubernetes YAML，如果一个资源同时存在 `v1beta1` 和 `v1`，一般应该优先使用 `v1`。可以把这三个阶段简单理解成：**Alpha 是实验，Beta 是基本成熟，Stable 是正式稳定**。

## 为什么网上的 YAML 经常不能直接用

学习 Kubernetes 时经常会遇到这种情况：从网上搜索 Deployment、Ingress、CronJob 示例，找到几年前的文章，里面写着 `apiVersion: extensions/v1beta1`，但是拿到现在的新版本 Kubernetes 中执行，可能直接报错。这不一定是 YAML 写错了，很可能是这个 API 已经被 Kubernetes 删除了。

Kubernetes 版本升级过程中，一些旧 API 会经历正常使用、Deprecated、停止推荐使用、最终 Removed。Deprecated 是警告阶段，Removed 才是真正不能使用。所以旧教程中的配置，不一定适合现在的 Kubernetes。

```mermaid
flowchart LR
  A["正常使用"] --> B["Deprecated<br/>废弃提醒"]
  B --> C["Removed<br/>彻底删除"]
```

## Deprecated 是什么

Deprecated 的中文通常理解为废弃，但废弃不一定意味着立刻不能使用。更准确地说，这个 API 已经不推荐继续使用，未来 Kubernetes 会删除它。某个 v1beta1 API 在当前版本中可能仍然可以使用，但 Kubernetes 已经在提醒你不要再继续依赖它，应该迁移到新的 API。

如果一直不处理，等未来升级 Kubernetes 后，这个旧 API 被彻底 Removed，那么对应 YAML 就会直接无法创建资源。所以 **Deprecated 是警告阶段，Removed 才是真正不能使用**。

## 一个典型的 API 升级过程

某个资源早期可能使用 `extensions/v1beta1`，后来迁移到 `apps/v1beta1`，再后来稳定成 `apps/v1`。如果网上一篇非常老的文章还写 `apiVersion: extensions/v1beta1`，直接复制到现代 Kubernetes 环境中就可能报错。

所以以后学习 Kubernetes 时，要逐渐形成一个习惯：看到 apiVersion 时，不要完全相信教程，先看看当前 Kubernetes 版本是多少、这个 API 是否还存在、有没有新的 Stable API。特别是生产环境 Kubernetes 升级之前，更应该检查 Deprecated API。

## Kubernetes 升级前为什么要检查 API

假设当前 Kubernetes 版本还能支持某个旧 API，大量 YAML、Helm Chart、Operator 都在使用这个 API，系统运行完全正常。然后升级到新的 Kubernetes 版本，这个 API 被删除，就可能导致旧 Deployment YAML 无法重新创建、Ingress 配置无法应用、某些 Controller 无法工作、Operator 调 Kubernetes API 失败、CI/CD 发布失败。

所以 Kubernetes 升级不仅仅是把软件版本从旧版本换成新版本，还需要检查旧 API 是否被废弃、旧 API 是否被删除、第三方组件是否依赖这些 API。这也是 Kubernetes 升级过程中一个很重要的兼容性问题。

## Kubernetes API 并不是知道地址就能随便调用

Kubernetes API 非常强大，通过 API 可以删除 Pod、创建 Deployment、读取 Secret、修改 ConfigMap、删除 Namespace、调整权限，甚至对整个集群产生非常大的影响。所以 API Server 不可能允许任何人随便调用。当请求进入 kube-apiserver 时，会经过一系列安全检查，其中最重要的是 Authentication 和 Authorization。

```mermaid
flowchart TD
  R["请求进入 kube-apiserver"] --> A["Authentication<br/>你是谁"]
  A --> B["Authorization<br/>你能干什么"]
  B --> C["Admission / Validation<br/>资源校验与准入"]
  C --> D["查询或修改资源"]
```

## Authentication：认证

认证解决的是当前请求是谁发来的，例如 alice、bob、管理员、某个 ServiceAccount、某个系统组件。API Server 首先需要确认调用者身份，如果连调用者是谁都不知道，后面就无法判断权限。Kubernetes 支持多种认证方式，例如客户端证书、Token、ServiceAccount Token、外部身份系统、OIDC 等。kubectl 调 Kubernetes 时，同样会携带身份信息。

## Authorization：授权

认证之后，Kubernetes 已经知道你是谁，下一步就要判断你能做什么。比如 alice 可以查看 Pod，但是不允许删除 Pod；bob 可以查看 Deployment，但是不能修改 Deployment；管理员可以操作所有资源。这种权限控制就属于 Authorization。

Kubernetes 中非常重要的一套授权机制就是 RBAC，也就是 Role-Based Access Control，基于角色的访问控制。

## RBAC 是什么

RBAC 的核心思想是：**不要直接给每个用户写大量零散权限，而是先定义角色，再把角色授予用户**。例如开发人员角色可以查看 Pod、查看 Deployment、查看 Service，但是不能删除 Namespace、修改 ClusterRole、读取某些 Secret。然后 alice 绑定开发人员角色，就拥有开发人员角色对应权限。

```mermaid
flowchart LR
  A["Role / ClusterRole<br/>定义权限"] --> B["RoleBinding / ClusterRoleBinding<br/>绑定身份"]
  B --> C["User / Group / ServiceAccount"]
```

## 为什么会出现 Forbidden

以后使用 kubectl 时，可能经常看到 Forbidden。这种错误通常意味着你的身份已经认证成功了，Kubernetes 知道你是谁，但是你没有执行这个操作的权限。比如 `kubectl get pods` 正常，但是 `kubectl delete pods xxx` 报 Forbidden，就说明你有查看 Pod 的权限，但是没有删除 Pod 的权限，这通常就是 RBAC 在发挥作用。

## kubeconfig 是干什么的

kubectl 需要知道 Kubernetes API Server 在哪里、连接哪个集群、使用哪个用户、用户的认证凭证是什么、当前使用哪个 Namespace，这些信息通常保存在 kubeconfig 文件中。例如 Kubernetes 控制节点经常会看到 `/etc/kubernetes/admin.conf`，这个文件就是一个 kubeconfig。

kubeconfig 中比较重要的三个概念是 **clusters、users、contexts**。clusters 描述我要连接哪个 Kubernetes 集群，里面通常会保存 API Server 地址、CA 证书、TLS 相关信息；users 描述使用什么身份连接 Kubernetes，里面可能包含客户端证书、客户端私钥、Token 或其他认证信息；context 把 cluster 和 user 组合起来，也就是使用哪个用户连接哪个集群，并默认使用哪个 Namespace。

## kubectl 的完整执行流程

当我们执行 `kubectl get pods`，整个过程可以这样理解：

```mermaid
flowchart TD
  A["kubectl get pods"] --> B["读取 kubeconfig"]
  B --> C["根据当前 context 找到 cluster"]
  C --> D["拿到 kube-apiserver 地址"]
  B --> E["根据当前 context 找到 user"]
  E --> F["读取用户认证凭证"]
  D --> G["请求 kube-apiserver"]
  F --> G
  G --> H["Authentication<br/>确认你是谁"]
  H --> I["Authorization / RBAC<br/>判断能否读取 Pod"]
  I --> J["API Server 执行查询"]
  J --> K["返回 Pod 数据给 kubectl"]
  K --> L["kubectl 格式化为表格"]
```

所以 `kubectl get pods` 看起来只是一条很简单的命令，实际上背后涉及 kubeconfig、API Server、REST API、Authentication、Authorization、RBAC、Resource、API Version 这一整套机制。

## YAML 最终也是在描述 API 请求

我们平时写 `apiVersion: apps/v1`、`kind: Deployment`、`metadata`、`spec`，看起来是在写配置文件，实际上可以换一个角度理解：**我们是在构造一个 Kubernetes API Resource**。`kind: Deployment` 告诉 Kubernetes 这是一个 Deployment，`apiVersion: apps/v1` 告诉 Kubernetes 使用 apps/v1 版本的 Deployment API，metadata 描述这个资源是谁，spec 描述这个资源最终希望变成什么样。

所以 YAML 并不是 Kubernetes 自己发明的一种神秘配置语言，它本质上是在用结构化数据描述 Kubernetes API 对象。

## Kubernetes 是声明式系统

我们写 Deployment YAML，并不是直接告诉 Kubernetes 先创建这个 Pod、然后启动这个容器、然后监听这个端口，而是告诉 Kubernetes：我希望最终状态是这样。例如我希望有 3 个 nginx Pod。Kubernetes 收到这个对象以后，会尝试让实际状态不断靠近我们描述的期望状态。

```mermaid
flowchart TD
  A["YAML"] --> B["API Resource"]
  B --> C["提交给 API Server"]
  C --> D["保存期望状态"]
  D --> E["Controller 发现实际状态和期望状态不同"]
  E --> F["持续调谐"]
  F --> G["实际状态接近期望状态"]
```

这就是 Kubernetes 声明式管理背后的重要思想。

## Kubernetes API 可以这样理解

学习到这里，可以建立一个整体认识：Kubernetes 本质上不是一堆命令组成的系统，kubectl 只是其中一个客户端，真正重要的是 Kubernetes API。kubectl 在调用 API，YAML 在描述 API Object，Controller 在监听和操作 API Object，Operator 也是围绕 API 工作，第三方管理平台也是通过 API 控制 Kubernetes，Java、Go 程序也可以直接使用 Kubernetes Client 调 API。

因此理解 Kubernetes API，对于后面理解 Kubernetes 架构非常重要。

## API 版本最重要的记忆方式

以后看到 `v1alpha1`，可以想到实验阶段；看到 `v1beta1`，可以想到测试阶段、相对成熟但是仍可能变化；看到 `v1`，可以想到稳定版本。

```mermaid
flowchart LR
  A["Alpha"] --> B["Beta"]
  B --> C["Stable"]
  C --> D["Deprecated"]
  D --> E["Removed"]
```

但是要注意，并不是所有 API 都一定严格按照每一步演进，真正使用时仍然应该以当前 Kubernetes 官方文档为准。

## 学习 Kubernetes YAML 时应该养成的习惯

以后从博客、GitHub、教程中复制 Kubernetes YAML 时，建议先关注几个东西。第一，看 apiVersion，尤其是 alpha、beta 以及非常老的 API Group。第二，看文章时间，几年前的 Kubernetes 配置非常可能已经过时。第三，看自己的 Kubernetes 版本，不同 Kubernetes 版本支持的 API 可能不同。第四，尽量优先使用 Stable API，如果已经存在 v1，就不要继续使用已经废弃的 v1beta1。第五，升级 Kubernetes 之前检查 Deprecated API，这对生产环境尤其重要。

## API 和 RBAC 的关系

Kubernetes 的很多权限，实际上最终都可以理解成：谁，可以对什么资源，执行什么 API 操作。比如 alice 可以 `get`、`list`、`watch` Pod，但是不能 `delete` Pod，那么对应关系就是用户经过 RBAC 检查后获得 API 权限，再对 Resource 执行操作。

```mermaid
flowchart LR
  U["用户"] --> R["RBAC"]
  R --> P["API 权限"]
  P --> O["Resource"]
```

所以 RBAC 并不是和 Kubernetes API 分开的两套东西。RBAC 本质上就是在控制：**哪些身份可以调用哪些 Kubernetes API**。

## 最终总结

这一节真正需要掌握的并不是 Kubernetes API 的具体 URL，而是建立几个认识。第一，**Kubernetes 是一个 API 驱动的系统**，我们平时使用 kubectl，最终依然是在调用 kube-apiserver 提供的 Kubernetes API。第二，Kubernetes YAML 中的 apiVersion 非常重要，它表示当前资源使用的是哪个 API Group 和哪个 API Version。第三，Kubernetes API 有生命周期，常见阶段包括 Alpha、Beta、Stable，生产环境应该优先选择 Stable。第四，Kubernetes 不断升级，因此旧 API 可能被 Deprecated，最终可能被彻底删除，所以网上的旧 YAML 不一定能够直接在新 Kubernetes 中使用。

第五，调用 Kubernetes API 不是没有限制的，API Server 会进行认证和授权，认证解决你是谁，授权解决你能做什么。第六，Kubernetes 非常重要的一套权限管理体系就是 RBAC，RBAC 最终控制的是哪个用户可以对哪些 Kubernetes Resource 执行哪些操作。第七，kubectl 通过 kubeconfig 获取集群地址、用户身份、认证信息、当前 context，然后再去调用 kube-apiserver。

最后把这些概念串成一条完整链路：用户执行 kubectl，kubectl 读取 kubeconfig，找到 kube-apiserver，携带用户身份访问 Kubernetes API，API Server 完成认证，RBAC 完成授权，根据 apiVersion 找到对应 API，然后对 Pod、Deployment、Service 等 Resource 进行操作。
