---
title: Docker Ubuntu 22.04 安装指南
icon: container
---

# Ubunut 22.04 安装 Docker 24.0.x

本文介绍如何在 **Ubuntu 22.04 LTS** 上安装与配置 **Docker 24.0.x**。

## 前置条件

- 能执行 `sudo` 的普通用户
- 环境准备：`Ubuntu 22.04`
- 磁盘建议预留 ≥ `10GB`
- `非内网下或者内网下`

## 版本选择

| 版本 | 发布时间 | 核心更新 |
| ------- | -------- | ------------------------------------------------ |
| 27.x | 2024 年 | 性能优化、增强的容器隔离、改进的网络功能 |
| 26.x | 2024 年 | 新的构建缓存机制、安全性增强 |
| 25.x | 2024 年 | containerd 2.0 集成、改进的日志驱动 |
| 24.0.x | 2023 年 | Compose V2 完全集成、BuildKit 默认启用、性能提升 |
| 23.0.x | 2023 年 | 改进的镜像构建、新的 CLI 功能 |
| 20.10.x | 2020 年 | Compose V2 引入、支持 cgroups v2 |

本文选用 Docker Engine 24.0.9，主要用于满足现有项目的版本兼容性要求，并保持部署环境的一致性。由于该版本发布时间较早，新建生产环境应结合安全漏洞、组件兼容性及维护周期，评估是否采用更新的稳定版本。

## 安装

### 安装基础依赖

```bash
sudo apt update
sudo apt install -y ca-certificates curl
```

作用：安装 HTTPS 证书验证组件及网络下载工具，为后续添加 Docker 软件源做好准备。

| 依赖 | 作用 |
| --- | --- |
| ca-certificates | 验证 HTTPS 服务器证书，确保网络通信安全 |
| curl | 下载 Docker GPG 公钥 |

### 选择 Docker 软件源

根据服务器所在的网络环境，选择合适的 Docker 软件源。

| 软件源 | 地址 | 适用场景 |
| --- | --- | --- |
| Docker 官方源 | https://download.docker.com/linux/ubuntu | 网络访问正常的环境 |
| 阿里云镜像源 | https://mirrors.aliyun.com/docker-ce/linux/ubuntu | 国内网络环境 |

**方式一：使用 Docker 官方源**

```bash
DOCKER_REPO="https://download.docker.com/linux/ubuntu"
```

**方式二：使用阿里云镜像源**

```bash
DOCKER_REPO="https://mirrors.aliyun.com/docker-ce/linux/ubuntu"
```

注意：以上两种方式任选其一，后续命令需要在同一个 Shell 会话中执行。

### 添加 Docker GPG 密钥

```bash
sudo install -m 0755 -d /etc/apt/keyrings

sudo curl -fsSL "${DOCKER_REPO}/gpg" \
  -o /etc/apt/keyrings/docker.asc

sudo chmod a+r /etc/apt/keyrings/docker.asc
```

作用：下载 Docker 软件仓库的 GPG 公钥，用于验证 APT 仓库元数据的数字签名，确保软件包来源可信且未被篡改。

| 命令 | 作用 |
| --- | --- |
| install -m 0755 -d | 创建密钥存储目录并设置权限 |
| curl -fsSL | 下载 Docker GPG 公钥 |
| chmod a+r | 确保 APT 能够读取公钥 |

此处直接使用 ASCII 格式的 GPG 公钥（.asc），无需通过 `gpg --dearmor` 转换为二进制格式（.gpg）。

### 添加 Docker APT 仓库

如果服务器之前已经配置过 Docker 软件仓库，需要先检查是否存在旧版配置文件。

```bash
ls -l /etc/apt/sources.list.d/
```

如果存在旧版 `docker.list` 文件，并确认其中仅包含需要替换的 Docker 仓库配置，则执行以下命令：

```bash
sudo rm -f /etc/apt/sources.list.d/docker.list
```

避免新旧软件仓库重复配置，导致 APT 出现 `Signed-By` 冲突。

