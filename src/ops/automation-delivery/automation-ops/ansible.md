---
title: Ansible
---

# Ansible Mac 上统一控制服务器

这篇记录如何在 Mac 上安装 Ansible，并通过 SSH 免密登录统一控制多台 Linux 服务器。

## Mac 安装 Ansible

如果你使用 Homebrew：

```bash
brew install ansible
```

验证安装：

```bash
ansible --version
```

## 配置 SSH 免密登录

### Mac 生成密钥

```bash
ssh-keygen
```

生成：

- `~/.ssh/id_rsa`
- `~/.ssh/id_rsa.pub`

### 复制公钥到服务器

例如：

```bash
ssh-copy-id ubuntu@10.211.55.10
```

然后测试登录：

```bash
ssh ubuntu@10.211.55.10
```

如果不需要密码即可登录，说明免密配置成功。

六台机器都需要执行同样的配置。

## 配置 Ansible 主机清单

创建目录：

```bash
mkdir k8s-ansible
cd k8s-ansible
```

创建 `inventory.ini`：

```ini
[master]
master1 ansible_host=10.211.55.10
master2 ansible_host=10.211.55.11
master3 ansible_host=10.211.55.12

[worker]
slave1 ansible_host=10.211.55.20
slave2 ansible_host=10.211.55.21
slave3 ansible_host=10.211.55.22

[k8s:children]
master
worker

[k8s:vars]
ansible_user=ubuntu
```

## 测试连接

执行：

```bash
ansible all -i inventory.ini -m ping
```

结果示例：

<pre class="devtrail-example-output" v-pre><samp>master1 | SUCCESS
master2 | SUCCESS
master3 | SUCCESS

slave1  | SUCCESS
slave2  | SUCCESS
slave3  | SUCCESS</samp></pre>

这说明 Mac 已经可以控制全部机器。

## 同时执行命令

查看系统版本：

```bash
ansible all -i inventory.ini \
  -m shell \
  -a "cat /etc/os-release"
```

查看内核：

```bash
ansible all -i inventory.ini \
  -m shell \
  -a "uname -r"
```

查看 containerd：

```bash
ansible all -i inventory.ini \
  -m shell \
  -a "containerd --version"
```

## 批量安装软件

例如，六台机器同时安装 `curl`：

```bash
ansible all -i inventory.ini \
  -b \
  -m apt \
  -a "name=curl state=present update_cache=yes"
```

其中：

`-b`

表示使用 `sudo` 提权。

## 每台机器配置 sudo 免密

登录其中一台机器，例如 `master1`：

```bash
ssh master1
```

编辑 sudoers 配置：

```bash
sudo vim /etc/sudoers.d/ubuntu
```

加入：

```text
ubuntu ALL=(ALL) NOPASSWD:ALL
```

保存后检查：

```bash
sudo -l
```

应该看到：

<pre class="devtrail-example-output" v-pre><samp>(ALL) NOPASSWD: ALL</samp></pre>

六台机器都需要配置。
