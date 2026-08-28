---
title: K8s-配置管理
---

### 是什么

ConfigMap 是 Kubernetes 里用来存非敏感配置数据的对象，例如配置文件内容、环境变量、命令行参数。Pod 可以把 ConfigMap 挂成卷或注入成环境变量，实现配置与镜像分离，同一镜像在不同环境用不同 ConfigMap 即可。

### 典型用法

- 环境变量：在 Pod 的 `env` 或 `envFrom` 里引用 ConfigMap 的键值。  
- 挂载为文件：用 `volumes` + `volumeMounts` 把 ConfigMap 挂到容器内某路径，应用读文件获取配置。  
- 只读：挂载进 Pod 后为只读，修改 ConfigMap 后需按策略滚动 Pod 才能生效（或支持热更新的实现会周期性重载）。

### 如何使用

1. 从字面量创建：
   1. `kubectl create configmap my-config --from-literal=KEY1=value1 --from-literal=KEY2=value2`
2. 从文件创建：
   1. `kubectl create configmap my-config --from-file=app.conf kubectl create configmap my-config --from-file=dir/`
3. YAML 定义并挂载到 Pod：
   1. `apiVersion: v1 kind: ConfigMap metadata:  name: my-config data:  KEY1: "value1"  app.conf: |    server_port 8080 --- apiVersion: v1 kind: Pod metadata:  name: my-pod spec:  containers:  - name: app    image: myapp    envFrom:    - configMapRef:        name: my-config    volumeMounts:    - name: config-vol      mountPath: /etc/config  volumes:  - name: config-vol    configMap:      name: my-config`
4. 常用命令：
   1. `kubectl get configmap kubectl describe configmap my-config kubectl edit configmap my-config`

### 是什么

Secret 是 Kubernetes 里用来存敏感数据的对象，如密码、Token、证书。数据以 Base64 编码存储（仅编码，非加密）；RBAC 可限制谁可读 Secret。Pod 通过环境变量或挂载卷使用 Secret，避免把密码写进镜像或普通 ConfigMap。

### 与 ConfigMap 的区别

| 对比项   | ConfigMap            | Secret                          |
| -------- | -------------------- | ------------------------------- |
| 用途     | 非敏感配置           | 敏感信息（密码、密钥、证书）    |
| 存储     | 明文（可存大块配置） | Base64（etcd 中仍建议配合加密） |
| 使用方式 | 环境变量、挂载文件   | 环境变量、挂载文件              |

### 如何使用

1. 从字面量创建（会 Base64 编码）：
   1. `kubectl create secret generic my-secret --from-literal=password=mypass --from-literal=user=admin`
2. 从文件创建（如证书）：
   1. `kubectl create secret tls my-tls --cert=tls.crt --key=tls.key`
3. 在 Pod 里用环境变量或挂载：
   1. `spec:  containers:  - name: app    env:    - name: DB_PASSWORD      valueFrom:        secretKeyRef:          name: my-secret          key: password    volumeMounts:    - name: certs      mountPath: /etc/certs      readOnly: true  volumes:  - name: certs    secret:      secretName: my-tls`
4. 常用命令：
   1. `kubectl get secret kubectl describe secret my-secret`

### 是什么

Subpath 覆盖问题指的是：用 `volumeMounts.subPath` 把卷中的某一个子路径挂到容器里时，如果该子路径在宿主机/卷上原本不存在，或已存在且非空，可能导致：

- 挂载后覆盖了容器内该路径下原有内容（例如覆盖了应用自带的默认配置）；  
- 或者期望“只挂子目录”却挂成了空目录/错误目录，应用读不到预期文件。

### 注意点

- 使用 `subPath` 时，要明确卷里是否已有该子路径，以及容器内挂载点是否已有重要文件，避免误覆盖。  
- 若卷是只读的，且子路径不存在，部分环境可能挂载失败或挂成空目录。  
- 修改 `subPath` 引用的内容后，往往需要重启 Pod 才能生效（与“整卷挂载”的某些热更新行为不同）。