添加 Docker 软件仓库：

```bash
. /etc/os-release

sudo tee /etc/apt/sources.list.d/docker.sources >/dev/null <<EOF
Types: deb
URIs: ${DOCKER_REPO}
Suites: ${VERSION_CODENAME}
Components: stable
Architectures: $(dpkg --print-architecture)
Signed-By: /etc/apt/keyrings/docker.asc
EOF
```

作用：将 Docker 软件仓库添加到系统的 APT 软件源列表，使系统能够获取并安装 Docker 官方发布的软件包。

**配置参数说明**

| 参数 | 作用 | 示例 |
| --- | --- | --- |
| Types | 软件包类型 | deb |
| URIs | 软件仓库地址 | Docker 官方源或镜像源 |
| Suites | 操作系统发行版代号 | jammy |
| Components | 软件仓库发布通道 | stable |
| Architectures | CPU 架构 | amd64、arm64 |
| Signed-By | GPG 公钥路径 | /etc/apt/keyrings/docker.asc |

**查看仓库配置**

```bash
cat /etc/apt/sources.list.d/docker.sources
```

**示例输出**

以 Ubuntu 22.04、AMD64 架构及阿里云镜像源为例：

```text
Types: deb
URIs: https://mirrors.aliyun.com/docker-ce/linux/ubuntu
Suites: jammy
Components: stable
Architectures: amd64
Signed-By: /etc/apt/keyrings/docker.asc
```

Ubuntu 22.04 的发行版代号为 `jammy`，上述命令会自动获取当前系统的发行版代号和 CPU 架构，无需手动修改。

### 更新软件包索引

```bash
sudo apt update
```

作用：从新配置的 Docker 软件仓库获取最新的软件包索引，使系统能够查询和安装 Docker 相关组件。

### 验证 Docker 软件仓库

```bash
apt-cache policy docker-ce
```

作用：查看 Docker 软件包的候选版本、已安装版本以及软件包来源，确认 Docker 软件仓库配置是否正确。

### 查看可用的 Docker 24.0.x 版本

```bash
apt-cache madison docker-ce | grep '24\.0\.'
```

作用：查询当前 Docker 软件仓库中所有可用的 24.0.x 版本，为后续安装指定版本的 Docker 做好准备。

如果能够正常查询到 Docker 软件包及对应版本，则说明 Docker 软件仓库配置成功。

注意：不同软件源的同步时间及历史版本保留情况可能存在差异，实际可安装版本以查询结果为准。

```bash
sudo apt update
apt-cache madison docker-ce | grep 24.0
```
作用： 列出所有可安装的 24.0.x 版本，确认版本号是否正确

**示例**

```bash
root@lavm-x3nqmtmcun:~# apt-cache madison docker-ce | grep 24.0
docker-ce | 5:24.0.9-1~ubuntu.22.04~jammy | https://download.docker.com/linux/ubuntu jammy/stable amd64 Packages
docker-ce | 5:24.0.8-1~ubuntu.22.04~jammy | https://download.docker.com/linux/ubuntu jammy/stable amd64 Packages
docker-ce | 5:24.0.7-1~ubuntu.22.04~jammy | https://download.docker.com/linux/ubuntu jammy/stable amd64 Packages
docker-ce | 5:24.0.6-1~ubuntu.22.04~jammy | https://download.docker.com/linux/ubuntu jammy/stable amd64 Packages
docker-ce | 5:24.0.5-1~ubuntu.22.04~jammy | https://download.docker.com/linux/ubuntu jammy/stable amd64 Packages
docker-ce | 5:24.0.4-1~ubuntu.22.04~jammy | https://download.docker.com/linux/ubuntu jammy/stable amd64 Packages
docker-ce | 5:24.0.3-1~ubuntu.22.04~jammy | https://download.docker.com/linux/ubuntu jammy/stable amd64 Packages
docker-ce | 5:24.0.2-1~ubuntu.22.04~jammy | https://download.docker.com/linux/ubuntu jammy/stable amd64 Packages
docker-ce | 5:24.0.1-1~ubuntu.22.04~jammy | https://download.docker.com/linux/ubuntu jammy/stable amd64 Packages
docker-ce | 5:24.0.0-1~ubuntu.22.04~jammy | https://download.docker.com/linux/ubuntu jammy/stable amd64 Packages
```

