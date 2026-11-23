---
title: K8s-常用命令
---

# K8s-常用命令

kubectl 是 Kubernetes 的命令行客户端，用来与 Kubernetes API Server 交互，并对集群中的资源进行查询、创建、修改和删除。基本关系可以理解成：`kubectl -> Kubernetes API Server -> Kubernetes 资源`。常见示例包括 `kubectl get pods`、`kubectl get deployments`、`kubectl scale deployment nginx --replicas=3`。

## 常用命令

kubectl 的命令很多，但日常使用中不需要全部记住，重点掌握常用命令即可。

| 命令 | 作用 |
| --- | --- |
| get | 查询资源 |
| describe | 查看资源详细信息 |
| apply | 创建或更新资源 |
| create | 创建资源 |
| delete | 删除资源 |
| edit | 在线修改资源 |
| scale | 手动扩容或缩容 |
| rollout | 管理滚动更新 |
| logs | 查看日志 |
| exec | 在容器中执行命令 |
| cp | Pod 与本地之间复制文件 |
| top | 查看 CPU / 内存使用情况 |
| run | 快速创建并运行 Pod |
| explain | 查看 Kubernetes 字段文档 |

查看帮助可以使用 `kubectl --help`，查看某个命令的帮助可以使用 `kubectl scale --help`。

## 常见资源类型与缩写

| 完整名称 | 缩写 |
| --- | --- |
| Pod | po |
| Deployment | deploy |
| Service | svc |
| Namespace | ns |
| Node | no |

例如 `kubectl get pods` 可以简写为 `kubectl get po`，查看 Deployment 可以写 `kubectl get deploy`，查看 Namespace 可以写 `kubectl get ns`，查看 Node 可以写 `kubectl get no`。

## get：查询资源

`get` 用来查询资源。常用命令包括：

```bash
kubectl get po
kubectl get deploy
kubectl get ns
kubectl get no
kubectl get svc
kubectl get all
kubectl get po -A
kubectl get po -n kube-system
```

`kubectl get all` 会查询当前 Namespace 下常见资源，适合快速确认一个应用相关的 Pod、Service、Deployment、ReplicaSet 是否存在。`-A` 表示 `--all-namespaces`，可以跨所有 Namespace 查询资源，例如 `kubectl get po -A`。

## 默认 Namespace

如果执行 `kubectl get po` 没有指定 Namespace，那么默认查询的是 `default` Namespace，等价于 `kubectl get po -n default`。查看所有 Namespace 可以使用：

```bash
kubectl get ns
```

常见结果类似：

<pre class="devtrail-example-output" v-pre><samp>NAME              STATUS
default           Active
kube-system       Active
kube-public       Active
kube-node-lease   Active</samp></pre>

## scale：扩容和缩容

例如当前有一个 Deployment 叫 `nginx`，希望把副本数扩展为 3，可以执行：

```bash
kubectl scale deployment nginx --replicas=3
kubectl scale deploy nginx --replicas=3
```

缩容为 1 可以执行：

```bash
kubectl scale deploy nginx --replicas=1
```

执行后，Deployment 的 `spec.replicas` 会被修改，ReplicaSet 再根据期望副本数创建或删除 Pod。

## 为什么不能直接 scale Pod

Pod 是 Kubernetes 中最基础的运行单元，但 Pod 本身不负责维护副本数量。Deployment 才负责声明“我要维持多少个 Pod”。Deployment 中存在 `spec.replicas`，而单独的 Pod 没有 replicas 的概念。因此扩缩容应该操作 Deployment，例如 `kubectl scale deploy nginx --replicas=3`，而不是直接对 Pod 扩容。

## replicas：期望副本数

如果 Deployment 中配置 `spec.replicas: 3`，表示 Kubernetes 希望始终保持 3 个 Pod。假设当前只有 1 个，期望是 3，实际是 1，Kubernetes 会自动创建另外 2 个。如果当前有 3 个，但修改为 `spec.replicas: 1`，Kubernetes 会删除多余的 Pod。

这体现了 Kubernetes 的核心思想：

1. Desired State
2. Controller 持续协调
3. Actual State

## 查看 Deployment 状态

执行 `kubectl get deploy` 可能看到：

<pre class="devtrail-example-output" v-pre><samp>NAME    READY   UP-TO-DATE   AVAILABLE
nginx   3/3     3            3</samp></pre>

字段含义如下：

| 字段 | 含义 |
| --- | --- |
| READY | 已就绪 Pod 数 / 期望 Pod 数 |
| UP-TO-DATE | 已按照最新配置运行的 Pod 数 |
| AVAILABLE | 当前可正常提供服务的 Pod 数 |

## -o wide：查看详细列表

普通查询可以使用 `kubectl get po`，查看更多信息可以使用：

```bash
kubectl get po -o wide
```

示例：

