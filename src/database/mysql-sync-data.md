
---
title: 实现MySQL 跨地域双活 + 双向异步复制 + 表级过滤
icon: database
---


# 实现MySQL 跨地域双活 + 双向异步复制 + 表级过滤



# 整体架构



# 服务器规划
| 配置项 | 北京节点 | 上海节点 |
|---|---|---|
| 主机名 | mysql-bj | mysql-sh |
| IP | 10.244.137.64 | 10.211.55.12 |
| 操作系统 | Ubuntu 22.04 | Ubuntu 22.04 |
| CPU | 2C | 2C |
| 内存 | 4GB | 4GB |
| 磁盘 | 30GB | 30GB |
| MySQL | 8.4.8 | 8.4.8 |
| 部署方式 | Docker Compose | Docker Compose |
| 容器名称 | mysql-bj | mysql-sh |
| 宿主机端口 | 3306 | 3306 |
| 容器端口 | 3306 | 3306 |



# Mysql 参数规划
| 参数 | 北京 | 上海 | 作用 |
|---|---|---|---|
| `server_id` | 1 | 2 | 标识数据库实例 |
| `log_bin` | ON | ON | 开启二进制日志 |
| `binlog_format` | ROW | ROW | 记录行级数据变化 |
| `gtid_mode` | ON | ON | 全局事务标识 |
| `enforce_gtid_consistency` | ON | ON | 保证 GTID 兼容性 |
| `log_replica_updates` | ON | ON | 将复制事务写入本地 Binlog |
| `auto_increment_increment` | 2 | 2 | 自增步长 |
| `auto_increment_offset` | 1 | 2 | 自增起始偏移 |
| `read_only` | OFF | OFF | 允许本地写入 |
| `replicate_do_table` | 5 张表 | 5 张表 | 表级复制过滤 |



# 组件规划
| 组件 | 是否需要 | 用途 |
|---|---|---|
| Docker | ✅ | 容器运行环境 |
| Docker Compose | ✅ | 服务编排 |
| MySQL 8.4.8 | ✅ | 数据存储与复制 |
| Binlog | ✅ | 数据变更记录 |
| GTID | ✅ | 事务标识与复制定位 |
| MGR | ❌ | 暂不使用 |
| MySQL Shell | ❌ | 暂不使用 |
| MySQL Router | ❌ | 暂不使用 |
| Keepalived | ❌ | 暂不使用 |
| VIP | ❌ | 暂不使用 |
| Canal | ❌ | 暂不使用 |
| Kafka | ❌ | 暂不使用 |


# 目录结构规划

两台机器保持相同的目录结构。
```
/opt/mysql/
├── docker-compose.yml
├── .env
├── conf/
│   └── my.cnf
├── data/
├── logs/
├── backup/
└── sql/
    ├── 01-schema.sql
    ├── 02-init-data.sql
    ├── 03-insert-test.sql
    ├── 04-update-test.sql
    ├── 05-delete-test.sql
    ├── 06-conflict-test.sql
    └── 07-verify.sql
```

| 目录或文件 | 用途 |
|---|---|
| `docker-compose.yml` | MySQL 容器编排 |
| `.env` | 环境变量、密码 |
| `conf` | MySQL 配置 |
| `data` | 数据持久化 |
| `logs` | 日志文件 |
| `backup` | 数据备份 |
| `sql` | 初始化及测试脚本 |


## 测试数据规划
需要同步的表

| 数据库 | 表名 | 作用 |
|---|---|---|
| webapp | luban_user | 用户信息 |
| webapp | luban_vm_user | 虚拟机用户 |
| webapp | luban_user_group | 用户组 |
| webapp | luban_user_group_relation | 用户与用户组关联 |
| common | t_luban_local_user | 本地认证用户 |


## 不需要同步的表
| 数据库 | 表名 | 作用 |
|---|---|---|
| webapp | luban_project | 项目信息 |
| webapp | luban_task | 任务信息 |
| common | t_system_config | 本地系统配置 |

# 服务器检查

## 查看操作系统
> cat /etc/os-release
```shell
PRETTY_NAME="Ubuntu 24.04.3 LTS"
NAME="Ubuntu"
VERSION_ID="24.04"
VERSION="24.04.3 LTS (Noble Numbat)"
VERSION_CODENAME=noble
ID=ubuntu
ID_LIKE=debian
HOME_URL="https://www.ubuntu.com/"
SUPPORT_URL="https://help.ubuntu.com/"
BUG_REPORT_URL="https://bugs.launchpad.net/ubuntu/"
PRIVACY_POLICY_URL="https://www.ubuntu.com/legal/terms-and-policies/privacy-policy"
UBUNTU_CODENAME=noble
LOGO=ubuntu-logo
````

## 查看 CPU 架构
> uname -m
```shell
aarch64
```
## 查看服务器资源
```shell
nproc
free -h
df -h /
```

## 查看网络地址
```shell
ip -br addr
```

## 查看 Docker 环境

```shell
docker --version
docker compose version
```