### 安装 Docker 24.0.x（最新补丁版本）
作用： 安装 Docker 引擎及相关组件（CLI、Compose、BuildKit）

```bash
# 安装最新的 24.0 版本
sudo apt install -y docker-ce=5:24.0.9-1~ubuntu.22.04~jammy \
 docker-ce-cli=5:24.0.9-1~ubuntu.22.04~jammy \
 containerd.io \
 docker-buildx-plugin \
 docker-compose-plugin
```
:::warning
注意: 此处安装的版本是 `24.0.9-1` 如有其他版本修改
:::


### 验证
```bash
# 检查 Docker 版本
docker --version

# 检查 Docker Compose 版本
docker compose version

# 检查 Docker 服务状态
sudo systemctl status docker

# 运行测试容器
sudo docker run hello-world
```


**示例**
`docker version`

```bash
root@lavm-x3nqmtmcun:~# docker version
Client: Docker Engine - Community
 Version: 24.0.9
 API version: 1.43
 Go version: go1.20.13
 Git commit: 2936816
 Built: Thu Feb 1 00:48:39 2024
 OS/Arch: linux/amd64
 Context: default

Server: Docker Engine - Community
 Engine:
 Version: 24.0.9
 API version: 1.43 (minimum version 1.12)
 Go version: go1.20.13
 Git commit: fca702d
 Built: Thu Feb 1 00:48:39 2024
 OS/Arch: linux/amd64
 Experimental: false
 containerd:
 Version: v1.7.28
 GitCommit: b98a3aace656320842a23f4a392a33f46af97866
 runc:
 Version: 1.3.0
 GitCommit: v1.3.0-0-g4ca628d1
 docker-init:
 Version: 0.19.0
 GitCommit: de40ad0
```



```bash
root@lavm-x3nqmtmcun:~# docker compose version
Docker Compose version v2.40.2
```



```bash
root@lavm-x3nqmtmcun:~# sudo systemctl status docker
● docker.service - Docker Application Container Engine
 Loaded: loaded (/lib/systemd/system/docker.service; enabled; vendor preset: enabled)
 Active: active (running) since Sun 2025-10-26 13:21:31 CST; 2min 33s ago
TriggeredBy: ● docker.socket
 Docs: https://docs.docker.com
 Main PID: 14828 (dockerd)
 Tasks: 10
 Memory: 27.9M
 CPU: 344ms
 CGroup: /system.slice/docker.service
 └─14828 /usr/bin/dockerd -H fd:// --containerd=/run/containerd/containerd.sock
```

### 将当前用户添加到 docker 组
```bash
sudo usermod -aG docker $USER
newgrp docker

# 测试无需 sudo 运行
docker run hello-world
```

作用： 允许当前用户不用 sudo 就能运行 docker 命令，这个地方可能会产生下方问题
:::danger
docker: Error response from daemon: Get "https://registry-1.docker.io/v2/": net/http: request canceled while waiting for connection (Client.Timeout exceeded while awaiting headers). 
:::

这个时候需要配置镜像。

### 设置 Docker 开机自启
```bash
sudo systemctl enable docker
sudo systemctl enable containerd
```
作用： 系统重启后自动启动 Docker 服务


### 锁定版本防止自动升级
```bash
sudo apt-mark hold docker-ce docker-ce-cli
```

### 卸载旧版本（如果存在）
有些系统镜像可能会自带 Docker。如果系统存在，请执行下方命令：
```bash
sudo apt remove -y docker docker-engine docker.io containerd runc
```



### 卸载本文档中的 Docker

