---
title: Git Linux 安装指南
icon: git-branch
---

# Linux: Git 环境安装

适用系统：Ubuntu 22.04
安装路径：/opt/app/git

---

## 方式一：apt 快速安装

```bash
sudo apt update
sudo apt install -y git
git --version
```

---

## 方式二：源码编译安装（推荐，可控版本）

### 1. 安装编译依赖

```bash
sudo apt update
sudo apt install -y \
  build-essential \
  libssl-dev \
  libcurl4-openssl-dev \
  libexpat1-dev \
  gettext \
  zlib1g-dev \
  wget \
  tar
```

### 2. 下载源码

```bash
GIT_VERSION=2.44.0
wget https://mirrors.edge.kernel.org/pub/software/scm/git/git-${GIT_VERSION}.tar.gz
tar -zxf git-${GIT_VERSION}.tar.gz
cd git-${GIT_VERSION}
```

### 3. 编译安装到指定目录

```bash
sudo mkdir -p /opt/app/git
./configure --prefix=/opt/app/git
make -j$(nproc)
sudo make install
```

### 4. 配置环境变量

编辑 `~/.bashrc` 或 `/etc/profile`：

```bash
export GIT_HOME=/opt/app/git
export PATH=$GIT_HOME/bin:$PATH
```

使配置生效：

```bash
source ~/.bashrc
```

验证：

```bash
git --version
which git
```

---

## 全局配置

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
git config --global core.editor vim
git config --global init.defaultBranch main
```

查看配置：

```bash
git config --list
```

---

## SSH 密钥配置

生成密钥：

```bash
ssh-keygen -t ed25519 -C "you@example.com"
```

查看公钥（复制到 GitHub/GitLab）：

```bash
cat ~/.ssh/id_ed25519.pub
```

测试连接：

```bash
ssh -T git@github.com
```

---

## 常用命令

| 命令 | 说明 |
|------|------|
| `git init` | 初始化仓库 |
| `git clone <url>` | 克隆仓库 |
| `git status` | 查看状态 |
| `git add .` | 暂存所有更改 |
| `git commit -m "msg"` | 提交 |
| `git push origin main` | 推送 |
| `git pull` | 拉取并合并 |
| `git log --oneline` | 查看提交历史 |
| `git branch -a` | 查看所有分支 |
| `git checkout -b <branch>` | 创建并切换分支 |
| `git stash` | 暂存工作区 |
| `git stash pop` | 恢复暂存 |

---

## 升级

编译安装方式升级：重新下载新版源码，按源码编译步骤重新执行，`--prefix` 保持不变。

---

## 卸载

源码编译安装方式：

```bash
sudo rm -rf /opt/app/git
```

删除环境变量配置（编辑 `~/.bashrc` 移除对应行）。

apt 安装方式：

```bash
sudo apt remove --purge git
```