### 如何使用与规避覆盖

- 正确用法：确保卷里已有该子路径，且容器内挂载点不会覆盖重要文件；或挂到空目录。
- 示例（只挂 ConfigMap 里某个 key 对应的文件）：
  - `volumeMounts: - name: config-vol  mountPath: /etc/app/special.conf  subPath: special.conf`
- 避免：不要把 `subPath` 挂到容器内已有关键配置的路径（如 `/etc/nginx/nginx.conf`）且卷里该路径会覆盖原文件；必要时先备份或挂到新目录。

## HostPath

### 是什么

HostPath 是一种卷类型，把节点（宿主机）上的某条路径挂进 Pod 的容器里。Pod 在该节点上运行时，访问该卷即访问该节点上的真实目录或文件。

### 用途与注意

- 用途：访问节点上的日志、二进制、设备，或与宿主机强绑定的数据（如某些监控、节点代理）。  
- 注意：数据在某一台节点上，Pod 换节点就换盘；权限和路径在不同节点可能不一致；有安全与可移植性风险，多用于 DaemonSet、监控等与节点强相关的场景。

### 如何使用

在 Pod 里声明 `volumes` 和 `volumeMounts`，类型选 `hostPath`：

```YAML
spec:
  containers:
  - name: app
    volumeMounts:
    - name: host-log
      mountPath: /var/log/app
  volumes:
  - name: host-log
    hostPath:
      path: /data/app-logs
      type: DirectoryOrCreate
```

hostPath 的 type：`DirectoryOrCreate`、`Directory`、`FileOrCreate`、`File` 等，按需选择。

## EmptyDir

### 是什么

EmptyDir 是一种临时卷，随 Pod 创建而在节点上创建一个空目录，Pod 删除后该目录及其内容一并删除。同一 Pod 内多个容器可共享同一个 EmptyDir，适合做临时工作目录、缓存、多容器共享数据。

### 特点

- 生命周期与 Pod 一致，不持久化。  
- 可放在内存（`medium: Memory`）做 tmpfs，或放在节点磁盘（默认）。  
- 不涉及 PV/PVC，无需存储插件。

### 如何使用

在 Pod 的 `volumes` 里声明 `emptyDir`，可选 `medium: Memory`：

```YAML
spec:
  containers:
  - name: app
    volumeMounts:
    - name: cache
      mountPath: /cache
  volumes:
  - name: cache
    emptyDir:
      sizeLimit: 1Gi
```

​      *# medium: Memory   # 可选：用内存做 tmpfs*

无需提前创建任何 PV/PVC，创建 Pod 时自动在节点上建空目录，Pod 删则删。

---

## NFS

### 是什么

NFS（Network File System） 是网络文件系统。在 Kubernetes 里，可以把远程 NFS 服务器上的某个目录挂载到 Pod 中，使多个 Pod、多节点共享同一份数据。  
需在节点上能挂载该 NFS（安装 nfs-utils 等），或在 Pod 里用 NFS 驱动挂载。

### 典型用途

- 共享只读资源（如静态资源、配置）。  
- 多 Pod 读写同一目录（需应用自己处理并发与锁）。  
- 作为简单持久化存储，不依赖云盘或分布式存储。

### 如何使用

1. 节点需能挂 NFS（安装 `nfs-utils`，能 `mount -t nfs ...`）。
2. 创建 PV（指向 NFS 服务器）：
   ```yaml
   apiVersion: v1
   kind: PersistentVolume
   metadata:
     name: nfs-pv
   spec:
     capacity:
       storage: 10Gi
     accessModes:
     - ReadWriteMany
     nfs:
       server: 192.168.1.100
       path: /exports/data
   ```

1. 创建 PVC 绑定该 PV（storageClassName 留空或与 PV 一致），再在 Pod 的 `volumes` 里引用该 PVC：
   1. `volumes: - name: data  persistentVolumeClaim:    claimName: my-pvc`
