---
title: K8s-其他
---

# Docker 配置镜像加速

#### 一键配置命令

复制以下命令到终端执行，即可一键配置镜像：

```
bash <(wget -qO- https://xuanyuan.cloud/docker.sh)
```

支持系统：OpenCloudOS、Ubuntu、Debian、CentOS、RHEL、Rocky Linux 等主流发行版







# K8s 配置镜像加速

## 配置 config.toml（v2.x）

首先，需要在 `/etc/containerd/config.toml` 中配置 `config_path`，指定 hosts.toml 配置文件的目录路径：

```
[plugins."io.containerd.cri.v1.images".registry]
  config_path = "/etc/containerd/certs.d"
```



⚠️重要：此配置是必需的，否则 containerd 无法识别 `/etc/containerd/certs.d` 目录下的 hosts.toml 配置文件。配置完成后需要重启 containerd 服务。

## 配置文件路径（v2.x）

containerd v2.x 版本使用独立的 `hosts.toml` 文件进行配置，每个镜像仓库需要创建对应的目录和配置文件：

```
/etc/containerd/certs.d/<registry_host>/hosts.toml
```



例如，对于 docker.io，配置文件路径为：

```
/etc/containerd/certs.d/docker.io/hosts.toml
```



## 创建配置目录和文件（v2.x）

首先，为每个镜像仓库创建对应的目录和配置文件。以 docker.io 为例：

创建配置目录：

```
sudo mkdir -p /etc/containerd/certs.d/docker.io
```



2. 创建 hosts.toml 配置文件：

```
sudo nano /etc/containerd/certs.d/docker.io/hosts.toml
```



## 镜像源配置示例（v2.x）

在 hosts.toml 文件中添加以下配置内容。以 docker.io 为例：

```
server = "https://registry-1.docker.io"

[host."https://*.xuanyuan.run"]
  capabilities = ["pull", "resolve"]
  skip_verify = false
```



⚠️重要提示：对于 docker.io，`server` 字段必须使用 `https://registry-1.docker.io`，不能使用 `https://docker.io`。因为 docker.io 是命名空间，而 registry-1.docker.io 才是实际的 registry 地址。containerd 会严格校验，docker.io 下没有 /v2/ API，这可能导致配置失败。

💡重要提示：请将配置中的 `*` 替换为您的专属域名前缀。例如，如果您的专属域名为 `123abc.xuanyuan.run`，则应将 `*` 替换为 `123abc`。

其他镜像仓库配置示例：

quay.io 的配置（文件路径：`/etc/containerd/certs.d/quay.io/hosts.toml`）：

```
server = "https://quay.io"

[host."https://*-quay.xuanyuan.run"]
  capabilities = ["pull", "resolve"]
  skip_verify = false
```



gcr.io 的配置（文件路径：`/etc/containerd/certs.d/gcr.io/hosts.toml`）：

```
server = "https://gcr.io"

[host."https://*-gcr.xuanyuan.run"]
  capabilities = ["pull", "resolve"]
  skip_verify = false
```



注意：对于其他镜像仓库（如 registry.k8s.io、ghcr.io、mcr.microsoft.io 等），请按照相同的方式创建对应的目录和 hosts.toml 文件，并修改 `server` 和 `host` 字段为对应的仓库地址和您的专属域名。

## TLS 配置（v2.x）

如果遇到证书验证失败的问题，可以在 hosts.toml 中设置 `skip_verify = true`：

```
server = "https://registry-1.docker.io"

[host."https://*.xuanyuan.run"]
  capabilities = ["pull", "resolve"]
  skip_verify = true
```



可针对不同仓库的 hosts.toml 文件分别设置。

## 应用配置（v2.x）

首次配置：修改了 `config.toml` 文件后，需要重启 containerd 服务使配置生效：

```
sudo systemctl restart containerd
```



建议重启后使用 `journalctl -u containerd -f` 观察是否有报错信息。

后续更新：首次配置完成后，后续如果只需要修改 `/etc/containerd/certs.d/` 目录下的 hosts.toml 文件，不需要重启 containerd 服务。containerd 会自动检测并加载新的配置。

## 验证配置是否生效（v2.x）

配置完成后，尝试拉取镜像验证配置是否生效：

```
sudo crictl pull docker.io/library/nginx:alpine
```



或使用 nerdctl：

```
sudo nerdctl pull nginx:alpine
```



若配置生效，镜像将从您设置的专属域名拉取，而非默认 registry-1.docker.io。