<pre class="devtrail-example-output" v-pre><samp>NAME        READY   STATUS    IP           NODE
nginx-xxx   1/1     Running   10.244.1.5   node1
nginx-yyy   1/1     Running   10.244.2.8   node2</samp></pre>

通过 `-o wide` 可以看到 Pod IP、Pod 所在 Node 和更多运行信息。Pod 可能被调度到不同的 Node，例如一个 Deployment 下面的多个 Pod 可以分布在 Node1、Node2 等不同节点上。

## describe：查看资源详细信息

查看 Pod 详细信息可以使用：

```bash
kubectl describe pod nginx-xxx
kubectl describe deploy nginx
kubectl describe svc nginx
```

常见信息包括 Name、Namespace、Node、IP、Containers、Image、Port、Environment、Volume、Conditions、Events。排查 Pending、ImagePullBackOff、CrashLoopBackOff、FailedScheduling 等问题时，`describe` 非常常用，其中尤其要关注 **Events**。

## apply：创建或更新资源

最常用的方式是：

```bash
kubectl apply -f deployment.yaml
kubectl apply -f service.yaml
kubectl apply -f ./manifests
kubectl apply -f https://example.com/nginx.yaml
```

如果资源不存在，`apply` 会创建资源；如果资源已经存在，`apply` 会更新资源。因此 apply 更接近“根据 YAML 声明的期望状态，让集群最终变成这个状态”。日常维护 Kubernetes 配置时，推荐把资源写进 YAML，然后使用 `apply` 管理。

## create：创建资源

`create` 更偏向创建一个新资源：

```bash
kubectl create -f nginx.yaml
kubectl create namespace dev
kubectl create deployment nginx --image=nginx:1.27
kubectl create service clusterip nginx --tcp=80:80
```

如果资源已经存在，`create` 通常会报 `AlreadyExists`。`apply` 更适合长期维护 YAML，`create` 更适合临时创建 Namespace、Secret、ConfigMap 或快速生成一个资源。

## create 与 apply 的区别

`create` 关注“创建一个新对象”，资源存在时通常失败；`apply` 关注“提交期望状态”，资源不存在就创建，资源存在就更新。所以正式配置长期维护时，`apply` 通常更加常见。

## delete：删除资源

`delete` 用来删除 Kubernetes 资源。可以按资源类型和名称删除，也可以按 YAML 文件删除：

```bash
kubectl delete pod nginx-xxx
kubectl delete deploy nginx
kubectl delete svc nginx
kubectl delete -f deployment.yaml
kubectl delete -f ./manifests
```

删除 Pod 时要注意，如果这个 Pod 是 Deployment、StatefulSet、DaemonSet 创建的，那么直接删除 Pod 只是删除当前实例，上层控制器会重新创建一个新的 Pod。要真正下线一个 Deployment，应该删除 Deployment 或把副本数缩到 0。

## edit：在线修改资源

`edit` 会打开当前资源的 YAML，保存后直接提交到 Kubernetes API Server：

```bash
kubectl edit deploy nginx
kubectl edit svc nginx
kubectl edit configmap app-config
```

`edit` 适合临时修复和排查，但长期维护不建议只靠它，因为修改内容容易和本地 YAML 脱节。更好的方式是修改仓库中的 YAML，然后执行 `kubectl apply -f xxx.yaml`。

## logs：查看日志

查看 Pod 日志可以使用：

```bash
kubectl logs nginx-xxx
kubectl logs -f nginx-xxx
kubectl logs nginx-xxx --tail=100
kubectl logs nginx-xxx --since=10m
kubectl logs nginx-xxx --previous
```

如果 Pod 内有多个容器，可以指定容器名：

```bash
kubectl logs nginx-xxx -c nginx
```

它和 Docker 中的 `docker logs -f xxx` 作用类似。`--previous` 很重要，如果容器已经重启过，普通 `logs` 看到的是当前容器日志，`--previous` 才能看到上一次容器退出前的日志。

## exec：在容器中执行命令

进入 Pod 中的容器可以使用：

```bash
kubectl exec -it nginx-xxx -- /bin/bash
kubectl exec -it nginx-xxx -- /bin/sh
kubectl exec nginx-xxx -- ls /usr/share/nginx/html
kubectl exec nginx-xxx -- curl -s http://127.0.0.1:80
```

如果镜像没有 Bash，就使用 `/bin/sh`。它可以类比 Docker 中的 `docker exec -it container /bin/bash`。

## cp：Pod 与本地之间复制文件

`cp` 用来在本地和 Pod 之间复制文件，排查配置、导出日志、临时拷贝文件时很常见：

```bash
kubectl cp ./index.html nginx-xxx:/usr/share/nginx/html/index.html
kubectl cp nginx-xxx:/var/log/nginx/access.log ./access.log
kubectl cp ./app.conf nginx-xxx:/etc/app/app.conf -c app
```