```bash
# 停止 Docker 服务
sudo systemctl stop docker
sudo systemctl stop containerd

# 卸载 Docker 软件包
sudo apt purge -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# 删除 Docker 数据目录（镜像、容器、卷等）
sudo rm -rf /var/lib/docker
sudo rm -rf /var/lib/containerd

# 删除 Docker 配置文件
sudo rm -rf /etc/docker

# （可选）删除 Docker 仓库配置
sudo rm /etc/apt/sources.list.d/docker.list
sudo rm /etc/apt/keyrings/docker.gpg
```

## FAQ

### 常见问题解答

#### 端口占用 （0.0.0.0:80 already in use）

查占用：

```bash
netstat -ano | findstr :80
```

在任务管理器中结束对应 PID，或修改映射端口。

#### 使用 sudo apt install -y ca-certificates curl gnupg lsb-release
在使用
```bash
sudo apt install -y ca-certificates curl gnupg lsb-release
```
上方命令是，会跳出一个确认框，我们点击确认即可。会产生以下日志


:::danger
Running kernel seems to be up-to-date.

Restarting services...
 systemctl restart fwupd.service

No containers need to be restarted.

No user sessions are running outdated binaries.

No VM guests are running outdated hypervisor (qemu) binaries on this host.
:::

这些日志说明：

> `Running kernel seems to be up-to-date.`
:::info
 **当前运行的内核是最新的** - 不需要重启系统来加载新内核
:::

> `Restarting services...`<br>`systemctl restart fwupd.service`

:::info
 **自动重启受影响的服务** - 固件更新服务（fwupd）被自动重启以应用更新
:::

> `No containers need to be restarted.`
:::info
 **容器无需重启** - 没有运行中的 Docker 容器需要重启
:::

> `No user sessions are running outdated binaries.`
:::info
**用户会话正常** - 当前登录的用户没有运行旧版本的程序
:::

> `No VM guests are running outdated hypervisor (qemu) binaries on this host.`
:::info
虚拟机状态正常 - 如果有虚拟机，它们的 QEMU 程序也是最新的
:::


#### 镜像拉取慢


#### systemctl status docker.service" and "journalctl -xeu docker.service
这个含义就是 Docker 服务启动失败了。让我们来排查问题：
```bash
# 查看 Docker 服务状态
sudo systemctl status docker.service

# 查看详细错误日志
sudo journalctl -xeu docker.service --no-pager
```

##### 常见的问题
1. 配置文件错误
2. 端口冲突或残留文件
3. 权限问题

**配置文件错误**
在变更配置文件时可能因符号导致的错误，需检查配置
```bash
# 检查 Docker 配置文件
sudo cat /etc/docker/daemon.json
```

示例：
```json
{
 "registry-mirrors": [
 "https://docker.1ms.run/"
 ]
}
```

**端口冲突或残留文件**
这一步每个环境安装不同，需确认错误信息。下方仅提供我所见到的错误。

```bash
# 清理可能的残留文件
sudo rm -rf /var/lib/docker/network/files/

# 重启 containerd
sudo systemctl restart containerd

# 再次启动 Docker
sudo systemctl start docker
```


**权限问题**
docker 启动时权限不够

```bash
# 检查 Docker socket 权限
ls -la /var/run/docker.sock

# 查看当前用户所属的用户组
id

# 将授权用户添加到 docker 用户组
sudo usermod -aG docker "$USER"

# 刷新用户组
newgrp docker
```


##### 命令:

```bash
# 创建配置目录（若不存在）
sudo mkdir -p /etc/docker

# 写入镜像加速配置（将占位地址替换为你的镜像源）
sudo tee /etc/docker/daemon.json >/dev/null <<'EOF'
{
 "registry-mirrors": [
 "https://docker.1ms.run/"
 ]
}
EOF

# 重载并重启 Docker
sudo systemctl daemon-reload
sudo systemctl restart docker

# 测试是否生效
sudo docker pull nginx
```

##### 国内镜像:

- https://docker.1ms.run/
- https://docker-0.unsee.tech/


国内镜像不稳定，不能保证是能使用成功的。
