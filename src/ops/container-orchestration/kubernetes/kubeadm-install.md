---
title: K8s-kubeadm 集群安装
---

# 从零搭建 Kubernetes 与 KubeSphere 兼容集群：基于 kubeadm、containerd 与 Calico 的实验指南

> 本文固定使用 Ubuntu 24.04.3 LTS ARM64、Kubernetes v1.30.14、containerd v1.7.32、runc v1.3.5、Calico v3.29.5 与 KubeSphere v4.1.3。选择 Kubernetes v1.30.14，是因为它是 KubeSphere v4.1.3 官方测试范围 v1.21–v1.30 中最高且最后一个补丁版本；选择 Calico v3.29.5，是因为 Calico v3.29 的官方测试范围覆盖 Kubernetes v1.29–v1.31。
>
> 必须注意：Kubernetes v1.30 已于 2025-07-15 结束上游维护，KubeSphere v4.1.3 的操作系统支持列表也只写到 Ubuntu 22.04。因此，这是一套为了学习和验证 KubeSphere 而建立的兼容实验环境，不能作为 2026 年新建生产集群的版本基线。
>
> 版本基线核对日期：2026-08-03。

## 写在前面

在实际搭建 Kubernetes 集群时，我通常不会上来就执行 `kubeadm init`。初始化失败看起来像是 kubeadm 的问题，根因却经常出在更底层：节点 IP 变化、Swap 没有关闭、时间不同步、CRI 没有启用、Pod 网段与现有网络重叠，或者镜像仓库无法访问。

kubeadm 能帮我们建立一个符合 Kubernetes 基本约定的集群，但它不会替我们准备服务器、规划网络、安装容器运行时，也不会自动选择和部署 CNI。理解这些边界，比记住一组命令更重要。

本文以三个控制平面节点和三个 Worker 节点为例，完成以下工作：

- 规划 Node、Pod 与 Service 三层网络；
- 准备 Ubuntu 24.04.3 ARM64 节点环境；
- 安装并配置 containerd；
- 安装固定版本的 kubeadm、kubelet 和 kubectl；
- 建立 API Server 高可用入口；
- 初始化第一个控制平面并扩容为三成员 stacked etcd；
- 安装 Calico 并将三个 Worker 加入集群；
- 通过 DNS、Deployment 和 NodePort 验证集群；
- 安装 KubeSphere Core，并验证控制台与基础工作负载；
- 使用真实故障现象建立排查路径。

这套拓扑消除了单控制平面和单 etcd 实例的单点，但“拓扑高可用”不等于“版本仍受支持”。本文为了满足 KubeSphere v4.1.3 的版本边界而使用已经 EOL 的 Kubernetes v1.30，只适合隔离的学习和兼容验证环境。

## kubeadm 在集群中负责什么

Kubernetes 集群由控制平面和工作节点组成。

控制平面负责维护集群期望状态：

- `kube-apiserver` 提供统一 API，是集群通信入口；
- `etcd` 保存集群状态；
- `kube-scheduler` 为待运行的 Pod 选择节点；
- `kube-controller-manager` 持续协调实际状态与期望状态。

Worker 节点负责运行工作负载：

- `kubelet` 接收 PodSpec，管理本节点上的 Pod；
- `containerd` 通过 CRI 接收 kubelet 请求，拉取镜像并创建容器；
- `kube-proxy` 实现 Service 转发规则；
- Calico 为 Pod 分配地址并建立跨节点网络。

调用关系可以简化为：

<figure class="devtrail-structure-diagram" aria-label="结构示意"><pre v-pre>kubectl&#10;  │&#10;  ▼&#10;kube-apiserver&#10;  │&#10;  ├── scheduler / controller-manager / etcd&#10;  │&#10;  ▼&#10;节点 kubelet&#10;  │ CRI&#10;  ▼&#10;containerd&#10;  │ OCI&#10;  ▼&#10;runc / Linux 容器</pre></figure>

kubeadm 不是 Kubernetes 本身，也不是长期运行的守护进程。它提供的是集群引导工具：

- `kubeadm init` 生成证书和 kubeconfig，创建控制平面静态 Pod，并部署 CoreDNS、kube-proxy；
- `kubeadm join` 完成节点发现、TLS Bootstrap 和 kubelet 注册；
- `kubeadm token` 管理节点加入凭据；
- `kubeadm reset` 清理本机由 init 或 join 产生的状态；
- `kubeadm upgrade` 协助执行集群升级。

kubeadm 不负责服务器供应、操作系统加固、容器运行时安装、CNI 选择、持久化存储、监控、日志和业务发布。

## 环境与拓扑规划

本文使用以下固定软件组合：

| 项目 | 选择 |
| --- | --- |
| 操作系统 | Ubuntu 24.04.3 LTS ARM64 |
| Kubernetes | v1.30.14（已 EOL，仅用于 KubeSphere 兼容实验） |
| 集群初始化 | kubeadm |
| 容器运行时 | containerd v1.7.32 |
| CRI Socket | `/run/containerd/containerd.sock` |
| OCI Runtime | runc v1.3.5 |
| 网络插件 | Calico v3.29.5 |
| 包管理工具 | Helm v3.21.0 |
| 集群管理平台 | KubeSphere v4.1.3 / ks-core Chart v1.1.4 |
| Pod CIDR | `10.244.0.0/16` |
| Service CIDR | `10.96.0.0/12` |
| API Server 高可用入口 | `10.211.55.100:8443` |

下面的地址不是随手填写的示例，而是根据 Parallels 虚拟机网卡 MAC 与本机 DHCP 租约在 2026-08-03 实际匹配得到的结果。Parallels 显示名保留现状；进入 Ubuntu 后，使用更适合 Kubernetes 的主机名：控制平面沿用 `master`，工作节点统一使用 `worker`，不再把 `slave` 作为 Linux 主机名。

| Parallels 显示名 | Kubernetes 主机名 | 角色 | 网卡 MAC | Node IP | 建议配置 |
| --- | --- | --- | --- | --- | --- |
| Ubuntu 24.04.3 ARM64-master1 | k8s-master1 | control-plane | `00:1C:42:39:36:14` | `10.211.55.11` | 4 CPU、8 GB 内存、100 GB SSD |
| Ubuntu 24.04.3 ARM64-master2 | k8s-master2 | control-plane | `00:1C:42:1E:FD:95` | `10.211.55.12` | 4 CPU、8 GB 内存、100 GB SSD |
| Ubuntu 24.04.3 ARM64-master3 | k8s-master3 | control-plane | `00:1C:42:37:50:6F` | `10.211.55.13` | 4 CPU、8 GB 内存、100 GB SSD |
| Ubuntu 24.04.3 ARM64-slave1 | k8s-worker1 | worker | `00:1C:42:AF:B5:5E` | `10.211.55.14` | 4 CPU、8 GB 内存、100 GB SSD |
| Ubuntu 24.04.3 ARM64-slave2 | k8s-worker2 | worker | `00:1C:42:3C:8A:10` | `10.211.55.16` | 4 CPU、8 GB 内存、100 GB SSD |
| Ubuntu 24.04.3 ARM64-slave3 | k8s-worker3 | worker | `00:1C:42:4A:BB:2C` | `10.211.55.15` | 4 CPU、8 GB 内存、100 GB SSD |

这里最容易看错的是后两台：`slave2` 当前对应 `.16`，`slave3` 当前对应 `.15`。不要根据虚拟机编号猜 IP，应以 MAC 地址为准。

`10.211.55.100` 是本文为 API Server 规划的虚拟 IP（VIP），不属于任何单台机器。当前 DHCP 租约中没有 `.100`，但 Parallels Shared 网络的 DHCP 地址池覆盖整个 `10.211.55.0/24`，所以“当前空闲”不等于“已经保留”。搭建集群前必须固定六台节点地址，并确保 DHCP 不会把 `.100` 分给其他设备。

2 CPU、2 GB 内存只是 kubeadm 的基础门槛，不是生产容量建议。控制平面的 etcd 对磁盘延迟非常敏感，应使用稳定的 SSD；Worker 容量需要根据系统 Pod、业务 Request、峰值、镜像和日志占用量留出冗余，并单独评估 `/var/lib/containerd`、`/var/lib/kubelet` 与日志增长。

### 版本兼容关系

这三个项目不是通过“版本号必须相同”来判断兼容。kubelet 通过 CRI v1 调用 containerd，Calico 通过 Kubernetes API 与 CNI 规范工作，因此需要分别检查接口和官方测试矩阵：

| 组件 | 本文版本 | 兼容依据 | 维护边界 |
| --- | --- | --- | --- |
| Kubernetes | v1.30.14 | KubeSphere v4.1.3 官方测试范围为 v1.21–v1.30；三件套使用相同 minor 与 patch | 已于 2025-07-15 EOL，不再接收安全修复 |
| KubeSphere | v4.1.3 / Core Chart v1.1.4 | 官方环境要求支持 Kubernetes v1.21–v1.30 | Ubuntu 24.04 未列入该版本 OS 支持表，ARM64 扩展需逐个验证 |
| containerd | v1.7.32 | 提供 Kubernetes v1.30 所需的 CRI v1，使用 config version 2 | 采用 1.7 分支当前安全修复版本 |
| runc | v1.3.5 | containerd v1.7.32 官方 CI 固定测试版本 | 随 containerd 分支的 `script/setup/runc-version` 核对 |
| Calico | v3.29.5 | Calico v3.29 官方测试 Kubernetes v1.29、v1.30、v1.31 | 本文交集为 Kubernetes v1.30 |
| Helm | v3.21.0 | KubeSphere v4.1 使用 Helm 3 安装 Core Chart | Helm 3 已进入维护末期，仅随本实验基线使用 |
| pause | 3.9 | Kubernetes v1.30.14 的 kubeadm 源码默认值 | 跟随 kubeadm 配置维护 |
| CoreDNS | v1.11.3 | Kubernetes v1.30.14 的 kubeadm 源码默认值 | 由 kubeadm 部署 |
| etcd | 3.5.15-0 | Kubernetes v1.30.14 的 kubeadm 支持映射 | 由 kubeadm 以静态 Pod 部署 |

Ubuntu 24.04 LTS 使用的内核版本满足 Calico 对 Linux 内核的要求，ARM64 也是 Calico 支持的架构；但 KubeSphere v4.1.3 的官方操作系统列表只写到 Ubuntu 22.04。本文保留实际的 Ubuntu 24.04.3 ARM64 环境，并把这项差异作为需要实测的风险，而不是把它包装成官方支持。

### 理解三类网络

部署前必须区分三类地址：

| 网络 | 示例 | 用途 |
| --- | --- | --- |
| Node 网络 | `10.211.55.0/24` | 服务器之间以及 kubelet 与 API Server 之间通信 |
| Pod 网络 | `10.244.0.0/16` | Calico 为 Pod 分配地址并实现跨节点通信 |
| Service 网络 | `10.96.0.0/12` | Kubernetes 为 ClusterIP Service 分配虚拟地址 |

三段网络不能互相重叠，也不能与办公室网络、数据中心路由、VPN、云 VPC 或容器宿主机已有网段冲突。

`--pod-network-cidr` 不只是一个随意填写的参数。它定义集群 Pod 地址空间，并参与节点 PodCIDR 分配；Calico 的 IPPool 必须使用同一网段。两边不一致时，常见现象包括 Node 长时间 `NotReady`、Pod 无法跨节点通信以及 CoreDNS 无法正常工作。

### 网络与防火墙边界

实验阶段如果决定暂时关闭 UFW，必须先确认节点位于受控内网：

```bash
sudo ufw disable
sudo ufw status

ansible k8s \
-i inventory.ini \
-b \
--ask-become-pass \
-m shell \
-a "ufw disable && ufw status"
```

生产环境不应把“关闭防火墙”当成长期方案。至少需要根据实际拓扑放通以下流量：

| 方向 | 协议与端口 | 用途 |
| --- | --- | --- |
| 所有节点到 VIP | TCP 8443 | HAProxy 提供的 API Server 高可用入口 |
| HAProxy 到三个控制平面 | TCP 6443 | Kubernetes API Server |
| 控制平面内部 | TCP 2379-2380 | etcd 客户端与成员通信 |
| 控制平面到所有节点 | TCP 10250 | kubelet API |
| 控制平面内部 | TCP 10257、10259 | Controller Manager、Scheduler |
| 三个控制平面之间 | IP 协议 112 | Keepalived VRRP（本文使用 unicast peer） |
| 访问 Worker | TCP/UDP 30000-32767 | 默认 NodePort 范围 |
| Calico 节点之间 | TCP 179 | BGP 节点互联，使用 BGP 时需要 |
| Calico 节点之间 | IP 协议 4 | 默认 IP-in-IP 封装场景 |

还需要保证 DNS、NTP 和镜像仓库的出站访问。Calico 的端口与协议取决于最终选用的 BGP、IP-in-IP 或 VXLAN 模式，安全组和物理防火墙必须与实际数据面保持一致。

Ubuntu 默认使用 AppArmor，不需要执行 CentOS/RHEL 环境中的 SELinux 命令，也不建议为了安装 Kubernetes 关闭 AppArmor。

## 准备所有节点

除特别说明外，本节命令需要在六台节点上执行。

### 更新软件索引并安装基础工具

先准备证书、下载、签名和时间同步工具：

