---
title: K8s-操作
---

#  K8s-操作

## 在 Worker 节点配置 kubectl

### 1. 将 master 节点中的 kubeconfig 文件拷贝到 worker 节点

将 master 节点中 `/etc/kubernetes/admin.conf` 拷贝到需要运行 kubectl 的服务器的 `/etc/kubernetes` 目录中：

```Bash
# 拷贝到 node1
scp /etc/kubernetes/admin.conf root@192.168.0.105:/etc/kubernetes

# 拷贝到 node2
scp /etc/kubernetes/admin.conf root@192.168.0.119:/etc/kubernetes
```

### 2. 在对应的服务器上配置环境变量

在 worker 节点上配置 `KUBECONFIG` 环境变量：

```Bash
# 配置环境变量
echo "export KUBECONFIG=/etc/kubernetes/admin.conf" >> ~/.bash_profile

# 使环境变量生效
source ~/.bash_profile
```

验证配置：

```Bash
# 验证 kubectl 是否能正常工作
kubectl get nodes

# 查看当前配置
echo $KUBECONFIG
```

## 命令文档

https://kubernetes.io/zh-cn/docs/reference/kubectl/generated/kubectl/

## k8s api 版本

Kubernetes API 资源在发展过程中，会经历三个稳定性阶段：

| 阶段                      | 标志     | 特点                                               | 是否推荐生产环境    |
| ------------------------- | -------- | -------------------------------------------------- | ------------------- |
| Alpha                     | v1alpha1 | 实验性特性，可能有重大变动，缺少严格测试           | 不建议              |
| Beta                      | v1beta1  | 功能较成熟，经过测试，可选默认启用，可能有小幅变动 | 测试/预发布环境可用 |
| GA (General Availability) | v1       | 稳定正式版，API 不会随意破坏向后兼容               | 推荐生产环境        |

生成一般使用 stable  和 ga

## 探针技术

探针（Probe） 是 Kubernetes 用于监控 Pod 内容器运行状态的机制。kubelet 会定期对容器执行探测，根据结果判断容器是否存活、是否就绪，从而决定是否重启容器或是否将流量转发到该 Pod。

### 为什么需要探针

- 探测容器内应用是否真正在运行：容器进程可能还在，但应用已死锁、假死或无法正常响应，探针能发现这类问题。
- 探测失败时的行为：若探测失败，kubelet 会根据配置的重启策略（restartPolicy） 对容器执行重启（针对 Liveness 失败）或从 Service 端点摘除（针对 Readiness 失败）。
- 不配置探针时：若不配置探针，Kubernetes 只会根据容器主进程是否退出来判断是否重启，不会主动做“应用是否健康”的探测。因此进程未退出但应用已不可用的情况，不会触发重启，可能造成长时间不可用。

### 探针分类

| 探针类型           | 作用                        | 失败时行为                                                   |
| ------------------ | --------------------------- | ------------------------------------------------------------ |
| StartupProbe   | 判断应用是否已完成启动      | 失败次数达到阈值后重启容器；通过后才会启用 LivenessProbe 和 ReadinessProbe |
| LivenessProbe  | 判断容器是否还“活着”        | 失败后按重启策略重启容器，不影响流量分发，仅容器自身重启 |
| ReadinessProbe | 判断 Pod 是否准备好接收流量 | 失败的 Pod 会从 Service 的 Endpoints 中移除，不会接收新请求，直到再次探测成功 |

执行顺序：StartupProbe 通过之前，LivenessProbe 和 ReadinessProbe 不会生效；StartupProbe 通过后，才按配置周期执行 Liveness 与 Readiness。

### 特殊情况：未配置 Startup 探针可能踩坑

现象：没有配置 StartupProbe 时，LivenessProbe 和 ReadinessProbe 会在容器启动后、经过 `initialDelaySeconds` 就开始执行。若应用启动较慢（例如 JVM 预热、加载大量配置、等待数据库连接、初始化缓存等），在应用真正能响应健康检查之前，Liveness 可能已经连续失败并达到 `failureThreshold`。

后果：

- kubelet 认为容器“不健康”，按 `restartPolicy` 重启容器。
- 重启后应用再次慢启动，仍未在 Liveness 超时前就绪，又会再次被重启。
- 容易形成 CrashLoopBackOff：Pod 反复重启，应用永远起不来。

解决方式：为启动慢的应用配置 StartupProbe，并让“允许的启动时间”足够长（例如 `failureThreshold * periodSeconds` 大于应用实际启动时间）。在 StartupProbe 通过之前，LivenessProbe 和 ReadinessProbe 不会生效，从而避免启动期被误判为死掉而重启。