Pod 内通常需要有 `tar` 命令，`kubectl cp` 底层会依赖它打包和解包。多容器 Pod 中要用 `-c` 指定容器。

## top：查看 CPU / 内存使用情况

`top` 用来查看 Node 或 Pod 的资源使用情况，通常需要集群安装 Metrics Server：

```bash
kubectl top nodes
kubectl top pods
kubectl top pods -A
kubectl top pod nginx-xxx
kubectl top pod nginx-xxx --containers
```

如果执行时报 `Metrics API not available`，一般说明 Metrics Server 没有安装或没有正常工作。`top` 适合快速判断 CPU、内存是否异常，但它不是完整监控系统，生产环境仍然需要 Prometheus、Grafana 等监控体系。

## run：快速运行 Pod

例如：

```bash
kubectl run nginx --image=nginx
kubectl run curl --image=curlimages/curl -it --rm -- sh
kubectl run busybox --image=busybox:1.36 -it --rm -- sh
```

它可以快速创建一个 Pod，适合临时测试、镜像验证、网络排查、快速实验。正式环境更推荐使用 Deployment、Service、ConfigMap、Secret 等资源配合 `kubectl apply -f xxx.yaml` 进行管理。

## rollout：管理滚动更新

`rollout` 用来查看、暂停、继续、回滚 Deployment 等工作负载的发布过程：

```bash
kubectl rollout status deploy nginx
kubectl rollout history deploy nginx
kubectl rollout undo deploy nginx
kubectl rollout undo deploy nginx --to-revision=2
kubectl rollout pause deploy nginx
kubectl rollout resume deploy nginx
kubectl rollout restart deploy nginx
```

`rollout status` 常用于发布后观察是否成功，`rollout history` 可以查看历史版本，`rollout undo` 可以回滚，`rollout restart` 常用于不改镜像但希望重新滚动一遍 Pod 的场景。

## explain：查看字段说明

如果不知道 YAML 中某个字段是什么意思，可以使用：

```bash
kubectl explain deployment
kubectl explain deployment.spec
kubectl explain pod.spec.containers
kubectl explain deployment.spec.template.spec.containers
```

这个命令相当于 Kubernetes 自带的字段文档。

## 查看资源 YAML

查看 Deployment 当前完整配置可以使用：

```bash
kubectl get deploy nginx -o yaml
```

可能得到类似内容：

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
          image: nginx
```

这对于学习 YAML 非常有帮助。

## spec 与 status

Kubernetes 对象中非常重要的两个概念是 `spec` 和 `status`。`spec` 表示我希望资源变成什么样，例如 `spec.replicas: 3` 表示期望运行 3 个 Pod；`status` 表示当前资源实际上是什么状态，例如 `availableReplicas: 2` 表示当前实际可用副本数是 2。

整体关系可以理解成：

1. spec
2. Desired State
3. Kubernetes Controller
4. 持续协调
5. Actual State
6. status

## scale 为什么会修改 YAML

原来 `spec.replicas: 1`，执行 `kubectl scale deploy nginx --replicas=3` 后，再次查看 `kubectl get deploy nginx -o yaml`，会发现 `spec.replicas` 变成 3。因为 `kubectl scale` 本质上是在修改 `Deployment.spec.replicas`。Controller 发现期望状态发生变化后，会自动创建或删除 Pod。

## 常用排查组合

```bash
kubectl get po
kubectl describe po <pod-name>
kubectl logs <pod-name>
kubectl logs -f <pod-name>
kubectl exec -it <pod-name> -- /bin/sh
kubectl get po -o wide
```

这组命令基本覆盖了 Pod 日常排查的第一轮动作：先看资源是否存在，再看详细事件，再看程序日志，必要时进入容器内部确认环境和文件状态。

## 最值得先掌握的命令

| 命令 | 用途 |
| --- | --- |
| kubectl get | 查看资源 |
| kubectl describe | 查看资源为什么处于当前状态 |
| kubectl logs | 查看程序日志 |
| kubectl exec | 进入容器执行命令 |
| kubectl apply | 部署或更新资源 |
| kubectl delete | 删除资源 |
| kubectl scale | 扩容或缩容 |
| kubectl get xxx -o yaml | 查看完整 Kubernetes 对象 |

## Deployment、ReplicaSet 与 Pod 的关系

这是学习 Kubernetes 时非常重要的一组关系：

<figure class="devtrail-structure-diagram" aria-label="结构示意"><pre v-pre>Deployment&#10;     │&#10;     │ replicas = 3&#10;     ▼&#10;ReplicaSet&#10;     │&#10;     ├──── Pod&#10;     ├──── Pod&#10;     └──── Pod</pre></figure>

通常不直接管理 Pod，而是管理 Deployment。Deployment 负责声明我要几个 Pod、使用什么镜像、Pod 应该具有什么标签、如何更新；ReplicaSet 负责维持指定数量的 Pod；Pod 负责真正运行容器。