```bash
sudo apt-get update
sudo apt-get install -y \
  ca-certificates \
  curl \
  gpg \
  systemd-timesyncd


ansible all \
-i inventory.ini \
-b \
--ask-become-pass \
-m apt \
-a "update_cache=yes name=ca-certificates,curl,gpg,systemd-timesyncd state=present"
```

不要在安装窗口内无计划地执行完整系统大版本升级。生产环境通常先建立补丁基线，在测试节点验证内核和依赖更新，再按批次滚动到集群节点。

### 设置唯一主机名

分别在六台节点执行对应命令：

```bash
# 控制平面节点
sudo hostnamectl set-hostname master1
sudo hostnamectl set-hostname master2
sudo hostnamectl set-hostname master3

# Worker 节点
sudo hostnamectl set-hostname slave1
sudo hostnamectl set-hostname slave2
sudo hostnamectl set-hostname slave3

ansible all \
-i inventory.ini \
-b \
-m hostname \
--ask-become-pass \
-a "name={{ inventory_hostname }}"
```

上述六条命令不是在同一台机器上全部执行；每台机器只执行与自己角色对应的一条。

验证当前节点：

```bash
hostnamectl --static
hostname -I
```

主机名必须唯一。如果虚拟机来自同一模板，还要确认 `/etc/machine-id` 不重复。machine-id 应在节点第一次加入集群前处理；已经加入集群的节点不能随意重置身份。

```bash
cat /etc/machine-id

ansible all \
-i inventory.ini \
-b \
--ask-become-pass \
-m shell \
-a 'echo $(hostname): $(cat /etc/machine-id)'
```

## 删除旧 machine-id

Ansible 批量：

```shell
ansible all \
-i inventory.ini \
-b \
--ask-become-pass \
-m shell \
-a "rm -f /etc/machine-id"
```

------

## 重新生成

执行：

```shell
ansible all \
-i inventory.ini \
-b \
--ask-become-pass \
-m shell \
-a "systemd-machine-id-setup"
```

输出类似：

> Initializing machine ID from random generator.

### 再次验证

```shell
ansible all \
-i inventory.ini \
-b \
--ask-become-pass \
-m shell \
-a 'echo $(hostname): $(cat /etc/machine-id)'
```







没有内部 DNS 时，可以在所有节点的 `/etc/hosts` 中维护一致映射：

```text

10.211.55.11  master1
10.211.55.12  master2
10.211.55.13  master3
10.211.55.14  slave1
10.211.55.16  slave2
10.211.55.15  slave3
```

准备 hosts 文件（推荐）

在你的 Ansible 控制机（Mac）创建：

```
mkdir -p ~/k8s-ansible/files

vim ~/k8s-ansible/files/hosts
```

内容：

```
127.0.0.1 localhost

10.211.55.100 k8s-api

10.211.55.11  k8s-master1
10.211.55.12  k8s-master2
10.211.55.13  k8s-master3

10.211.55.14  k8s-worker1
10.211.55.15  k8s-worker2
10.211.55.16  k8s-worker3
```

使用 Ansible 分发

执行：

```
ansible all \
-i inventory.ini \
-b \
--ask-become-pass \
-m copy \
-a "src=files/hosts dest=/etc/hosts owner=root group=root mode=0644"
```

执行效果：

<pre class="devtrail-example-output" v-pre><samp>master1 | CHANGED
master2 | CHANGED
master3 | CHANGED
worker1 | CHANGED
worker2 | CHANGED
worker3 | CHANGED</samp></pre>

说明：

六台机器 `/etc/hosts` 已同步。

批量验证：

```
 ansible all \
-i inventory.ini \
-b \
--ask-become-pass \
-m shell \
-a 'sudo getent hosts master1 master2 slave1'
```

测试网络

例如：

```
ansible all \
-i inventory.ini \
-b \
--ask-become-pass \
-m shell \
-a 'ping -c 2 master1'
```





### 同步时间

Kubernetes 的证书验证、事件时间线和分布式排查都依赖一致时间：

```bash
sudo timedatectl set-ntp true

ansible all \
-i inventory.ini \
-b \
--ask-become-pass \
-m shell \
-a "timedatectl set-ntp true"


sudo systemctl enable --now systemd-timesyncd

ansible all \
-i inventory.ini \
-b \
--ask-become-pass \
-m systemd \
-a "name=systemd-timesyncd state=started enabled=yes"

timedatectl status

ansible all \
-i inventory.ini \
-m shell \
-b \
--ask-become-pass \
-a "timedatectl status"


timedatectl show -p NTPSynchronized --value

ansible all \
-i inventory.ini \
-b \
--ask-become-pass \
-m shell \
-a "timedatectl show -p NTPSynchronized --value"
```

预期最后一条命令返回：

> yes

在生产网络中，应把所有节点指向组织统一的 NTP 服务，而不是依赖不可控的公共时间源。如



### 关闭 Swap

> Kubernetes 需要精确感知节点真实可用内存，并根据资源限制（requests/limits）进行调度和驱逐。如果开启 swap，内存管理行为会变得不可预测。

kubelet 默认不允许节点在未正确配置 NodeSwap 特性的情况下启用 Swap。kubeadm 的预检查可能只显示警告，但 kubelet 会因为 `failSwapOn: true` 直接退出，这也是 `kubeadm join` 卡在 TLS Bootstrap 的常见原因。

先备份并关闭当前 Swap：

```bash
sudo cp -a /etc/fstab /etc/fstab.before-k8s


sudo swapoff -a
sudo sed -ri '/^[^#].*[[:space:]]swap[[:space:]]/s/^/#/' /etc/fstab

ansible all \
-i inventory.ini \
-b \
--ask-become-pass \
-m shell \
-a '
if [ ! -f /etc/fstab.before-k8s ]; then
  cp -a /etc/fstab /etc/fstab.before-k8s
fi

swapoff -a

sed -ri "/^[^#].*[[:space:]]swap[[:space:]]/s/^/#/" /etc/fstab'
```

验证：

```bash
swapon --show
free -h

ansible all \
-i inventory.ini \
-b \
--ask-become-pass \
-m shell \
-a 'swapon --show
free -h'

```

`swapon --show` 应该没有输出。仅执行 `swapoff -a` 只能临时关闭，重启后是否恢复取决于 `/etc/fstab`、cloud-init 和虚拟化平台配置。

### 加载内核模块并启用转发

containerd 使用 overlayfs 管理容器文件系统；Calico、kube-proxy 和 Linux 网桥需要内核转发及 netfilter 能力。

```bash
cat <<'EOF' | sudo tee /etc/modules-load.d/k8s.conf
overlay
br_netfilter
EOF

sudo modprobe overlay
sudo modprobe br_netfilter
```

写入持久化内核参数：

```bash
cat <<'EOF' | sudo tee /etc/sysctl.d/99-kubernetes-cri.conf
net.bridge.bridge-nf-call-iptables  = 1
net.bridge.bridge-nf-call-ip6tables = 1
net.ipv4.ip_forward                 = 1
EOF

sudo sysctl --system
```

验证三个参数：

```bash
sysctl net.bridge.bridge-nf-call-iptables
sysctl net.bridge.bridge-nf-call-ip6tables
sysctl net.ipv4.ip_forward
```

预期值均为 `1`。如果 `net.bridge.*` 不存在，通常是 `br_netfilter` 尚未加载。

```shell
ansible all -i inventory.ini -b -K -m shell -a 'printf "overlay\nbr_netfilter\n" > /etc/modules-load.d/k8s.conf && modprobe overlay && modprobe br_netfilter && printf "net.bridge.bridge-nf-call-iptables = 1\nnet.bridge.bridge-nf-call-ip6tables = 1\nnet.ipv4.ip_forward = 1\n" > /etc/sysctl.d/99-kubernetes-cri.conf && sysctl --system'
```

### 完成基础环境检查

我通常会在继续安装前做一次最小检查：

```bash
hostnamectl --static
hostname -I
swapon --show
timedatectl show -p NTPSynchronized --value
lsmod | grep -E 'overlay|br_netfilter'
sysctl net.ipv4.ip_forward
```

还需要在节点之间验证 Node IP 可达；API Server 尚未启动时 6443 端口不通是正常的：

```bash
ping -c 2 10.211.55.11
ping -c 2 10.211.55.14
```

## 安装 containerd

### 为什么 Kubernetes 需要 containerd

kubelet 不直接创建 Linux 容器，而是通过 CRI 调用容器运行时。本文使用 containerd：

kubelet → CRI v1 → containerd → runc → Linux 容器

Kubernetes 并不直接依赖 Docker Engine。kubelet 会通过 CRI（Container Runtime Interface） 调用容器运行时，而 containerd 原生支持 CRI，能够完成镜像拉取、容器创建、启动、停止及生命周期管理，因此 Kubernetes 节点只需要安装 containerd。

Docker Engine 虽然也可以运行容器，但其底层仍然依赖 containerd，并额外提供 Docker API、镜像构建、Docker Compose 等功能。这些能力主要用于开发和镜像构建，并不是 Kubernetes 节点运行 Pod 所必需的。

从 Kubernetes v1.24 开始，内置的 `dockershim` 已被移除。对于本套集群，额外安装 Docker Engine 不仅没有必要，还可能导致系统中出现多个 CRI Socket，使 kubeadm 或 kubelet 无法明确选择容器运行时，增加配置和故障排查成本。

### 选择 containerd v1.7.32

Ubuntu 24.04 自带的 containerd 包版本会随补丁源变化，不适合用来精确复现本文的版本组合。本文使用 containerd 官方 v1.7.32 二进制发行包。containerd 1.7 提供稳定的 CRI v1，和 Kubernetes v1.30 的组合更接近该版本发布时期，同时 v1.7.32 包含该分支后续发布的安全修复。

containerd 负责高层容器生命周期，真正创建 Linux 容器的是 OCI Runtime。containerd v1.7.32 官方 CI 固定使用 runc v1.3.5，因此本文也安装该版本：

```bash
RUNC_VERSION='1.3.5'
RUNC_ARCH="$(dpkg --print-architecture)"

case "${RUNC_ARCH}" in
  amd64|arm64) ;;
  *)
    echo "Unsupported architecture: ${RUNC_ARCH}" >&2
    exit 1
    ;;
esac

curl -fLO \
  "https://github.com/opencontainers/runc/releases/download/v${RUNC_VERSION}/runc.${RUNC_ARCH}"
curl -fLO \
  "https://github.com/opencontainers/runc/releases/download/v${RUNC_VERSION}/runc.sha256sum"

grep " runc.${RUNC_ARCH}$" runc.sha256sum | sha256sum --check
sudo install -m 0755 "runc.${RUNC_ARCH}" /usr/local/sbin/runc

runc --version
```

校验命令必须返回 `OK`。如果空输出或校验失败，应停止安装并重新检查下载来源，不要绕过完整性检查。

```shell
ansible all -i inventory.ini -b -K -m shell -a '
set -eu

RUNC_VERSION="1.3.5"
RUNC_ARCH="$(dpkg --print-architecture)"

case "${RUNC_ARCH}" in
  amd64|arm64) ;;
  *)
    echo "不支持的架构：${RUNC_ARCH}" >&2
    exit 1
    ;;
esac

cd /tmp

curl -fL \
  "https://github.com/opencontainers/runc/releases/download/v${RUNC_VERSION}/runc.${RUNC_ARCH}" \
  -o "runc.${RUNC_ARCH}"

curl -fL \
  "https://github.com/opencontainers/runc/releases/download/v${RUNC_VERSION}/runc.sha256sum" \
  -o runc.sha256sum

CHECKSUM_LINE="$(grep " runc.${RUNC_ARCH}$" runc.sha256sum)"
[ -n "${CHECKSUM_LINE}" ]

printf "%s\n" "${CHECKSUM_LINE}" | sha256sum --check -

install -m 0755 "runc.${RUNC_ARCH}" /usr/local/sbin/runc

/usr/local/sbin/runc --version
'
```



下载 containerd v1.7.32，并根据 CPU 架构选择官方 SHA-256。这段命令同时支持 amd64 和 arm64：

这一步是在给 containerd 创建 systemd 服务，让 Linux 可以通过 `systemctl` 管理 containerd。其主要流程如下

> containerd 二进制程序       
>
> containerd.service 服务定义        
>
> systemd 读取服务定义        
>
>  systemctl 启动、停止、重启 containerd

相关脚本

```bash
CONTAINERD_VERSION='1.7.32'
CONTAINERD_ARCH="$(dpkg --print-architecture)"

case "${CONTAINERD_ARCH}" in
  amd64)
    CONTAINERD_SHA256='4db81bc7c67ec5e5e38ec43f287e1eab6962035cd1f4a904694700ca40698b03'
    ;;
  arm64)
    CONTAINERD_SHA256='631e7079dba58806e5a03158773030e4ac63c69343afe02e5419fb848485569c'
    ;;
  *)
    echo "Unsupported architecture: ${CONTAINERD_ARCH}" >&2
    exit 1
    ;;
esac

CONTAINERD_ARCHIVE="containerd-${CONTAINERD_VERSION}-linux-${CONTAINERD_ARCH}.tar.gz"

curl -fLO \
  "https://github.com/containerd/containerd/releases/download/v${CONTAINERD_VERSION}/${CONTAINERD_ARCHIVE}"

echo "${CONTAINERD_SHA256}  ${CONTAINERD_ARCHIVE}" | sha256sum --check
sudo tar -C /usr/local -xzf "${CONTAINERD_ARCHIVE}"


```

