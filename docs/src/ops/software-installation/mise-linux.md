---
title: mise Linux 安装指南
icon: package-plus
---

# mise 安装（Linux）

mise（mise-en-place）是一个多语言运行时版本管理器，类似于 asdf、nvm、pyenv 的集合体。用一个工具统一管理 Node.js、Python、Go、Java、Ruby 等各种语言的版本。

- 官网：[https://mise.jdx.dev](https://mise.jdx.dev)
- GitHub：[https://github.com/jdx/mise](https://github.com/jdx/mise)

## 安装方式

### 方式一：通用脚本安装（推荐）

适用于任意 Linux 发行版：

```bash
curl https://mise.run | sh
```

指定安装路径：

```bash
curl https://mise.run | MISE_INSTALL_PATH=/usr/local/bin/mise sh
```

### 方式二：Ubuntu 26.04+（PPA）

```bash
sudo add-apt-repository -y ppa:jdxcode/mise
sudo apt update -y
sudo apt install -y mise
```

### 方式三：旧版 Ubuntu / Debian

```bash
sudo apt update -y && sudo apt install -y curl
sudo install -dm 755 /etc/apt/keyrings
curl -fSs https://mise.jdx.dev/gpg-key.pub | sudo tee /etc/apt/keyrings/mise-archive-keyring.asc 1> /dev/null
echo "deb [signed-by=/etc/apt/keyrings/mise-archive-keyring.asc] https://mise.jdx.dev/deb stable main" | sudo tee /etc/apt/sources.list.d/mise.list
sudo apt update -y
sudo apt install -y mise
```

### 方式四：Arch Linux（pacman）

```bash
sudo pacman -S mise
```

### 方式五：Fedora 41+ / RHEL 9+ / CentOS Stream 9+（dnf）

```bash
dnf copr enable jdxcode/mise
dnf install mise
```

### 方式六：Alpine Linux（apk）

```bash
apk add mise
```

---

## 激活 Shell

安装完成后，需要将 mise 激活到你的 Shell 中。

### Bash

```bash
echo 'eval "$(mise activate bash)"' >> ~/.bashrc
source ~/.bashrc
```

### Zsh

```bash
echo 'eval "$(mise activate zsh)"' >> ~/.zshrc
source ~/.zshrc
```

### Fish

```bash
echo 'mise activate fish | source' >> ~/.config/fish/config.fish
```

---

## 验证安装

```bash
mise --version
```

如遇到问题，运行诊断命令：

```bash
mise doctor
```

---

## 基本使用

### 安装某个语言版本

```bash
# 安装 Node.js
mise use --global node@22

# 安装 Python
mise use --global python@3.12

# 安装 Go
mise use --global go@1.22

# 安装 Java
mise use --global java@11
```

### 查看已安装版本

```bash
mise list
```

### 查看可安装版本

```bash
mise ls-remote node
```

### 在项目中固定版本

在项目根目录执行，会生成 `.mise.toml` 文件：

```bash
mise use node@20
```

### 更新 mise 自身

```bash
mise self-update
```

---

## 卸载

```bash
mise implode
```

该命令会移除 mise 二进制文件及其所有数据。
