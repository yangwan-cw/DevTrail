---
title: RabbitMQ Linux 安装指南
icon: messages-square
---

# Linux: RabbitMQ 环境安装

适用系统：Ubuntu 22.04
安装路径：/opt/app/rabbitmq

---

## 安装 Erlang

RabbitMQ 依赖 Erlang，需先安装匹配版本。

### 1. 添加 Erlang 仓库

```bash
curl -1sLf 'https://dl.cloudsmith.io/public/rabbitmq/rabbitmq-erlang/setup.deb.sh' | sudo -E bash
```

### 2. 安装 Erlang

```bash
sudo apt update
sudo apt install -y erlang-base \
  erlang-asn1 \
  erlang-crypto \
  erlang-eldap \
  erlang-ftp \
  erlang-inets \
  erlang-mnesia \
  erlang-os-mon \
  erlang-parsetools \
  erlang-public-key \
  erlang-runtime-tools \
  erlang-snmp \
  erlang-ssl \
  erlang-syntax-tools \
  erlang-tftp \
  erlang-tools \
  erlang-xmerl
```

验证：

```bash
erl -version
```

---

## 安装 RabbitMQ

### 1. 添加 RabbitMQ 仓库

```bash
curl -1sLf 'https://dl.cloudsmith.io/public/rabbitmq/rabbitmq-server/setup.deb.sh' | sudo -E bash
```

### 2. 安装

```bash
sudo apt update
sudo apt install -y rabbitmq-server
```

### 3. 启动服务

```bash
sudo systemctl enable rabbitmq-server
sudo systemctl start rabbitmq-server
sudo systemctl status rabbitmq-server
```

---

## 配置管理界面插件

```bash
sudo rabbitmq-plugins enable rabbitmq_management
```

重启生效：

```bash
sudo systemctl restart rabbitmq-server
```

访问管理界面：`http://localhost:15672`
默认账号：guest / guest（仅限本机访问）

---

## 用户管理

### 创建管理员用户

```bash
sudo rabbitmqctl add_user admin your_password
sudo rabbitmqctl set_user_tags admin administrator
sudo rabbitmqctl set_permissions -p / admin ".*" ".*" ".*"
```

### 查看用户

```bash
sudo rabbitmqctl list_users
```

### 修改密码

```bash
sudo rabbitmqctl change_password admin new_password
```

### 删除 guest 用户（生产环境建议）

```bash
sudo rabbitmqctl delete_user guest
```

---

## 虚拟主机管理

```bash
# 创建虚拟主机
sudo rabbitmqctl add_vhost /myapp

# 授予用户权限
sudo rabbitmqctl set_permissions -p /myapp admin ".*" ".*" ".*"

# 列出虚拟主机
sudo rabbitmqctl list_vhosts
```

---

## 配置文件

RabbitMQ 主配置文件：`/etc/rabbitmq/rabbitmq.conf`

基础配置示例：

```ini
# 监听端口
listeners.tcp.default = 5672

# 管理界面端口
management.tcp.port = 15672

# 日志级别
log.console.level = info

# 内存水位线（超过该比例触发流控）
vm_memory_high_watermark.relative = 0.6

# 磁盘空间水位线（低于该值触发流控）
disk_free_limit.absolute = 2GB
```

修改配置后重启：

```bash
sudo systemctl restart rabbitmq-server
```

---

## 性能调优

### 内核参数优化

编辑 `/etc/sysctl.conf`：

```ini
net.core.somaxconn = 65536
net.ipv4.tcp_max_syn_backlog = 65536
fs.file-max = 1000000
```

应用：

```bash
sudo sysctl -p
```

### 进程文件描述符

编辑 `/etc/systemd/system/rabbitmq-server.service.d/limits.conf`（需创建目录）：

```ini
[Service]
LimitNOFILE=64000
```

```bash
sudo systemctl daemon-reload
sudo systemctl restart rabbitmq-server
```

---

## 备份与恢复

### 导出定义（交换机、队列、绑定、用户）

```bash
sudo rabbitmqadmin export /opt/app/rabbitmq/backup/rabbitmq_definitions.json
```

### 导入定义

```bash
sudo rabbitmqadmin import /opt/app/rabbitmq/backup/rabbitmq_definitions.json
```

### 定时备份脚本

```bash
#!/bin/bash
BACKUP_DIR=/opt/app/rabbitmq/backup
DATE=$(date +%Y%m%d_%H%M%S)

mkdir -p $BACKUP_DIR
sudo rabbitmqadmin export $BACKUP_DIR/definitions_$DATE.json
find $BACKUP_DIR -name "*.json" -mtime +7 -delete
echo "备份完成: definitions_$DATE.json"
```

---

## 查看状态

```bash
# 查看节点状态
sudo rabbitmqctl status

# 查看队列
sudo rabbitmqctl list_queues

# 查看连接
sudo rabbitmqctl list_connections

# 查看消费者
sudo rabbitmqctl list_consumers
```

---

## 卸载

```bash
sudo systemctl stop rabbitmq-server
sudo systemctl disable rabbitmq-server
sudo apt remove --purge rabbitmq-server
sudo apt remove --purge erlang*
sudo rm -rf /var/lib/rabbitmq
sudo rm -rf /etc/rabbitmq
sudo rm -rf /opt/app/rabbitmq
```
