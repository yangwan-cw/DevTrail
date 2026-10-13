---
title: VMware Workstation Pro 安装指南
icon: monitor
---

# VMware Workstation Pro

---

## 安装

### Windows 安装

1. 从 VMware 官网下载 Workstation Pro 安装包（.exe）
2. 以管理员身份运行安装程序
3. 按向导完成安装，选择安装路径
4. 重启系统使驱动生效

### Linux 安装（Ubuntu）

```bash
# 下载安装包（.bundle 格式）
chmod +x VMware-Workstation-Full-*.bundle
sudo ./VMware-Workstation-Full-*.bundle

# 安装内核模块
sudo vmware-modconfig --console --install-all
```

启动：

```bash
vmware &
```

---

## 创建虚拟机

### 新建向导流程

1. 文件 → 新建虚拟机 → 选择「自定义（高级）」
2. 硬件兼容性：选择最新版本
3. 安装来源：选择 ISO 镜像文件
4. 操作系统类型：根据实际 ISO 选择（Linux / Windows）
5. 命名虚拟机并选择存储路径
6. 处理器配置：核心数量根据宿主机性能设置
7. 内存分配：建议至少 2GB（Ubuntu Desktop 建议 4GB）
8. 网络类型：NAT（默认）/ 桥接 / 仅主机
9. SCSI 控制器：默认 LSI Logic
10. 磁盘类型：NVMe 或 SCSI
11. 创建新磁盘，分配磁盘大小（建议 40GB+）
12. 完成创建，启动虚拟机安装 OS

---

## 网络类型

| 类型 | 说明 | 适用场景 |
|------|------|----------|
| NAT | 虚拟机共享宿主机 IP 上网，外部无法直接访问虚拟机 | 日常使用，简单联网 |
| 桥接（Bridged）| 虚拟机获得独立 IP，与宿主机同网段，外部可直接访问 | 需要外部访问虚拟机 |
| 仅主机（Host-only）| 虚拟机只能与宿主机通信，无法访问外网 | 内网隔离测试 |

### 配置 NAT 静态 IP

1. 编辑 → 虚拟网络编辑器 → 选择 VMnet8（NAT）
2. 点击「NAT 设置」，记录网关 IP
3. 在虚拟机内配置静态 IP（编辑 `/etc/netplan/` 下的配置文件）

Ubuntu 22.04 示例（`/etc/netplan/00-installer-config.yaml`）：

```yaml
network:
  version: 2
  ethernets:
    ens33:
      dhcp4: false
      addresses:
        - 192.168.50.100/24
      gateway4: 192.168.50.2
      nameservers:
        addresses: [8.8.8.8, 114.114.114.114]
```

```bash
sudo netplan apply
```

---

## 快照管理

快照用于保存虚拟机某一时刻的完整状态，便于回滚。

### 创建快照

虚拟机 → 快照 → 拍摄快照
或工具栏点击快照图标。

建议在以下时机创建快照：
- 安装完操作系统后
- 安装重要软件前
- 进行危险操作前

### 恢复快照

虚拟机 → 快照 → 快照管理器 → 选择快照 → 转到

### 删除快照

快照管理器 → 选择快照 → 删除

注意：删除快照不会影响虚拟机当前状态，但会合并磁盘占用。

---

## 性能优化

### 内存配置

- 为虚拟机分配不超过宿主机物理内存 50% 的内存
- 开启「内存页面修整」（高级设置中）

### 处理器配置

- 单虚拟机建议使用宿主机核心数的 50%
- 开启「虚拟化 Intel VT-x/EPT 或 AMD-V/RVI」提升性能

### 磁盘优化

```bash
# 在虚拟机内执行（压缩磁盘空间）
sudo dd if=/dev/zero of=/zero.fill bs=1M; rm -f /zero.fill
```

然后在宿主机执行：虚拟机 → 管理 → 清理磁盘

### VMware Tools 安装

```bash
# Ubuntu 中安装开源版 tools
sudo apt install -y open-vm-tools open-vm-tools-desktop
```

安装后效果：
- 支持宿主机与虚拟机共享剪贴板
- 支持拖放文件
- 自动调整分辨率

---

## 共享文件夹

1. 虚拟机设置 → 选项 → 共享文件夹 → 总是启用
2. 添加宿主机目录路径
3. 在虚拟机中挂载点为 `/mnt/hgfs/<文件夹名>`

若挂载点不显示：

```bash
sudo vmhgfs-fuse .host:/ /mnt/hgfs -o allow_other
```

---

## 克隆虚拟机

虚拟机 → 管理 → 克隆

- 链接克隆：共享父虚拟机磁盘，节省空间，依赖父机
- 完整克隆：完全独立副本，占用更多空间

克隆后需修改：
- 主机名：`sudo hostnamectl set-hostname new-hostname`
- 静态 IP（若已配置）
- SSH Host Key（若需要唯一性）：`sudo ssh-keygen -A`

---

## 常用快捷键

| 快捷键 | 说明 |
|--------|------|
| Ctrl+Alt | 释放鼠标/键盘控制 |
| Ctrl+Alt+Enter | 全屏/退出全屏 |
| Ctrl+Alt+Del | 发送 Ctrl+Alt+Del 给虚拟机 |
| Ctrl+D | 挂起虚拟机 |
| Ctrl+Z | 暂停虚拟机 |
| Ctrl+B | 开机 |
| Ctrl+E | 关机 |
| Ctrl+R | 重启 |
| Ctrl+Shift+P | 拍摄快照 |
| Ctrl+Shift+Q | 还原到快照 |

---

## 常见问题

### 虚拟机无法启动（缺少内核模块）

```bash
sudo vmware-modconfig --console --install-all
```

### 分辨率无法调整

确认安装了 VMware Tools 或 open-vm-tools：

```bash
sudo apt install -y open-vm-tools open-vm-tools-desktop
sudo reboot
```

### 虚拟机磁盘占用过大

1. 在虚拟机内清理无用文件
2. 执行磁盘填零操作（见性能优化章节）
3. 虚拟机 → 管理 → 清理磁盘

### 宿主机和虚拟机无法 ping 通

检查防火墙规则：

```bash
sudo ufw status
sudo ufw allow from 192.168.50.0/24
```

检查 VMware 虚拟网络编辑器中对应网段配置是否正确。

### 虚拟机运行卡顿

- 增加分配内存
- 减少同时运行的虚拟机数量
- 关闭不必要的宿主机进程
- 将虚拟机文件存储在 SSD 上