| 场景          | 建议                                                         |
| ------------- | ------------------------------------------------------------ |
| 应用秒级启动  | 可不配 StartupProbe，仅用 Liveness/Readiness。               |
| 应用启动 30s+ | 建议配 StartupProbe，或把 Liveness 的 `initialDelaySeconds` 调大（不推荐，不如 Startup 清晰）。 |
| Java/大型应用 | 强烈建议 StartupProbe，并预留足够 `failureThreshold * periodSeconds`。 |

### 探测类型

| 类型                | 说明                                   | 判定条件                         |
| ------------------- | -------------------------------------- | -------------------------------- |
| ExecAction      | 在容器内执行指定命令                   | 命令退出码为 0 则认为成功        |
| TcpSocketAction | 对容器指定端口发起 TCP 连接            | 端口可连通则认为成功             |
| HttpGetAction   | 对容器指定端口和路径发起 HTTP GET 请求 | 状态码在 200～399 之间则认为成功 |

### 探测参数配置

| 参数                  | 说明                                 | 示例 |
| --------------------- | ------------------------------------ | ---- |
| `initialDelaySeconds` | 容器启动后，首次执行探测前等待的秒数 | `60` |
| `timeoutSeconds`      | 单次探测的超时时间（秒）             | `2`  |
| `periodSeconds`       | 探测间隔时间（秒）                   | `5`  |
| `successThreshold`    | 连续成功多少次视为“成功”             | `1`  |
| `failureThreshold`    | 连续失败多少次视为“失败”             | `2`  |

### 使用示例

#### 完整 Pod 示例（含三种探针）

```YAML
apiVersion: v1
kind: Pod
metadata:
  name: nginx-demo
  labels:
    type: app
    version: 1.0.0
  namespace: default
spec:
  containers:
  - name: nginx
    image: nginx
    imagePullPolicy: IfNotPresent
    command:
    - nginx
    - -g
    - 'daemon off;'
    workingDir: /usr/share/nginx/html
    ports:
    - name: http
      containerPort: 80
      protocol: TCP
    env:
    - name: JVM_OPTS
      value: '-Xms128m -Xmx128m'
    resources:
      requests:
        cpu: 100m
        memory: 128Mi
      limits:
        cpu: 200m
        memory: 256Mi

​    *# 启动探针：避免应用刚启动就被误判为“死掉”而被重启*

​    startupProbe:

​      httpGet:

​        path: /              *# 实际部署时请改为应用的健康检查路径*

​        port: 80

​      failureThreshold: 3

​      periodSeconds: 10

​      successThreshold: 1

​      timeoutSeconds: 5

​    *# 存活探针：失败则按 restartPolicy* *重启容器*

​    livenessProbe:

​      httpGet:

​        path: /

​        port: 80

​      initialDelaySeconds: 60

​      timeoutSeconds: 2

​      periodSeconds: 5

​      successThreshold: 1

​      failureThreshold: 2

​    *# 就绪探针：不健康的 Pod 不会接收 Service 流量*

​    readinessProbe:

​      httpGet:

​        path: /

​        port: 80

​      initialDelaySeconds: 10

​      timeoutSeconds: 2

​      periodSeconds: 5

​      successThreshold: 1

​      failureThreshold: 2

  restartPolicy: OnFailure

```

#### 其他探测类型示例

Exec 方式：

```yaml
livenessProbe:
  exec:
    command:
    - cat
    - /tmp/healthy
  initialDelaySeconds: 5
  periodSeconds: 10
```

TcpSocket 方式：

```YAML
livenessProbe:
  tcpSocket:
    port: 80
  initialDelaySeconds: 15
  periodSeconds: 20
```

### 注意事项

1. 健康检查路径：HttpGet 的 `path` 必须是应用实际提供的健康检查接口（如 `/health`、`/ready`），否则会一直失败导致重启或从不就绪。
2. Startup 与 Liveness：启动慢的应用建议配置 StartupProbe，并设置足够的 `failureThreshold * periodSeconds`，避免启动期间被 Liveness 误杀。
3. 资源与频率：探针会占用一定 CPU/网络，高频率探测可能增加负载，可根据业务调整 `periodSeconds` 和 `timeoutSeconds`。
4. Deployment/StatefulSet：上述探针配置同样可写在 Deployment、StatefulSet 等资源的 `spec.template.spec.containers` 中，用于控制 Pod 行为。

## Pod 生命周期