ansible

```shell
ansible all -i inventory.ini -b -K -m shell -a '
set -eu

CONTAINERD_VERSION="1.7.32"
CONTAINERD_ARCH="$(dpkg --print-architecture)"

case "${CONTAINERD_ARCH}" in
  amd64)
    CONTAINERD_SHA256="4db81bc7c67ec5e5e38ec43f287e1eab6962035cd1f4a904694700ca40698b03"
    ;;
  arm64)
    CONTAINERD_SHA256="631e7079dba58806e5a03158773030e4ac63c69343afe02e5419fb848485569c"
    ;;
  *)
    echo "Unsupported architecture: ${CONTAINERD_ARCH}" >&2
    exit 1
    ;;
esac

CONTAINERD_ARCHIVE="containerd-${CONTAINERD_VERSION}-linux-${CONTAINERD_ARCH}.tar.gz"

cd /tmp

curl -fsSL \
  --connect-timeout 15 \
  --max-time 600 \
  --retry 3 \
  "https://github.com/containerd/containerd/releases/download/v${CONTAINERD_VERSION}/${CONTAINERD_ARCHIVE}" \
  -o "${CONTAINERD_ARCHIVE}"

echo "${CONTAINERD_SHA256}  ${CONTAINERD_ARCHIVE}" | sha256sum --check

tar -C /usr/local -xzf "${CONTAINERD_ARCHIVE}"

/usr/local/bin/containerd --version
'
```

解决手动下载container到~/ Deskstop 

```shell
cd ~/Desktop

# 1. 安装 containerd 二进制文件
sudo tar -C /usr/local \
  -xzf containerd-1.7.32-linux-arm64.tar.gz

# 2. 验证 containerd
/usr/local/bin/containerd --version

# 3. 创建 systemd 服务目录
sudo install -d -m 0755 /usr/local/lib/systemd/system

# 4. 离线写入 containerd.service
sudo tee /usr/local/lib/systemd/system/containerd.service \
  >/dev/null <<'EOF'
[Unit]
Description=containerd container runtime
Documentation=https://containerd.io
After=network.target local-fs.target dbus.service

[Service]
ExecStartPre=-/sbin/modprobe overlay
ExecStart=/usr/local/bin/containerd

Type=notify
Delegate=yes
KillMode=process
Restart=always
RestartSec=5

LimitNPROC=infinity
LimitCORE=infinity
LimitNOFILE=infinity
TasksMax=infinity
OOMScoreAdjust=-999

[Install]
WantedBy=multi-user.target
EOF

# 5. 设置服务文件权限
sudo chmod 0644 \
  /usr/local/lib/systemd/system/containerd.service

# 6. 检查服务文件语法
sudo systemd-analyze verify \
  /usr/local/lib/systemd/system/containerd.service

# 7. 重新加载 systemd
sudo systemctl daemon-reload

# 8. 设置开机启动并启动服务
sudo systemctl enable containerd
sudo systemctl restart containerd

# 9. 验证服务
sudo systemctl is-enabled containerd
sudo systemctl is-active containerd
sudo systemctl status containerd --no-pager -l
```





使用同一 tag 下的官方 systemd 服务文件：

```bash
sudo install -d -m 0755 /usr/local/lib/systemd/system

curl -fsSL \
  https://raw.githubusercontent.com/containerd/containerd/v1.7.32/containerd.service | \
  sudo tee /usr/local/lib/systemd/system/containerd.service >/dev/null

sudo systemctl daemon-reload
sudo systemctl enable --now containerd
sudo systemctl status containerd 
```

containerd 官方二进制包不附带 CNI 插件。本文使用的 Calico 清单包含 `install-cni` 初始化容器，它会在每个节点写入 `/opt/cni/bin` 和 `/etc/cni/net.d`。因此 Calico 安装前这两个目录尚未就绪属于正常的中间状态。

验证

```shell
ansible all -i inventory.ini -b -m shell -a 'systemctl cat containerd >/dev/null && echo "containerd service 配置成功"'
```



### 生成配置并统一 cgroup 驱动

使用 containerd v1.7.32 自带的默认配置作为基线：

```bash
sudo install -d -m 0755 /etc/containerd

if [ -f /etc/containerd/config.toml ] &&
   [ ! -f /etc/containerd/config.toml.before-k8s ]; then
  sudo cp -a /etc/containerd/config.toml \
    /etc/containerd/config.toml.before-k8s
fi

containerd config default | \
  sudo tee /etc/containerd/config.toml >/dev/null
```

将 runc 的 cgroup 驱动改成 systemd，并显式指定上一步安装的 runc 路径。这样不依赖 systemd 服务进程的 `PATH`，也能避免 containerd 在部分环境中找不到 `/usr/local/sbin/runc`：

```bash
sudo sed -i \
  's/SystemdCgroup = false/SystemdCgroup = true/' \
  /etc/containerd/config.toml

sudo sed -ri \
  's#^([[:space:]]*)BinaryName = .*$#\1BinaryName = "/usr/local/sbin/runc"#' \
  /etc/containerd/config.toml
```

将 Pod Sandbox 镜像与 Kubernetes v1.30.14 对齐为 `pause:3.9`。containerd 1.7 的字段是 `sandbox_image`：

```bash
sudo sed -ri \
  's#^([[:space:]]*)sandbox_image = .*$#\1sandbox_image = "registry.k8s.io/pause:3.9"#' \
  /etc/containerd/config.toml
```

systemd 同时管理节点服务与 cgroup 层级。让 kubelet 和 containerd 使用同一个 cgroup 驱动，可以避免资源统计不一致、Pod 创建失败和 kubelet 异常退出。

重新生成默认配置还有一个重要作用：确保 `disabled_plugins` 中没有 `cri`。如果 CRI 被禁用，kubeadm 会报：

> unknown service runtime.v1.RuntimeService

检查配置：

```bash
grep -n 'disabled_plugins' /etc/containerd/config.toml
grep -n 'SystemdCgroup' /etc/containerd/config.toml
grep -n 'BinaryName' /etc/containerd/config.toml
grep -n 'sandbox_image' /etc/containerd/config.toml
```

预期类似：

<pre class="devtrail-example-output" v-pre><samp>disabled_plugins = []
SystemdCgroup = true
BinaryName = "/usr/local/sbin/runc"
sandbox_image = "registry.k8s.io/pause:3.9"</samp></pre>

ansible

```shell
ansible all -i inventory.ini -b -K -m shell -a '
set -u

CONTAINERD="/usr/local/bin/containerd"
CTR="/usr/local/bin/ctr"
RUNC="/usr/local/sbin/runc"
CONFIG="/etc/containerd/config.toml"

test -x "$CONTAINERD" || {
  echo "ERROR: 找不到 $CONTAINERD"
  exit 1
}

test -x "$RUNC" || {
  echo "ERROR: 找不到 $RUNC"
  exit 1
}

install -d -m 0755 /etc/containerd

if [ -f "$CONFIG" ] && [ ! -f "${CONFIG}.before-k8s" ]; then
  cp -a "$CONFIG" "${CONFIG}.before-k8s"
fi

"$CONTAINERD" config default > "$CONFIG"
chmod 0644 "$CONFIG"

sed -i \
  "s/SystemdCgroup = false/SystemdCgroup = true/g" \
  "$CONFIG"

sed -ri \
  "s#BinaryName = \".*\"#BinaryName = \"/usr/local/sbin/runc\"#g" \
  "$CONFIG"

sed -ri \
  "s#sandbox_image = \".*\"#sandbox_image = \"registry.k8s.io/pause:3.9\"#g" \
  "$CONFIG"

echo "===== 配置结果 ====="
grep -nE "disabled_plugins|SystemdCgroup|BinaryName|sandbox_image" \
  "$CONFIG"

if grep -Eq "disabled_plugins.*\"cri\"" "$CONFIG"; then
  echo "ERROR: CRI 插件被禁用"
  exit 1
fi

systemctl daemon-reload
systemctl enable containerd >/dev/null 2>&1

if ! systemctl restart containerd; then
  echo "ERROR: containerd 启动失败"
  journalctl -u containerd -n 50 --no-pager
  exit 1
fi

sleep 2

if [ "$(systemctl is-active containerd)" != "active" ]; then
  echo "ERROR: containerd 当前不是 active"
  systemctl status containerd --no-pager -l
  journalctl -u containerd -n 50 --no-pager
  exit 1
fi

echo "===== CRI 插件 ====="
CRI_LINE="$("$CTR" plugins ls | awk "\$1 == \"io.containerd.grpc.v1\" && \$2 == \"cri\" {print}")"
echo "$CRI_LINE"

if [ -z "$CRI_LINE" ]; then
  echo "ERROR: 没有找到 CRI 插件"
  exit 1
fi


echo "containerd状态：$(systemctl is-active containerd)"
echo "PASS: $(hostname) containerd 配置成功"
'
```





### 可选：配置镜像加速

生产环境不应依赖每个节点临时手工导入镜像。更稳定的做法是建设组织内镜像仓库，或者为 containerd 配置经过验证的 registry mirror。

containerd v1.7 使用配置版本 2，CRI 插件的 registry 配置段如下：

```toml
[plugins."io.containerd.grpc.v1.cri".registry]
  config_path = "/etc/containerd/certs.d"
```

可以把默认的空路径替换为 `certs.d`：

```bash
sudo sed -ri \
  's#^([[:space:]]*)config_path = .*$#\1config_path = "/etc/containerd/certs.d"#' \
  /etc/containerd/config.toml

grep -n 'config_path' /etc/containerd/config.toml
```

为 Docker Hub 创建独立的 `hosts.toml`：

```bash
sudo install -d -m 0755 /etc/containerd/certs.d/docker.io
sudoedit /etc/containerd/certs.d/docker.io/hosts.toml
```

配置模板如下，把 `<MIRROR_HOST>` 替换为实际的 HTTPS 镜像代理域名：

```toml
server = "https://registry-1.docker.io"

[host."https://<MIRROR_HOST>"]
  capabilities = ["pull", "resolve"]
  skip_verify = false
```

Kubernetes 控制平面镜像来自 `registry.k8s.io`。如果使用内部缓存或代理，还要为它建立独立的命名空间：

```bash
sudo install -d -m 0755 \
  /etc/containerd/certs.d/registry.k8s.io
sudoedit /etc/containerd/certs.d/registry.k8s.io/hosts.toml
```

```toml
server = "https://registry.k8s.io"

[host."https://<K8S_MIRROR_HOST>"]
  capabilities = ["pull", "resolve"]
  skip_verify = false
```

如果你使用轩辕提供的专属镜像域名，可以用 Ansible 在六台节点上批量生成这些 `hosts.toml`。本文固定使用 containerd v1.7.32，下面仍采用 `certs.d/hosts.toml` 方式，不把镜像源直接写进旧式 `registry.mirrors`；这样每个仓库的配置独立，后续检查和回滚更清楚。

先在 Ansible 控制机创建 playbook：

```bash
cd ~/k8s-ansible
vim xuanyuan-containerd-mirror.yml
```

```yaml
---
- name: Configure Xuanyuan registry mirrors for containerd
  hosts: all
  become: true
  vars:
    xuanyuan_prefix: ""
    containerd_bin: /usr/local/bin/containerd
    containerd_config: /etc/containerd/config.toml
    containerd_certs_dir: /etc/containerd/certs.d
    xuanyuan_registries:
      - registry: docker.io
        server: https://registry-1.docker.io
        mirror: "https://{{ xuanyuan_prefix }}.xuanyuan.run"
        fallback:
          - https://registry-1.docker.io
      - registry: quay.io
        server: https://quay.io
        mirror: "https://{{ xuanyuan_prefix }}-quay.xuanyuan.run"
      - registry: nvcr.io
        server: https://nvcr.io
        mirror: "https://{{ xuanyuan_prefix }}-nvcr.xuanyuan.run"
      - registry: registry.k8s.io
        server: https://registry.k8s.io
        mirror: "https://{{ xuanyuan_prefix }}-k8s.xuanyuan.run"
      - registry: mcr.microsoft.io
        server: https://mcr.microsoft.io
        mirror: "https://{{ xuanyuan_prefix }}-mcr.xuanyuan.run"
      - registry: docker.elastic.co
        server: https://docker.elastic.co
        mirror: "https://{{ xuanyuan_prefix }}-elastic.xuanyuan.run"
      - registry: container-registry.oracle.com
        server: https://container-registry.oracle.com
        mirror: "https://{{ xuanyuan_prefix }}-oracle.xuanyuan.run"
      - registry: registry.gitlab.com
        server: https://registry.gitlab.com
        mirror: "https://{{ xuanyuan_prefix }}-gitlab.xuanyuan.run"
      - registry: gcr.io
        server: https://gcr.io
        mirror: "https://{{ xuanyuan_prefix }}-gcr.xuanyuan.run"
      - registry: ghcr.io
        server: https://ghcr.io
        mirror: "https://{{ xuanyuan_prefix }}-ghcr.xuanyuan.run"

  tasks:
    - name: Check Xuanyuan domain prefix
      ansible.builtin.assert:
        that:
          - xuanyuan_prefix | length > 0
          - xuanyuan_prefix != "*"
          - xuanyuan_prefix is match('^[A-Za-z0-9][A-Za-z0-9-]*$')
        fail_msg: "请通过 -e xuanyuan_prefix=你的前缀 传入轩辕专属域名前缀，例如 123abc。"

    - name: Check containerd config file
      ansible.builtin.stat:
        path: "{{ containerd_config }}"
      register: containerd_config_file

    - name: Generate default containerd config when missing
      ansible.builtin.command: "{{ containerd_bin }} config default"
      register: containerd_default_config
      changed_when: true
      when: not containerd_config_file.stat.exists

    - name: Write generated containerd config
      ansible.builtin.copy:
        dest: "{{ containerd_config }}"
        content: "{{ containerd_default_config.stdout }}\n"
        owner: root
        group: root
        mode: "0644"
      when: not containerd_config_file.stat.exists
      notify: Restart containerd

    - name: Enable containerd registry hosts directory
      ansible.builtin.replace:
        path: "{{ containerd_config }}"
        regexp: '(\[plugins\."io\.containerd\.grpc\.v1\.cri"\.registry\]\n\s*)config_path = ".*"'
        replace: '\1config_path = "{{ containerd_certs_dir }}"'
        backup: true
      notify: Restart containerd

    - name: Ensure registry hosts directories exist
      ansible.builtin.file:
        path: "{{ containerd_certs_dir }}/{{ item.registry }}"
        state: directory
        owner: root
        group: root
        mode: "0755"
      loop: "{{ xuanyuan_registries }}"

    - name: Write registry hosts.toml files
      ansible.builtin.copy:
        dest: "{{ containerd_certs_dir }}/{{ item.registry }}/hosts.toml"
        owner: root
        group: root
        mode: "0644"
        backup: true
        content: |
          server = "{{ item.server }}"

          [host."{{ item.mirror }}"]
            capabilities = ["pull", "resolve"]
            skip_verify = false
          {% for endpoint in item.fallback | default([]) %}

          [host."{{ endpoint }}"]
            capabilities = ["pull", "resolve"]
            skip_verify = false
          {% endfor %}
      loop: "{{ xuanyuan_registries }}"
      notify: Restart containerd

    - name: Restart containerd before validation
      ansible.builtin.meta: flush_handlers

    - name: Check containerd is active
      ansible.builtin.command: systemctl is-active containerd
      changed_when: false

  handlers:
    - name: Restart containerd
      ansible.builtin.systemd:
        name: containerd
        state: restarted
        enabled: true
```

