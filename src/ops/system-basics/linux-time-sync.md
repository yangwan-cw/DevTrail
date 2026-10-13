---
title: Linux 时间同步
icon: clock
---

# Linux 时间同步

如果服务器时间不正确，可能会导致系统更新、证书校验、日志排查等出现异常。

例如执行 `apt update` 时遇到类似错误：

```text
E: Release file for http://ports.ubuntu.com/ubuntu-ports/dists/noble-updates/InRelease is not valid yet
```

这通常说明机器时间和真实时间相差较大。

## 先查看系统时间

执行：

```bash
date
```

你可能会看到类似：

```text
Tue Jun 24 16:47:00 UTC 2025
```

如果这个时间明显不对，就需要同步系统时间。

## 查看时间同步状态

Ubuntu 通常使用 `systemd-timesyncd` 做时间同步。

执行：

```bash
timedatectl status
```

重点看：

```text
System clock synchronized: no
NTP service: inactive
```

如果显示未同步或 NTP 未启用，就需要开启自动时间同步。

## 开启自动时间同步

执行：

```bash
sudo timedatectl set-ntp true
```

然后重启时间同步服务：

```bash
sudo systemctl restart systemd-timesyncd
```

等待几秒后再次查看：

```bash
timedatectl status
```

如果看到：

```text
System clock synchronized: yes
```

说明时间已经同步成功。

## 再次验证

```bash
date
```

确认当前时间已经恢复正常后，再重新执行之前失败的命令，例如：

```bash
sudo apt update
```