执行时把 `123abc` 换成你的轩辕专属域名前缀。例如专属域名是 `123abc.xuanyuan.run`，前缀就是 `123abc`：

```bash
ansible-playbook -i inventory.ini xuanyuan-containerd-mirror.yml \
  -b \
  -K \
  -e xuanyuan_prefix=123abc
```

批量确认六台节点都已经写入配置：

```bash
ansible all -i inventory.ini -b -K -m shell -a '
set -e
grep -n "config_path" /etc/containerd/config.toml
for registry in docker.io quay.io nvcr.io registry.k8s.io mcr.microsoft.io docker.elastic.co container-registry.oracle.com registry.gitlab.com gcr.io ghcr.io; do
  test -f "/etc/containerd/certs.d/${registry}/hosts.toml"
  echo "OK ${registry}"
done
systemctl is-active containerd
'
```

如果节点上已经安装 `crictl`，优先通过 CRI 拉取镜像验证 kubelet 实际会使用的路径：

```bash
ansible all -i inventory.ini -b -K -m shell -a '
set -e
crictl pull docker.io/library/nginx:alpine
crictl pull registry.k8s.io/pause:3.9
'
```

如果此时还没有安装 `crictl`，可以先用 `ctr` 验证 `hosts.toml` 本身可用：

```bash
ansible all -i inventory.ini -b -K -m shell -a '
set -e
ctr --hosts-dir /etc/containerd/certs.d -n k8s.io images pull docker.io/library/nginx:alpine
ctr --hosts-dir /etc/containerd/certs.d -n k8s.io images pull registry.k8s.io/pause:3.9
'
```

`<MIRROR_HOST>` 和 `<K8S_MIRROR_HOST>` 是占位符，必须替换成实际可用的企业仓库或代理域名。不要在生产文档中硬编码个人专属镜像加速域名。

不要为了省事把 `skip_verify` 改成 `true`。内部自签名证书应该把 CA 文件配置给 containerd，而不是长期关闭 TLS 校验。

镜像加速只改变下载路径，不改变镜像身份。通过代理拉取 `mysql:8.0` 后，`crictl images` 仍显示 `docker.io/library/mysql:8.0`，这是符合预期的：containerd 按原始名称和内容摘要管理镜像。

不要把 containerd 2.x 的 `io.containerd.cri.v1.images` 配置段复制到本文。v1.7 使用的是 `io.containerd.grpc.v1.cri`；混用版本会造成“文件已经修改，但运行时完全没有读取”的隐蔽故障。

### 启动并验证 containerd

```bash
sudo ctr -n k8s.io images list
sudo ctr --hosts-dir /etc/containerd/certs.d \
  -n k8s.io images pull docker.io/library/nginx:alpine
sudo systemctl status containerd --no-pager
```

确认实际使用的版本和配置格式：

```bash
containerd --version
runc --version
head -n 1 /etc/containerd/config.toml
sudo containerd config dump | sed -n '1,20p'
```

确认 CRI 插件状态为 `ok`：

```bash
sudo ctr plugins list | grep cri
```

查看服务日志：

```bash
sudo journalctl -u containerd -n 100 --no-pager
```


六台节点批量检查：

```bash
ansible all -i inventory.ini -b -K -m shell -a '
set -e
containerd --version
runc --version
systemctl is-active containerd
ctr plugins list | grep -E "io.containerd.grpc.v1[[:space:]]+cri[[:space:]]+.*ok"
'
```


## 安装 Kubernetes 组件

### 三个组件分别做什么

- kubeadm 负责初始化和加入节点；
- kubelet 是每台节点都要运行的 Node Agent；
- kubectl 是访问 Kubernetes API 的客户端。

为了方便统一验证，本文在所有节点安装三者。生产 Worker 可以不保留管理员 kubectl 配置，但 kubelet 和 kubeadm 必须存在。

### 配置 Kubernetes v1.30 软件源

创建密钥目录并导入 v1.30 仓库签名：

```bash
sudo install -d -m 0755 /etc/apt/keyrings

curl -fsSL \
  https://pkgs.k8s.io/core:/stable:/v1.30/deb/Release.key | \
  sudo gpg --dearmor --yes \
  -o /etc/apt/keyrings/kubernetes-apt-keyring.gpg
  
# 添加软件源：
echo 'deb [signed-by=/etc/apt/keyrings/kubernetes-apt-keyring.gpg] https://pkgs.k8s.io/core:/stable:/v1.30/deb/ /' | \
sudo tee /etc/apt/sources.list.d/kubernetes.list

sudo apt-get update

# 检查目标版本是否存在：
apt-cache madison kubeadm
apt-cache madison kubelet
apt-cache madison kubectl

# 安装并锁定 v1.30.14
sudo apt-get install -y \
  kubelet=1.30.14-1.1 \
  kubeadm=1.30.14-1.1 \
  kubectl=1.30.14-1.1

# 版本锁定可以避免普通 `apt upgrade` 意外升级单个节点。Kubernetes 升级必须遵守版本偏差策略，并按控制平面、kubelet 的顺序执行，不能把它当成普通系统包更新。
sudo apt-mark hold kubelet kubeadm kubectl

# 启用 kubelet 开机启动：
sudo systemctl enable kubelet
```

也可以用 Ansible 在六台节点上批量完成同样的配置。先在 Ansible 控制机创建 playbook：

```bash
cd ~/k8s-ansible
vim install-kubernetes-v1.30.14.yml
```

```yaml
---
- name: Install Kubernetes v1.30.14 packages
  hosts: all
  become: true
  vars:
    kubernetes_minor: "v1.30"
    kubernetes_package_version: "1.30.14-1.1"
    kubernetes_key_url: "https://pkgs.k8s.io/core:/stable:/v1.30/deb/Release.key"
    kubernetes_key_tmp: "/tmp/kubernetes-apt-release.key"
    kubernetes_keyring: "/etc/apt/keyrings/kubernetes-apt-keyring.gpg"
    kubernetes_repo_file: "/etc/apt/sources.list.d/kubernetes.list"
    kubernetes_packages:
      - kubelet
      - kubeadm
      - kubectl

  tasks:
    - name: Install apt prerequisites
      ansible.builtin.apt:
        name:
          - ca-certificates
          - curl
          - gpg
        state: present
        update_cache: true

    - name: Ensure apt keyring directory exists
      ansible.builtin.file:
        path: /etc/apt/keyrings
        state: directory
        owner: root
        group: root
        mode: "0755"

    - name: Download Kubernetes apt Release key
      ansible.builtin.get_url:
        url: "{{ kubernetes_key_url }}"
        dest: "{{ kubernetes_key_tmp }}"
        owner: root
        group: root
        mode: "0644"
      register: kubernetes_release_key

    - name: Check Kubernetes apt keyring
      ansible.builtin.stat:
        path: "{{ kubernetes_keyring }}"
      register: kubernetes_keyring_file

    - name: Write Kubernetes apt keyring
      ansible.builtin.command:
        argv:
          - gpg
          - --dearmor
          - --yes
          - -o
          - "{{ kubernetes_keyring }}"
          - "{{ kubernetes_key_tmp }}"
      when: kubernetes_release_key.changed or not kubernetes_keyring_file.stat.exists

    - name: Configure Kubernetes apt repository
      ansible.builtin.copy:
        dest: "{{ kubernetes_repo_file }}"
        owner: root
        group: root
        mode: "0644"
        content: |
          deb [signed-by={{ kubernetes_keyring }}] https://pkgs.k8s.io/core:/stable:/{{ kubernetes_minor }}/deb/ /
      register: kubernetes_repo

    - name: Update apt cache
      ansible.builtin.apt:
        update_cache: true

    - name: Check target Kubernetes package versions
      ansible.builtin.command: "apt-cache madison {{ item }}"
      loop: "{{ kubernetes_packages }}"
      register: kubernetes_madison
      changed_when: false
      failed_when: false

    - name: Assert target Kubernetes package versions exist
      ansible.builtin.assert:
        that:
          - kubernetes_package_version in item.stdout
        fail_msg: "没有在 {{ item.item }} 的 apt-cache madison 输出中找到 {{ kubernetes_package_version }}，请先检查 Kubernetes apt 源或版本号。"
      loop: "{{ kubernetes_madison.results }}"

    - name: Install Kubernetes packages
      ansible.builtin.apt:
        name:
          - "kubelet={{ kubernetes_package_version }}"
          - "kubeadm={{ kubernetes_package_version }}"
          - "kubectl={{ kubernetes_package_version }}"
        state: present
        allow_downgrade: true
        allow_change_held_packages: true

    - name: Hold Kubernetes package versions
      ansible.builtin.dpkg_selections:
        name: "{{ item }}"
        selection: hold
      loop: "{{ kubernetes_packages }}"

    - name: Enable kubelet
      ansible.builtin.systemd:
        name: kubelet
        enabled: true
        daemon_reload: true

    - name: Verify installed Kubernetes component versions
      ansible.builtin.command: "{{ item }}"
      loop:
        - kubeadm version -o short
        - kubelet --version
        - kubectl version --client=true
        - systemctl is-enabled kubelet
      changed_when: false
```

执行：

```bash
ansible-playbook -i inventory.ini install-kubernetes-v1.30.14.yml \
  -b \
  -K
```

节点尚未执行 init 或 join 时，kubelet 可能因为缺少 `/var/lib/kubelet/config.yaml` 或 bootstrap kubeconfig 而自动重启。这在此阶段是预期状态，不需要伪造配置让它提前变成 `active`。

配置 crictl 默认连接 containerd：

```bash
sudo crictl config \
  --set runtime-endpoint=unix:///run/containerd/containerd.sock \
  --set image-endpoint=unix:///run/containerd/containerd.sock
```

Ansible 批量配置：

```bash
ansible all -i inventory.ini -b -K -m copy -a 'dest=/etc/crictl.yaml owner=root group=root mode=0644 content="runtime-endpoint: unix:///run/containerd/containerd.sock
image-endpoint: unix:///run/containerd/containerd.sock
timeout: 10
debug: false
"'
```

确认六台节点都能通过 CRI 访问 containerd：

```bash
ansible all -i inventory.ini -b -K -m command -a 'crictl info'
```

验证版本和 CRI：

```bash
kubeadm version
kubelet --version
kubectl version --client
sudo crictl info
```

`crictl info` 应返回 JSON，不能出现 `Unimplemented` 或 `unknown service runtime.v1.RuntimeService`。

## 理解两类镜像拉取

安装过程中经常把“kubeadm 镜像”和“业务 Pod 镜像”混为一谈，实际调用链不同。

### 控制平面镜像

`kubeadm init` 需要以下镜像：

- kube-apiserver；
- kube-controller-manager；
- kube-scheduler；
- kube-proxy；
- etcd；
- CoreDNS；
- pause。

先列出固定版本镜像：

```bash
sudo kubeadm config images list \
  --kubernetes-version=v1.30.14 \
  --image-repository=registry.k8s.io
```

在控制平面初始化前预拉取，可以把“镜像网络问题”和“控制面启动问题”分开。这条命令需要在 `k8s-master1`、`k8s-master2`、`k8s-master3` 分别执行：

```bash
sudo kubeadm config images pull \
  --kubernetes-version=v1.30.14 \
  --image-repository=registry.k8s.io \
  --cri-socket=unix:///run/containerd/containerd.sock
  
ansible all -i inventory.ini -b -K -m shell -a '
echo "===== $(hostname) kubeadm images pull ====="

kubeadm config images pull \
  --kubernetes-version=v1.30.14 \
  --image-repository=registry.k8s.io \
  --cri-socket=unix:///run/containerd/containerd.sock \
  > /tmp/kubeadm-images-pull.log 2>&1

rc=$?

cat /tmp/kubeadm-images-pull.log

echo "===== $(hostname) pulled images ====="
crictl images | grep -E "registry.k8s.io|kube-apiserver|kube-controller-manager|kube-scheduler|kube-proxy|etcd|coredns|pause" || true

if [ "$rc" -ne 0 ]; then
  echo "===== $(hostname) recent containerd logs ====="
  journalctl -u containerd -n 120 --no-pager | grep -E "registry.k8s.io|xuanyuan|pull|resolve|error|failed|timeout|TLS|certificate" || true
fi

exit "$rc"
'
```

检查：

```bash
sudo crictl images
```

### 业务 Pod 镜像

Nginx、Redis、MySQL 和业务应用不是 kubeadm 拉取的。Pod 被调度到某个 Worker 后，由该节点执行：

kubelet → containerd → registry

因此镜像代理必须配置到所有可能运行 Pod 的节点，而不是只配置控制平面。某个 Worker 无法访问 registry 时，只有调度到该节点的 Pod 会出现 `ImagePullBackOff`。

生产清单应固定镜像版本或 digest，并明确拉取策略：

```yaml
image: nginx:1.27-alpine
imagePullPolicy: IfNotPresent
```

使用 `latest` 时默认拉取策略是 `Always`。即便节点本地已有镜像，kubelet 仍会尝试访问仓库，这很容易掩盖镜像代理和离线交付问题。

## 配置 API Server 高可用入口

三个 API Server 实例只能解决后端冗余，Worker、kubectl 和控制面组件还需要一个不随单台机器故障而变化的入口。本文在三个控制平面节点上运行 HAProxy，由 Keepalived 在它们之间漂移 `10.211.55.100`：

<figure class="devtrail-structure-diagram" aria-label="结构示意"><pre v-pre>kubelet / kubectl&#10;       │&#10;       ▼&#10;10.211.55.100:8443  (Keepalived VIP)&#10;       │&#10;       ▼&#10;    HAProxy&#10;       ├── 10.211.55.11:6443  k8s-master1&#10;       ├── 10.211.55.12:6443  k8s-master2&#10;       └── 10.211.55.13:6443  k8s-master3</pre></figure>

如果公司已经有 F5、云负载均衡或专用 HAProxy 集群，应直接使用现有设施，不必再部署 Keepalived。无论实现方式如何，后续 `controlPlaneEndpoint` 都必须指向这个稳定入口，不能指向某一台控制平面。

Keepalived VIP 要求节点位于能处理次要 IP 和 Gratuitous ARP 的网络中。某些公有云、跨三层网络或受限虚拟化网络不允许这种漂移方式，此时应使用云负载均衡、可路由 VIP 或其他经过验证的控制面入口。

### 安装 HAProxy 与 Keepalived

以下操作只在 `k8s-master1`、`k8s-master2`、`k8s-master3` 执行：

```bash
sudo apt-get update
sudo apt-get install -y haproxy keepalived netcat-openbsd


ansible master -i inventory.ini -b -K -m apt -a 'update_cache=yes name=haproxy,keepalived,netcat-openbsd state=present'
```

验证

```
ansible master -i inventory.ini -b -K -m shell -a '
dpkg -l haproxy keepalived netcat-openbsd | grep ^ii
systemctl is-enabled haproxy keepalived || true
'
```





备份并写入一致的 HAProxy 配置：

```bash
sudo cp -a /etc/haproxy/haproxy.cfg \
  /etc/haproxy/haproxy.cfg.before-k8s

cat <<'EOF' | sudo tee /etc/haproxy/haproxy.cfg >/dev/null
global
    log /dev/log local0
    log /dev/log local1 notice
    user haproxy
    group haproxy
    daemon
    maxconn 4096

defaults
    log global
    mode tcp
    option tcplog
    timeout connect 5s
    timeout client 50s
    timeout server 50s

frontend kubernetes_api
    bind *:8443
    default_backend kubernetes_control_plane

backend kubernetes_control_plane
    option tcp-check
    balance roundrobin
    server master1 10.211.55.11:6443 check
    server master2 10.211.55.12:6443 check
    server master3 10.211.55.13:6443 check
EOF

sudo haproxy -c -f /etc/haproxy/haproxy.cfg
sudo systemctl enable --now haproxy
```

ansible

```shell
cd /opt/k8s-ansible

ansible master -i inventory.ini -b -K -m shell -a '
set -e

if [ -f /etc/haproxy/haproxy.cfg ] &&
   [ ! -f /etc/haproxy/haproxy.cfg.before-k8s ]; then
  cp -a /etc/haproxy/haproxy.cfg /etc/haproxy/haproxy.cfg.before-k8s
fi

cat > /etc/haproxy/haproxy.cfg << "EOF"
global
    log /dev/log local0
    log /dev/log local1 notice
    user haproxy
    group haproxy
    maxconn 4096

defaults
    log global
    mode tcp
    option tcplog
    timeout connect 5s
    timeout client 50s
    timeout server 50s

frontend kubernetes_api
    bind *:8443
    default_backend kubernetes_control_plane

backend kubernetes_control_plane
    option tcp-check
    balance roundrobin
    server master1 10.211.55.11:6443 check
    server master2 10.211.55.12:6443 check
    server master3 10.211.55.13:6443 check
EOF

haproxy -c -f /etc/haproxy/haproxy.cfg
systemctl enable --now haproxy
systemctl is-active haproxy
'
```







### 配置 VIP 漂移

Keepalived 需要知道当前节点 IP、主网卡和其他两个对等节点。下面脚本会按主机名生成对应配置，请先确认自动识别的网卡确实承载 Node IP：

```bash
KEEPALIVED_INTERFACE="$(ip -o -4 route show to default | awk '{print $5; exit}')"
echo "${KEEPALIVED_INTERFACE}"

case "$(hostnamectl --static)" in
  master1)
    KEEPALIVED_STATE='MASTER'
    KEEPALIVED_PRIORITY='120'
    KEEPALIVED_NODE_IP='10.211.55.11'
    KEEPALIVED_PEERS=$'        10.211.55.12\n        10.211.55.13'
    ;;
  master2)
    KEEPALIVED_STATE='BACKUP'
    KEEPALIVED_PRIORITY='110'
    KEEPALIVED_NODE_IP='10.211.55.12'
    KEEPALIVED_PEERS=$'        10.211.55.11\n        10.211.55.13'
    ;;
  master3)
    KEEPALIVED_STATE='BACKUP'
    KEEPALIVED_PRIORITY='100'
    KEEPALIVED_NODE_IP='10.211.55.13'
    KEEPALIVED_PEERS=$'        10.211.55.11\n        10.211.55.12'
    ;;
  *)
    echo 'This command must run on k8s-master1, k8s-master2 or k8s-master3' >&2
    exit 1
    ;;
esac

cat <<EOF | sudo tee /etc/keepalived/keepalived.conf >/dev/null
global_defs {
    router_id $(hostnamectl --static)
    enable_script_security
    script_user root
}

vrrp_script check_haproxy {
    script "/usr/bin/systemctl is-active --quiet haproxy"
    interval 2
    timeout 2
    fall 2
    rise 2
    weight -30
}

vrrp_instance K8S_API {
    state ${KEEPALIVED_STATE}
    interface ${KEEPALIVED_INTERFACE}
    virtual_router_id 51
    priority ${KEEPALIVED_PRIORITY}
    advert_int 1

    unicast_src_ip ${KEEPALIVED_NODE_IP}
    unicast_peer {
${KEEPALIVED_PEERS}
    }

    virtual_ipaddress {
        10.211.55.100/24 dev ${KEEPALIVED_INTERFACE}
    }

    track_script {
        check_haproxy
    }
}
EOF

sudo systemctl enable --now keepalived
sudo systemctl status haproxy keepalived --no-pager
```

ansible

```shell
cd /opt/k8s-ansible

ansible master -i inventory.ini -b -K -m shell -a '
set -e

KEEPALIVED_INTERFACE="$(ip -o -4 route show to default | awk "{print \$5; exit}")"
HOSTNAME="$(hostnamectl --static)"

case "$HOSTNAME" in
  master1)
    KEEPALIVED_STATE="MASTER"
    KEEPALIVED_PRIORITY="120"
    KEEPALIVED_NODE_IP="10.211.55.11"
    KEEPALIVED_PEERS="        10.211.55.12
        10.211.55.13"
    ;;
  master2)
    KEEPALIVED_STATE="BACKUP"
    KEEPALIVED_PRIORITY="110"
    KEEPALIVED_NODE_IP="10.211.55.12"
    KEEPALIVED_PEERS="        10.211.55.11
        10.211.55.13"
    ;;
  master3)
    KEEPALIVED_STATE="BACKUP"
    KEEPALIVED_PRIORITY="100"
    KEEPALIVED_NODE_IP="10.211.55.13"
    KEEPALIVED_PEERS="        10.211.55.11
        10.211.55.12"
    ;;
  *)
    echo "This command must run on master1, master2 or master3" >&2
    exit 1
    ;;
esac

cat > /etc/keepalived/keepalived.conf << EOF
global_defs {
    router_id ${HOSTNAME}
    enable_script_security
    script_user root
}

vrrp_script check_haproxy {
    script "/usr/bin/systemctl is-active --quiet haproxy"
    interval 2
    timeout 2
    fall 2
    rise 2
    weight -30
}

vrrp_instance K8S_API {
    state ${KEEPALIVED_STATE}
    interface ${KEEPALIVED_INTERFACE}
    virtual_router_id 51
    priority ${KEEPALIVED_PRIORITY}
    advert_int 1

    unicast_src_ip ${KEEPALIVED_NODE_IP}
    unicast_peer {
${KEEPALIVED_PEERS}
    }

    virtual_ipaddress {
        10.211.55.100/24 dev ${KEEPALIVED_INTERFACE}
    }

    track_script {
        check_haproxy
    }
}
EOF

systemctl enable --now keepalived
systemctl restart keepalived
systemctl is-active keepalived
'
```





三台节点中应该只有一台持有 VIP：

```bash
ip -4 address | grep '10.211.55.100' || true
```

在任意节点检查 HAProxy 监听。此时 API Server 尚未启动，HAProxy 日志中出现后端不可用属于预期状态：

```bash
nc -zv 10.211.55.100 8443
sudo ss -lntp | grep 8443


# 失败，因为  API Server 未启动
nc -zv 10.211.55.11 6443
nc -zv 10.211.55.12 6443
nc -zv 10.211.55.13 6443

nc -zv 10.211.55.100 8443
如果输出类似：
Connection to 10.211.55.100 8443 port [tcp/*] succeeded!
说明：
VIP 正常
HAProxy 正常监听
但如果你用 curl：
curl -k https://10.211.55.100:8443
现在可能会看到类似：
curl: (35) Recv failure: Connection reset by peer
```

## 初始化控制平面节点

本节只在第一个控制平面 `master1` 执行。

### 初始化前检查

确认控制平面使用的 Node IP：

```bash
ip -4 address
ip route
```

确认关键服务与配置：

```bash
swapon --show
systemctl is-active containerd
sudo crictl info >/dev/null && echo 'CRI is ready'
sudo kubeadm config images list \
  --kubernetes-version=v1.30.14 \
  --image-repository=registry.k8s.io
```

还要同时确认 `k8s-master1` 的本机地址和 API 高可用入口：

```bash
ip -4 address | grep '10.211.55.11'
nc -zv 10.211.55.100 8443
```

### 执行 kubeadm init

```bash
sudo kubeadm init \
  --apiserver-advertise-address=10.211.55.11 \
  --control-plane-endpoint=10.211.55.100:8443 \
  --image-repository=registry.k8s.io \
  --kubernetes-version=v1.30.14 \
  --service-cidr=10.96.0.0/12 \
  --pod-network-cidr=10.244.0.0/16 \
  --cri-socket=unix:///run/containerd/containerd.sock \
  --upload-certs
```

参数含义如下：

| 参数 | 作用 |
| --- | --- |
| `--apiserver-advertise-address` | 当前控制平面 API Server 对节点发布的 Node IP |
| `--control-plane-endpoint` | 所有节点共用的 API Server 高可用入口 |
| `--image-repository` | kubeadm 控制面镜像仓库，不影响普通业务镜像 |
| `--kubernetes-version` | 固定控制面版本 |
| `--service-cidr` | ClusterIP Service 虚拟地址池 |
| `--pod-network-cidr` | 集群 Pod 地址池，必须与 Calico IPPool 一致 |
| `--cri-socket` | 明确指定 kubelet 使用的 containerd CRI Socket |
| `--upload-certs` | 使用随机密钥临时加密并上传控制平面共享证书，供后续控制平面加入 |

执行过程中，kubeadm 会完成预检查、生成 PKI、写入 kubeconfig、创建 `/etc/kubernetes/manifests` 下的静态 Pod、启动第一个 stacked etcd 和控制面、部署 CoreDNS 与 kube-proxy，并生成两类 join 命令：一类用于追加控制平面，一类用于 Worker。

不要因为拉取镜像暂时没有输出就反复按 `Ctrl+C`。需要判断进度时，可以在另一个终端检查：

```bash
sudo crictl images
sudo journalctl -u containerd -f
sudo journalctl -u kubelet -f
```

### 配置 kubectl

使用普通管理员账户执行：

```bash
mkdir -p "$HOME/.kube"
sudo cp -i /etc/kubernetes/admin.conf "$HOME/.kube/config"
sudo chown "$(id -u):$(id -g)" "$HOME/.kube/config"
chmod 600 "$HOME/.kube/config"
```

验证 API Server：

```bash
kubectl cluster-info
kubectl get nodes -o wide
kubectl get pods -n kube-system -o wide
```

此时控制平面节点可能是 `NotReady`，CoreDNS 也可能是 `Pending`。在 CNI 尚未安装时，这是正常的中间状态。

`admin.conf` 拥有集群管理员权限，不应复制到每个 Worker，也不应作为普通用户共享凭据。需要远程管理集群时，应为人员或自动化系统创建独立身份并通过 RBAC 授权。

## 加入其他控制平面

`kubeadm init --upload-certs` 的输出中会包含一条带 `--control-plane` 和 `--certificate-key` 的 join 命令。Certificate Key 用于解密临时上传的控制平面证书，默认只有两小时有效，必须像 Bootstrap Token 一样保护。

如果超过两小时，在 `k8s-master1` 重新上传并生成 Certificate Key：

```bash
sudo kubeadm init phase upload-certs --upload-certs
```

先在 `k8s-master2` 执行，将占位符替换为 init 实际输出：

```bash
sudo kubeadm join 10.211.55.100:8443 \
  --token  g8nnct.s4j7hxp1eyx5e8mk \
  --discovery-token-ca-cert-hash sha256:379779e6eab1b1efa712c817cec9560e9e7186e1a2f4fc981370d393d6b04ef6 \
  --control-plane \
  --certificate-key ac5fa1ab0fb9abfaf37e9daf496553b5ffe52806fcc09ac39bda827ad5c0cad2 \
  --apiserver-advertise-address=10.211.55.12 \
  --cri-socket=unix:///run/containerd/containerd.sock
```

`k8s-master2` 成功后，再在 `k8s-master3` 执行：

```bash
sudo kubeadm join 10.211.55.100:8443 \
  --token  g8nnct.s4j7hxp1eyx5e8mk \
  --discovery-token-ca-cert-hash sha256:379779e6eab1b1efa712c817cec9560e9e7186e1a2f4fc981370d393d6b04ef6 \
  --control-plane \
  --certificate-key ac5fa1ab0fb9abfaf37e9daf496553b5ffe52806fcc09ac39bda827ad5c0cad2 \
  --apiserver-advertise-address=10.211.55.13 \
  --cri-socket=unix:///run/containerd/containerd.sock
```

控制平面要逐台加入，不要在 `k8s-master2` 和 `k8s-master3` 同时启动 join。每次完成后都回到 `k8s-master1` 检查：

```bash
kubectl get nodes -o wide
kubectl get pods -n kube-system -o wide
```

如果子节点需要使用命令那么，

```shell
mkdir -p $HOME/.kube
sudo cp -i /etc/kubernetes/admin.conf $HOME/.kube/config
sudo chown $(id -u):$(id -g) $HOME/.kube/config
```

用 etcdctl 直接查看 stacked etcd 成员。etcdctl 存在于 etcd 静态 Pod 中：

```bash
ETCD_POD="$(kubectl -n kube-system get pod \
  -l component=etcd \
  --field-selector spec.nodeName=master1 \
  -o jsonpath='{.items[0].metadata.name}')"

kubectl -n kube-system exec "${ETCD_POD}" -- \
  etcdctl \
  --endpoints=https://127.0.0.1:2379 \
  --cacert=/etc/kubernetes/pki/etcd/ca.crt \
  --cert=/etc/kubernetes/pki/etcd/healthcheck-client.crt \
  --key=/etc/kubernetes/pki/etcd/healthcheck-client.key \
  member list --write-out=table
```

预期看到三个 etcd 成员。此时节点仍可能是 `NotReady`，因为 CNI 还没有安装；这不影响我们先确认控制平面和 etcd 成员关系。

## 安装 Calico 网络插件

本节只在已配置 kubectl 的控制平面节点执行。

### 为什么必须安装 CNI

kubeadm 只建立控制平面，不实现 Pod 网络。Calico 负责：

- 为 Pod 分配 `10.244.0.0/16` 中的地址；
- 建立同节点与跨节点 Pod 通信；
- 配置路由、封装和主机网络规则；
- 提供 Kubernetes NetworkPolicy 执行能力。

本文固定使用 Calico v3.29.5。Calico v3.29 的官方测试矩阵覆盖 Kubernetes 1.29、1.30 和 1.31，因此它与本文 Kubernetes v1.30.14 有明确的官方测试交集。

### 下载并校验网段

```bash
curl -fL \
  https://raw.githubusercontent.com/projectcalico/calico/v3.29.5/manifests/calico.yaml \
  -o calico-v3.29.5.yaml
```

清单默认注释示例使用 `192.168.0.0/16`。将其改成 kubeadm 初始化时使用的 `10.244.0.0/16`：

```bash
sed -i \
  's|# - name: CALICO_IPV4POOL_CIDR|- name: CALICO_IPV4POOL_CIDR|' \
  calico-v3.29.5.yaml

sed -i \
  's|#   value: "192.168.0.0/16"|  value: "10.244.0.0/16"|' \
  calico-v3.29.5.yaml
```

不要跳过检查：

```bash
grep -n -A 1 'CALICO_IPV4POOL_CIDR' calico-v3.29.5.yaml
grep 'image:' calico-v3.29.5.yaml | sort -u
```

预期 CIDR 片段为：

```yaml
- name: CALICO_IPV4POOL_CIDR
  value: "10.244.0.0/16"
```

### 应用并观察 Calico

先做客户端 YAML 校验，再提交到集群：

```bash
kubectl apply --dry-run=client -f calico-v3.29.5.yaml
kubectl apply -f calico-v3.29.5.yaml
```

观察系统组件：

```bash
kubectl get daemonset -n kube-system calico-node
kubectl get deployment -n kube-system calico-kube-controllers
kubectl get pods -n kube-system -o wide --watch
```

Calico Ready 后，三个控制平面应从 `NotReady` 变为 `Ready`，CoreDNS 应进入 `Running`。如果镜像来自 Docker Hub，containerd 的 mirror 必须在六台节点本地生效。





ansible

```shell
cd /opt/k8s-ansible

ansible master1 -i inventory.ini -m shell -a '
set -e
cd "$HOME"

curl -fL \
  https://raw.githubusercontent.com/projectcalico/calico/v3.29.5/manifests/calico.yaml \
  -o calico-v3.29.5.yaml

sed -i \
  "s|# - name: CALICO_IPV4POOL_CIDR|- name: CALICO_IPV4POOL_CIDR|" \
  calico-v3.29.5.yaml

sed -i \
  "s|#   value: \"192.168.0.0/16\"|  value: \"10.244.0.0/16\"|" \
  calico-v3.29.5.yaml

echo "===== CIDR ====="
grep -n -A 1 "CALICO_IPV4POOL_CIDR" calico-v3.29.5.yaml

echo "===== Images ====="
grep "image:" calico-v3.29.5.yaml | sort -u

echo "===== Dry run ====="
kubectl apply --dry-run=client -f calico-v3.29.5.yaml

echo "===== Apply ====="
kubectl apply -f calico-v3.29.5.yaml
'


ansible master1 -i inventory.ini -m shell -a '
kubectl get nodes -o wide
kubectl get daemonset -n kube-system calico-node
kubectl get deployment -n kube-system calico-kube-controllers
kubectl get pods -n kube-system -o wide
'
```





## 加入 Worker 节点

Worker 不执行 `kubeadm init`。它们通过 `kubeadm join` 完成集群发现和 TLS Bootstrap。

### 生成加入命令

在控制平面执行：

```bash
kubeadm token create --print-join-command
```

输出类似：

```text
sudo kubeadm join 10.211.55.100:8443 --token abcdef.0123456789abcdef \
  --discovery-token-ca-cert-hash sha256:<CA_PUBLIC_KEY_HASH>
```

Bootstrap Token 默认有效期为 24 小时。完整命令包含敏感凭据，不要放入公开文档、截图或聊天记录。

### Worker 入群前检查

在每台 Worker 执行：

```bash
hostnamectl --static
swapon --show
systemctl is-active containerd
sudo crictl info >/dev/null && echo 'CRI is ready'
curl -k --connect-timeout 5 https://10.211.55.100:8443/livez
```

API Server 正常时，最后一条命令返回：

> ok

### 执行 join

在每台 Worker 上执行控制平面生成的命令，并补充 CRI Socket：

```bash
sudo kubeadm join 10.211.55.100:8443 \
  --token abcdef.0123456789abcdef \
  --discovery-token-ca-cert-hash sha256:<CA_PUBLIC_KEY_HASH> \
  --cri-socket=unix:///run/containerd/containerd.sock
```

join 过程包含两个信任方向：Worker 通过 CA 公钥哈希确认控制平面身份，控制平面通过 TLS Bootstrap 审批 kubelet 客户端证书。

成功输出应包含：

> This node has joined the cluster

回到控制平面验证：

```bash
kubectl get nodes -o wide
kubectl get pods -n kube-system -o wide
```

Worker 刚加入时短暂 `NotReady` 属于正常现象。Calico DaemonSet 和 kube-proxy 在新节点启动后，状态应变为 `Ready`。

如果希望 `ROLES` 列显示 `worker`，可以添加展示标签：

```bash
kubectl label node slave1 node-role.kubernetes.io/worker=worker
kubectl label node slave2 node-role.kubernetes.io/worker=worker
kubectl label node slave3 node-role.kubernetes.io/worker=worker
```

该标签用于角色表达和调度约束，本身不会让节点获得额外运行能力。

所有 Worker 加入后，可以删除本次使用的 Token：

```bash
kubeadm token list
kubeadm token delete <TOKEN_ID>
```

## 验证 Kubernetes 集群

集群验证不应停留在一次 `kubectl get nodes`。我通常按高可用入口、控制面、etcd、节点、系统 Pod、网络、DNS、Deployment 和 Service 逐层检查。

### 查看节点状态

```bash
kubectl get nodes -o wide
```

`Ready` 表示 kubelet 已注册并持续上报，容器运行时可用，节点基础网络条件满足调度。它不是“业务一定健康”的证明，因此还要继续检查 Pod 和 Service。

查看节点详细条件：

```bash
kubectl describe node k8s-worker1
kubectl get node k8s-worker1 \
  -o jsonpath='{range .status.conditions[*]}{.type}{"="}{.status}{" "}{.reason}{"\n"}{end}'
```

重点关注：

- `Ready`；
- `MemoryPressure`；
- `DiskPressure`；
- `PIDPressure`；
- `NetworkUnavailable`。

### 验证控制平面高可用

先确认三组控制平面静态 Pod 都存在：

```bash
kubectl get pods -n kube-system \
  -l tier=control-plane -o wide
```

在 `k8s-master1` 的 etcd Pod 中查看三个成员健康状态：

```bash
ETCD_POD="$(kubectl -n kube-system get pod \
  -l component=etcd \
  --field-selector spec.nodeName=master1 \
  -o jsonpath='{.items[0].metadata.name}')"

kubectl -n kube-system exec "${ETCD_POD}" -- \
  etcdctl \
  --endpoints=https://127.0.0.1:2379 \
  --cacert=/etc/kubernetes/pki/etcd/ca.crt \
  --cert=/etc/kubernetes/pki/etcd/healthcheck-client.crt \
  --key=/etc/kubernetes/pki/etcd/healthcheck-client.key \
  member list --write-out=table
```

还要做一次受控的 VIP 漂移演练。先在三个控制平面上确认 VIP 当前所在节点，然后只在该节点暂停 Keepalived：

```bash
ip -4 address | grep '10.211.55.100'
sudo systemctl stop keepalived
```

在另一台控制平面确认 VIP 已漂移，同时从管理端继续访问 API：

```bash
ip -4 address | grep '10.211.55.100'
kubectl get --raw='/readyz'
```

验证完成后立即在原 VIP 节点恢复 Keepalived：

```bash
sudo systemctl start keepalived
```

如果 VIP 能漂移但 kubectl 中断，问题通常在 HAProxy 后端、6443 防火墙或 API Server 健康状态，而不是 Keepalived 本身。

### 查看控制面与系统 Pod

```bash
kubectl get pods -n kube-system -o wide
```

应重点确认：

- 三个 kube-apiserver、三个 etcd、三个 scheduler 和三个 controller-manager 正常；
- CoreDNS 副本均为 `Running`；
- 六个节点都有一个 kube-proxy；
- 六个节点都有一个 calico-node；
- calico-kube-controllers 正常。

查看 DaemonSet 覆盖情况：

```bash
kubectl get daemonset -n kube-system
```

`DESIRED`、`CURRENT`、`READY` 应与节点数量相符。

### 验证集群 DNS

```bash
kubectl run dns-test \
  --image=busybox:1.36.1 \
  --restart=Never \
  --rm -it -- \
  nslookup kubernetes.default.svc.cluster.local
```

能够解析出 `kubernetes.default` 的 ClusterIP，说明 Pod 网络、CoreDNS 和 Service 转发链路基本正常。

### 创建测试应用

创建 `nginx-demo.yaml`：

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: nginx-demo
spec:
  replicas: 3
  selector:
    matchLabels:
      app: nginx-demo
  template:
    metadata:
      labels:
        app: nginx-demo
    spec:
      topologySpreadConstraints:
        - maxSkew: 1
          topologyKey: kubernetes.io/hostname
          whenUnsatisfiable: DoNotSchedule
          labelSelector:
            matchLabels:
              app: nginx-demo
      containers:
        - name: nginx
          image: nginx:1.27-alpine
          imagePullPolicy: IfNotPresent
          ports:
            - name: http
              containerPort: 80
          readinessProbe:
            httpGet:
              path: /
              port: http
            initialDelaySeconds: 2
            periodSeconds: 5
---
apiVersion: v1
kind: Service
metadata:
  name: nginx-demo
spec:
  type: NodePort
  selector:
    app: nginx-demo
  ports:
    - name: http
      protocol: TCP
      port: 80
      targetPort: http
      nodePort: 30080
```

部署并等待可用：

```bash
kubectl apply -f nginx-demo.yaml
kubectl rollout status deployment/nginx-demo --timeout=120s
kubectl get pods -l app=nginx-demo -o wide
```

该清单通过 topology spread constraints 要求三个副本分散到不同主机，因此正常情况下每个 Worker 会运行一个 Nginx Pod。如果某个副本保持 `Pending`，查看 Pod 事件判断是资源不足、节点不 Ready 还是拓扑约束无法满足。

### 验证 Service 与 NodePort

```bash
kubectl get service nginx-demo
kubectl get endpointslice \
  -l kubernetes.io/service-name=nginx-demo
```

从能够访问 Node 网络的主机测试三个 Worker：

```bash
curl -I http://10.211.55.14:30080
curl -I http://10.211.55.16:30080
curl -I http://10.211.55.15:30080
```

三个地址都返回 HTTP 响应，说明 NodePort、kube-proxy、Service Endpoint、Calico 和 Nginx 就绪探针共同组成的链路能够工作。

验证完成后删除测试资源：

```bash
kubectl delete -f nginx-demo.yaml
```

## 安装 KubeSphere

KubeSphere 不是 Kubernetes 的必需组件，而是运行在 Kubernetes 之上的多租户管理平台。它提供 Web 控制台、工作空间、项目、权限和扩展中心。KubeSphere 4.x 使用微内核与扩展架构，安装 Core 只会得到基础平台；监控、日志、告警、DevOps、网关等能力需要再安装相应扩展。

### 明确兼容范围与剩余风险

截至 2026-08-03，KubeSphere 最新稳定版是 v4.1.3，对应 KubeSphere Core Helm Chart v1.1.4。官方环境要求明确表示，该版本已测试的 Kubernetes 范围为 v1.21–v1.30。本文使用 v1.30.14，已经进入其 Kubernetes 兼容范围，可以安装 KubeSphere Core。

“能够安装”不等于“整套环境都受官方支持”。还需要把以下差异写在实验记录里：

| 检查项 | 本文集群 | KubeSphere v4.1.3 官方要求 | 判断 |
| --- | --- | --- | --- |
| Kubernetes | v1.30.14 | v1.21–v1.30 | 位于测试范围内，但 Kubernetes 本身已经 EOL |
| Ubuntu | 24.04.3 LTS | 官方列表写到 Ubuntu 22.04 | 不在该版本列出的 OS 范围内，需要实测 |
| CPU 架构 | ARM64 | 未承诺所有扩展都提供 ARM64 镜像 | Core 与每个扩展都要逐个验证镜像清单 |
| containerd | v1.7.32 | 支持 containerd | CRI 方向没有明显冲突 |
| 单节点规划 | 4 CPU、8 GB、100 GB | 生产建议 8 CPU、16 GB、200 GB | 适合基础实验，不适合一次性安装大量扩展 |
| 默认 StorageClass | 需要另行部署 | 必须存在 | 没有默认 StorageClass 时停止安装 |

官方快速入门页一处示例使用 Kubernetes v1.31，但 v4.1 的明确支持矩阵截止 v1.30。本文按支持矩阵选择 v1.30.14，不把示例中的 v1.31 当作正式兼容承诺。

### 为实验环境准备默认 StorageClass

KubeSphere 官方要求集群存在默认 StorageClass。本文使用 Rancher Local Path Provisioner v0.0.36 为实验环境提供动态本地卷；它要求 Kubernetes v1.12 及以上，因此可以运行在本文的 v1.30.14 上。

本地卷只存在于 Pod 所在节点，不具备跨节点副本和故障迁移能力。虚拟机或节点磁盘损坏时，数据可能无法恢复，所以这一步只解决实验环境的动态供应问题，不能替代生产 CSI。

下载、校验 YAML 格式并安装：

```bash
curl -fL \
  https://raw.githubusercontent.com/rancher/local-path-provisioner/v0.0.36/deploy/local-path-storage.yaml \
  -o local-path-storage-v0.0.36.yaml

kubectl apply --dry-run=client \
  -f local-path-storage-v0.0.36.yaml
kubectl apply -f local-path-storage-v0.0.36.yaml

kubectl rollout status deployment/local-path-provisioner \
  -n local-path-storage \
  --timeout=180s
```

上游清单创建的 `local-path` 默认不是集群默认 StorageClass，需要显式添加注解：

```bash
kubectl patch storageclass local-path \
  -p '{"metadata":{"annotations":{"storageclass.kubernetes.io/is-default-class":"true"}}}'

kubectl get storageclass
```

不要只看到 StorageClass 对象就认为存储可用。创建 PVC 和消费它的 Pod，验证 `WaitForFirstConsumer` 动态供应链路：

```bash
kubectl apply -f - <<'EOF'
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: storage-smoke-test
spec:
  accessModes:
    - ReadWriteOnce
  resources:
    requests:
      storage: 128Mi
---
apiVersion: v1
kind: Pod
metadata:
  name: storage-smoke-test
spec:
  containers:
    - name: busybox
      image: busybox:1.36.1
      command: ["sh", "-c", "echo storage-ok >/data/result && sleep 3600"]
      volumeMounts:
        - name: data
          mountPath: /data
  volumes:
    - name: data
      persistentVolumeClaim:
        claimName: storage-smoke-test
EOF

kubectl wait --for=condition=Ready \
  pod/storage-smoke-test \
  --timeout=180s
kubectl get pvc,pv
kubectl exec storage-smoke-test -- cat /data/result
```

预期 PVC 为 `Bound`，命令输出 `storage-ok`。验证后删除测试对象，不要删除 provisioner：

```bash
kubectl delete pod/storage-smoke-test \
  pvc/storage-smoke-test
```

### 安装 Helm 3

KubeSphere Core 通过 Helm Chart 安装。本文固定 Helm v3.21.0，并校验官方二进制的 SHA-256；命令只需要在执行集群管理操作的 `k8s-master1` 上运行：

```bash
HELM_VERSION='3.21.0'
HELM_ARCH="$(dpkg --print-architecture)"

case "${HELM_ARCH}" in
  amd64)
    HELM_SHA256='0093eb572e3d2380f094df162ddb525e219249de88957afe24cfbb19632acd36'
    ;;
  arm64)
    HELM_SHA256='8de5a0c9a47431e59fd560e91e0779c8cf9316c383da7efb84128a4c339ecb2d'
    ;;
  *)
    echo "Unsupported architecture: ${HELM_ARCH}" >&2
    exit 1
    ;;
esac

HELM_ARCHIVE="helm-v${HELM_VERSION}-linux-${HELM_ARCH}.tar.gz"

curl -fLO "https://get.helm.sh/${HELM_ARCHIVE}"
echo "${HELM_SHA256}  ${HELM_ARCHIVE}" | \
  sha256sum --check

tar -xzf "${HELM_ARCHIVE}"
sudo install -m 0755 \
  "linux-${HELM_ARCH}/helm" \
  /usr/local/bin/helm

helm version --short
```

预期输出以 `v3.21.0` 开头。不要在这篇 KubeSphere v4.1.3 实验文档里自动改用 Helm 4；更换 Helm 主版本前，应先验证 Chart 与插件兼容性。

### 执行安装前检查

KubeSphere 依赖一个已经健康运行的 Kubernetes 集群。先确认节点、系统 Pod、API Server、存储和 Helm：

```bash
kubectl version
kubectl get nodes -o wide
kubectl get pods -A
kubectl get --raw='/readyz?verbose'
kubectl get storageclass
kubectl get storageclass \
  -o custom-columns=NAME:.metadata.name,DEFAULT:.metadata.annotations.storageclass\\.kubernetes\\.io/is-default-class
helm version --short
```

继续安装前应同时满足：

- 六个节点均为 `Ready`；
- `kube-system` 中的 Calico、CoreDNS 和 kube-proxy 均正常；
- API Server 的 `readyz` 检查通过；
- 至少存在一个带 `(default)` 标记的 StorageClass，并完成一次 PVC 动态供应测试；
- 已安装 Helm 3；
- 所有节点都能拉取 KubeSphere Core 所需镜像。

如果没有默认 StorageClass，或者集群仍存在无法解释的 `NotReady`、`Pending`、`CrashLoopBackOff`，不要开始安装 KubeSphere。本文不替你随意选择生产存储实现；实验环境可以使用支持 ARM64 的本地存储 provisioner，生产环境则应根据数据持久性和故障域选择经过验证的 CSI。

### 下载并校验 KubeSphere Core Chart

以下版本号是 KubeSphere v4.1.3 的官方发布关系。先下载到本地并检查压缩包，避免 Helm 收到 HTML 错误页或不完整文件：

```bash
KS_VERSION='4.1.3'
KS_CHART_VERSION='1.1.4'
KS_CHART_URL="https://charts.kubesphere.io/main/ks-core-${KS_CHART_VERSION}.tgz"
KS_CHART_FILE="/tmp/ks-core-${KS_CHART_VERSION}.tgz"

curl -fL "${KS_CHART_URL}" -o "${KS_CHART_FILE}"
tar -tzf "${KS_CHART_FILE}" >/dev/null
helm show chart "${KS_CHART_FILE}"
```

KubeSphere 官方文档说明，在访问受限的网络中可以把 `charts.kubesphere.io` 换成 `charts.kubesphere.com.cn`。无论使用哪个入口，都必须保留 `curl -fL`、`tar -tzf` 和 `helm show chart` 三步校验。社区已经出现官方 v1.1.4 地址返回 HTML 而不是 tgz 的公开问题；如果校验失败，应停止安装并检查官方公告，不能把 HTML 错误页交给 Helm。

### 使用 Helm 安装 KubeSphere Core

只有兼容门槛全部满足后，才执行：

```bash
helm upgrade --install ks-core "${KS_CHART_FILE}" \
  --namespace kubesphere-system \
  --create-namespace \
  --wait \
  --timeout 20m \
  --debug
```

不要为了绕过 Docker Hub 访问问题，随意替换成未经验证的镜像地址。使用镜像代理或私有仓库时，需要确认 KubeSphere Core 和所有扩展镜像都保留 ARM64 manifest，并建立镜像同步与签名验证流程。

### 验证 KubeSphere

Helm 返回成功只表示 Release 已部署，还需要验证工作负载、Service、事件和持久化状态：

```bash
helm status ks-core -n kubesphere-system
helm list -n kubesphere-system

kubectl get pods -n kubesphere-system -o wide
kubectl get deployment,statefulset,service -n kubesphere-system
kubectl get pvc -n kubesphere-system
kubectl get events -n kubesphere-system \
  --sort-by='.lastTimestamp'
```

所有必要 Pod 就绪后，查询控制台的实际 NodePort：

```bash
kubectl get service -n kubesphere-system
kubectl get service ks-console -n kubesphere-system
```

KubeSphere v4.1.3 默认控制台端口是 30880。只应在受控 Node 网络中测试，例如：

`http://10.211.55.14:30880`

默认管理员是 `admin`，初始密码是 `P@88w0rd`。第一次登录后必须立即修改密码；不要把 30880 直接暴露到互联网。生产环境应通过受保护的 Ingress、TLS、身份提供商和访问控制策略发布控制台。

### 安装扩展

KubeSphere v4.1 把监控、日志、告警、DevOps、Service Mesh、网关等功能拆成独立扩展。Core 正常运行后，应在扩展中心按需安装，而不是一次性启用所有组件。每个扩展都有独立的 Kubernetes、KubeSphere、存储和 CPU 架构兼容要求，需要分别核对。

对于这套 6 节点实验环境，我通常先只验证 Core，再按顺序评估 Metrics Server、监控、日志和 DevOps。每增加一个扩展，都记录它创建的 CRD、PVC、NodePort、资源 Request/Limit 和升级回滚方式。

### KubeSphere 安装失败的排查路径

```bash
helm status ks-core -n kubesphere-system
helm get values ks-core -n kubesphere-system
kubectl get pods -n kubesphere-system -o wide
kubectl get events -n kubesphere-system \
  --sort-by='.lastTimestamp'

kubectl describe pod <POD_NAME> \
  -n kubesphere-system
kubectl logs <POD_NAME> \
  -n kubesphere-system \
  --all-containers \
  --tail=200
```

重点关注以下现象：

- `no matching manifest for linux/arm64`：镜像没有 ARM64 版本；
- `ImagePullBackOff`：Docker Hub、镜像代理、DNS 或认证失败；
- `Pending` 且 PVC 未绑定：缺少默认 StorageClass 或 CSI 异常；
- 出现 API 版本、CRD、Webhook 错误：通常是 Kubernetes 版本超出兼容范围；
- Pod 被 `OOMKilled`：节点资源不足或扩展资源配置不合理。

### 卸载 KubeSphere Core

测试环境需要卸载时，先导出 Helm 配置并确认扩展与数据保留策略：

```bash
helm get values ks-core \
  -n kubesphere-system \
  -o yaml > ks-core-values-backup.yaml

helm uninstall ks-core \
  -n kubesphere-system

kubectl get all,pvc,secret,configmap \
  -n kubesphere-system
```

不要直接删除 `kubesphere-system` 命名空间。命名空间中可能仍有扩展、PVC、Secret 和需要审计的数据，应根据官方卸载文档逐项确认后再处理。

## 常见问题排查

排障时不要从“重装集群”开始。先确定故障属于操作系统、kubelet、CRI、控制面、CNI、镜像还是 Service 链路，再选择动作。

### API 高可用入口无法访问

先把 VIP、HAProxy 监听和 API Server 后端分开检查。在三个控制平面上执行：

```bash
ip -4 address | grep '10.211.55.100' || true
sudo systemctl status keepalived haproxy --no-pager
sudo journalctl -u keepalived -u haproxy -n 200 --no-pager
sudo haproxy -c -f /etc/haproxy/haproxy.cfg
sudo ss -lntp | grep 8443
```

在 HAProxy 节点直接测试三个后端：

```bash
nc -zv 10.211.55.11 6443
nc -zv 10.211.55.12 6443
nc -zv 10.211.55.13 6443
```

常见原因包括：

- Keepalived 配置了错误网卡；
- VIP 已被其他主机占用；
- 控制平面之间的 VRRP 协议 112 被拦截；
- HAProxy 虽在监听 8443，但三个 6443 后端均不可达；
- kubeconfig 仍指向单个控制平面，而不是 `10.211.55.100:8443`；
- API Server 证书 SAN 中没有正确的 control-plane endpoint。

### etcd 无法形成仲裁

三成员 etcd 可容忍一个成员故障，不能容忍两个成员同时不可用。因此不要同时重启两台控制平面，也不要同时停止两台的 kubelet 或 containerd。

查看静态 Pod 与 etcd 日志：

```bash
kubectl get pods -n kube-system -l component=etcd -o wide
kubectl logs -n kube-system -l component=etcd \
  --prefix --tail=200
```

排查重点是 2379/2380 端口、成员 Node IP 是否变化、节点时间差、证书有效期、磁盘延迟和磁盘剩余空间。在没有备份且没有确认成员状态之前，不要手工删除 `/var/lib/etcd`。

### Node 长时间 NotReady

先查看条件和事件：

```bash
kubectl describe node <NODE_NAME>
kubectl get events -A \
  --sort-by=.metadata.creationTimestamp | tail -n 100
```

在问题节点检查：

```bash
sudo systemctl status kubelet --no-pager
sudo systemctl status containerd --no-pager
sudo journalctl -u kubelet -n 200 --no-pager
sudo crictl info
```

常见原因包括：

- kubelet 因为 Swap 开启而退出；
- containerd 没有启动或 CRI 被禁用；
- Calico 尚未在节点安装 CNI 配置；
- 节点磁盘、内存或 PID 出现压力；
- 节点 IP 变化，kubelet 注册了错误地址；
- 防火墙阻断 Calico 或控制面通信。

### kubeadm join 卡在 TLS Bootstrap

在 Worker 查看：

```bash
swapon --show
sudo journalctl -u kubelet -f
ls -l /etc/kubernetes/bootstrap-kubelet.conf
ls -l /etc/kubernetes/kubelet.conf
```

在控制平面查看证书请求：

```bash
kubectl get csr
```

如果 CSR 不断出现且均为 `Approved,Issued`，但节点始终没有注册，要重点检查 kubelet 是否在签发证书后因为 Swap、cgroup 或配置文件错误反复崩溃。

只有确认 Worker 的 join 状态已经残缺且无法继续时，才在该 Worker 上执行：

```bash
sudo kubeadm reset -f \
  --cri-socket=unix:///run/containerd/containerd.sock
```

随后修复根因，重新生成 Token 再 join。不要在控制平面误执行 reset，也不要把 reset 当成通用重试按钮。

### CRI v1 Runtime API 不可用

典型错误：

> unknown service runtime.v1.RuntimeService

检查：

```bash
sudo ctr plugins list | grep cri
grep -n 'disabled_plugins' /etc/containerd/config.toml
sudo crictl info
```

CRI 插件必须为 `ok`，`disabled_plugins` 不能包含 `cri`。修改配置后执行：

```bash
sudo systemctl restart containerd
sudo systemctl restart kubelet
```

### Pod 出现 ImagePullBackOff

先看 Pod 事件，不要只看状态列：

```bash
kubectl describe pod <POD_NAME> -n <NAMESPACE>
```

再在 Pod 所在节点直接测试 CRI 拉取：

```bash
sudo crictl pull docker.io/library/nginx:1.27-alpine
sudo journalctl -u containerd -n 200 --no-pager
```

常见原因包括：

- registry DNS 或 443 端口不可达；
- 镜像名称或标签不存在；
- 私有仓库认证失败；
- containerd `hosts.toml` 路径或插件段配置错误；
- 只有控制平面配了 mirror，Pod 实际被调度到 Worker；
- 使用 `latest` 导致 `imagePullPolicy: Always`，每次都强制访问仓库；
- 镜像不支持当前节点架构。

镜像列表中继续显示 `docker.io/library/...` 并不代表没有走 mirror。镜像规范名称与实际下载端点是两个概念。

### Calico 没有 Ready

```bash
kubectl get pods -n kube-system -o wide
kubectl describe pod -n kube-system \
  -l k8s-app=calico-node
kubectl logs -n kube-system \
  -l k8s-app=calico-node \
  -c calico-node \
  --prefix --tail=100
```

排查重点：

- `CALICO_IPV4POOL_CIDR` 是否与 `--pod-network-cidr` 一致；
- Calico 镜像是否能在每个节点拉取；
- TCP 179 或 IP-in-IP 流量是否被防火墙阻断；
- Calico 是否自动选择了错误的多网卡接口；
- `/etc/cni/net.d` 是否生成有效配置；
- `br_netfilter` 与 IP 转发是否生效。

Calico 未就绪时，CoreDNS 可能保持 `Pending` 或 `ContainerCreating`，这通常是结果而不是根因。

### kubelet 安装后没有正常运行

在 init/join 之前看到 kubelet 自动重启，不一定是故障，因为 kubeadm 还没有写入：

- `/var/lib/kubelet/config.yaml`
- `/var/lib/kubelet/kubeadm-flags.env`
- `/etc/kubernetes/kubelet.conf`

join 成功后，这些文件应该存在：

```bash
ls -l \
  /var/lib/kubelet/config.yaml \
  /var/lib/kubelet/kubeadm-flags.env \
  /etc/kubernetes/kubelet.conf
```

如果文件缺失，应回到 join 日志查明失败阶段，而不是手工创建空文件。

### 克隆虚拟机后节点身份冲突

克隆模板时要在第一次 join 之前确认以下信息唯一：

```bash
hostnamectl --static
cat /etc/machine-id
ip -4 address
```

两个节点使用相同主机名时，后加入者可能覆盖或冲突；相同 machine-id 也会影响系统服务身份。正确做法是在虚拟机模板阶段清理身份并重新生成，而不是等节点加入后再修改。

### Service 无法访问

按链路逐层检查：

```bash
kubectl get pod -o wide
kubectl get service
kubectl get endpointslice
kubectl describe service <SERVICE_NAME>
```

常见问题包括：

- Service selector 与 Pod label 不匹配；
- Pod Readiness Probe 未通过，未进入 EndpointSlice；
- NodePort 没有在网络防火墙放通；
- 应用只监听 `127.0.0.1`；
- targetPort 与容器实际端口不一致；
- NetworkPolicy 拒绝了流量。

## 从实验环境走向生产时需要重新设计什么

完成本文可以得到三控制平面、三 stacked etcd 和三 Worker 的高可用实验拓扑，但不能把这套 EOL 版本直接转成生产环境。生产落地的第一步应是选择仍在维护的 Kubernetes 版本，以及明确支持该版本、操作系统和 CPU 架构的平台组件。除此之外还需要至少考虑：

- 将三个控制平面分布在不同物理机、可用区或至少不同故障域，避免它们同时中断；
- 监控 Keepalived VIP、HAProxy 后端和 API Server 6443 健康状态；
- 定期备份并演练恢复 etcd；
- 建设内部镜像仓库、镜像扫描、签名和准入策略；
- 部署 CSI 存储插件并验证备份恢复；
- 建立 Prometheus、日志、事件和审计体系；
- 配置 NetworkPolicy、RBAC 最小权限与 Secret 管理；
- 管理证书到期时间、版本偏差和升级窗口；
- 为系统 Pod 与业务 Pod 设置 Request、Limit、PDB 和拓扑分布；
- 对节点执行滚动维护，而不是在所有节点同时重启 containerd 或 kubelet。

检查 kubeadm 证书有效期：

```bash
sudo kubeadm certs check-expiration
```

查看当前集群初始化配置：

```bash
kubectl -n kube-system get configmap kubeadm-config -o yaml
```

这些信息应纳入运维台账，而不是等故障发生时再寻找。

## 总结

kubeadm 部署真正值得学习的，不是如何复制一段 init 命令，而是理解每层依赖关系：

1. 操作系统与网络
2. containerd 与 CRI
3. kubelet 与 TLS Bootstrap
4. kubeadm 控制平面
5. Calico Pod 网络
6. Deployment、Service 与业务流量

当 Node `NotReady`、join 卡住或 Pod 拉取失败时，只要沿着这条链路确定故障层级，大多数问题都不需要重装集群。生产环境的稳定性也来自同样的习惯：先规划边界，再建立验证标准，最后才执行变更。

## 参考资料

- [Kubernetes：使用 kubeadm 创建集群](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/create-cluster-kubeadm/)
- [Kubernetes：kubeadm 实现细节](https://kubernetes.io/docs/reference/setup-tools/kubeadm/implementation-details/)
- [Kubernetes：kubeadm join](https://kubernetes.io/docs/reference/setup-tools/kubeadm/kubeadm-join/)
- [Kubernetes：端口与协议](https://kubernetes.io/docs/reference/networking/ports-and-protocols/)
- [Kubernetes：高可用 kubeadm 集群](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/)
- [Kubernetes：版本与支持周期](https://kubernetes.io/releases/patch-releases/)
- [Kubernetes v1.30：版本状态与最终补丁](https://kubernetes.io/releases/1.30/)
- [Kubernetes v1.30.14：kubeadm 版本常量](https://github.com/kubernetes/kubernetes/blob/v1.30.14/cmd/kubeadm/app/constants/constants.go)
- [Kubernetes：容器运行时与 containerd 配置](https://kubernetes.io/docs/setup/production-environment/container-runtimes/)
- [containerd v1.7.32 发布说明](https://github.com/containerd/containerd/releases/tag/v1.7.32)
- [containerd v1.7.32：官方 CI 使用的 runc 版本](https://github.com/containerd/containerd/blob/v1.7.32/script/setup/runc-version)
- [runc v1.3.5 发布说明](https://github.com/opencontainers/runc/releases/tag/v1.3.5)
- [containerd：Registry hosts 配置](https://github.com/containerd/containerd/blob/main/docs/hosts.md)
- [containerd：CRI 配置说明](https://github.com/containerd/containerd/blob/main/docs/cri/config.md)
- [Calico v3.29：Kubernetes 支持矩阵](https://docs.tigera.io/calico/3.29/getting-started/kubernetes/requirements)
- [Calico v3.29.5 安装清单](https://raw.githubusercontent.com/projectcalico/calico/v3.29.5/manifests/calico.yaml)
- [Rancher Local Path Provisioner v0.0.36](https://github.com/rancher/local-path-provisioner/tree/v0.0.36)
- [Helm：官方安装说明](https://helm.sh/docs/intro/install/)
- [Helm v3.21.0 发布说明](https://github.com/helm/helm/releases/tag/v3.21.0)
- [KubeSphere v4.1.3：环境与 Kubernetes 版本要求](https://www.kubesphere.io/docs/v4.1/03-installation-and-upgrade/01-preparations/01-supported-k8s/)
- [KubeSphere v4.1：在现有 Kubernetes 上安装](https://www.kubesphere.io/docs/v4.1/02-quickstart/01-install-kubesphere/)
- [KubeSphere v4.1.3 发布说明](https://github.com/kubesphere/kubesphere/releases/tag/v4.1.3)
- [KubeSphere v4.1：安装与使用扩展](https://www.kubesphere.io/docs/v4.1/02-quickstart/02-install-an-extension/)
- [KubeSphere ks-core v1.1.4 Chart 下载异常跟踪](https://github.com/kubesphere/kubesphere/issues/6585)
