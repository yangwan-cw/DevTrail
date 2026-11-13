---
title: 青龙定时备份 Docker MySQL 操作手册
icon: database
---

# 青龙定时备份 Docker MySQL 操作手册

适用环境：Ubuntu 22.04、Docker、青龙面板、运行中的 MySQL 容器。本文根据已有操作记录整理，保留定时运行所必需的安全与校验步骤；在实际服务器上仍需完成手动备份、定时执行与恢复演练验收。版本：2026-11-11。
## 方案与执行位置

青龙定时触发 Ubuntu 宿主机上的备份脚本；脚本使用 docker exec 调用现有运行中的 MySQL 容器内的 mysqldump，将 SQL 压缩到宿主机目录。不创建新 MySQL 服务，不复制运行中的 /var/lib/mysql。
执行链路：青龙定时任务 → SSH 受限公钥 → 宿主机固定备份脚本 → 现有 MySQL 容器 `mysqldump` → 宿主机压缩备份文件。

| 示例参数 | 含义 | 操作前需要确认 |
| --- | --- | --- |
| `qinglong` | 青龙容器名 | 与 `docker ps` 输出一致 |
| `mysql` | 现有 MySQL 容器名 | 已安装 `mysql` 和 `mysqldump` 客户端 |
| `192.168.2.112` | Ubuntu 宿主机地址 | 青龙容器能访问该地址的 SSH 端口 |
| `luban-common`、`stp_dev`、`stp_dev_backup`、`stpdoe` | 四个示例业务库 | 按实际需求修改脚本中的完整库列表 |
| `/mnt/mysql-scheduled-backups` | 宿主机备份输出目录 | 确认容量、真实挂载及故障域 |
| `/ql/data/ssh` | 青龙容器内密钥目录 | 位于已配置的青龙持久化数据卷中 |

下面未标注“青龙容器内”或“MySQL 交互终端”的命令均在 Ubuntu 宿主机执行。SSH 目标、容器名和数据库名应全文同步替换。

## 前置条件与容器检查

前置条件： 青龙容器和 MySQL 容器运行中；宿主机 sshd 与青龙内 ssh 可用；mysql 容器具备 mysql、mysqldump；输出目录有足够容量；MySQL 账号具备备份权限。不能将数据库原始数据目录当作定时备份目录。
以下命令在 Ubuntu 宿主机执行：
```bash
docker ps --format 'table {{.Names}}\t{{.Image}}\t{{.Status}}'
docker exec mysql mysqldump --version
docker exec -it mysql mysql -uroot -p
```
在 MySQL 交互终端执行：
```sql
SHOW DATABASES;
```
核对四个业务库，然后 exit。生产环境应使用专用备份账户，按实际导出内容分配 SELECT、SHOW VIEW、TRIGGER、EVENT、例程相关及可能需要的其他权限；不建议定时使用 root。
## 配置 MySQL 备份凭据

在宿主机创建凭据文件：
```bash
sudo install -d -m 700 -o root -g root /opt/qinglong/secrets
sudo vim /opt/qinglong/secrets/mysql-backup.cnf
```
内容（替换成实际备份账户与密码；不要将密码提交 Git 或写入任务日志）：
```ini
[client]
user=backup_user
password=替换为实际密码
```
```bash
sudo chmod 600 /opt/qinglong/secrets/mysql-backup.cnf
docker cp /opt/qinglong/secrets/mysql-backup.cnf mysql:/tmp/mysql-backup.cnf
docker exec mysql chmod 600 /tmp/mysql-backup.cnf
docker exec mysql mysql --defaults-extra-file=/tmp/mysql-backup.cnf -e 'SHOW DATABASES;'
```
如果使用原先已验证的 root 配置，可暂时保留，但应尽快改为专用账户。--defaults-extra-file 必须出现在客户端的其他常规选项之前。
上面的 `docker cp` 仅用于临时连接验证，`/tmp` 文件会随 MySQL 容器重建消失。长期定时运行前，在**现有 MySQL 服务**的 Compose `volumes` 中追加只读挂载，保留原有数据卷、镜像及其他参数：

```yaml
services:
  mysql:
    # 保留现有服务配置，仅向原有 volumes 列表追加这一项。
    volumes:
      - /opt/qinglong/secrets/mysql-backup.cnf:/run/secrets/mysql-backup.cnf:ro
```

这不是完整 MySQL Compose 文件，不能直接覆盖现有配置。确认宿主机源文件存在后，在维护窗口使用原 Compose 项目重建该服务，保留原有数据库数据卷；不要执行 `down -v`。下方脚本已使用 `/run/secrets/mysql-backup.cnf`，应先验证：

```bash
docker exec mysql mysql --defaults-extra-file=/run/secrets/mysql-backup.cnf -e 'SHOW DATABASES;'
```

凭据为 root 所有、权限 `600`；如果容器配置了非 root 的 exec 用户，应通过受控的用户/组权限让实际执行客户端的身份读取，不将文件开放为所有用户可读。
## 编写宿主机备份脚本

创建目录并编辑脚本：
```bash
sudo install -d -m 700 -o root -g root /opt/qinglong/scripts
sudo vim /opt/qinglong/scripts/mysql-backup.sh
```
脚本完整内容：
```bash
#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

CONTAINER='mysql'
MYSQL_CNF='/run/secrets/mysql-backup.cnf'
BACKUP_DIR='/mnt/mysql-scheduled-backups'
DATE="$(date +%Y%m%d_%H%M%S)"
FINAL="${BACKUP_DIR}/stp_${DATE}.sql.gz"
PART="${FINAL}.part"

# 防止任务重叠；异常时保留此前成功的备份
exec 9>/run/lock/stp-mysql-backup.lock
flock -n 9 || { echo 'ERROR: 上一次备份仍在运行' >&2; exit 1; }

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"
trap 'rm -f "$PART"' EXIT

echo "开始备份：$(date '+%F %T')"
docker exec "$CONTAINER" \
  mysqldump --defaults-extra-file="$MYSQL_CNF" \
  --single-transaction --quick --routines --triggers --events \
  --hex-blob --no-tablespaces \
  --databases luban-common stp_dev stp_dev_backup stpdoe \
  | gzip -c > "$PART"

test -s "$PART"
gzip -t "$PART"
mv "$PART" "$FINAL"
trap - EXIT

echo "备份成功：$FINAL"
du -h "$FINAL"
echo "结束时间：$(date '+%F %T')"
```
权限设置：
```bash
sudo chown root:root /opt/qinglong/scripts/mysql-backup.sh
sudo chmod 700 /opt/qinglong/scripts/mysql-backup.sh
```
脚本及其父目录、依赖配置不得被 mysqlbackup 或其他普通用户修改。set -o pipefail 能确保 mysqldump 失败不会被成功的 gzip 掩盖。备份期间避免针对相关表进行 ALTER/DROP/RENAME/TRUNCATE 等 DDL；非事务表还需另行处理一致性问题。
## 手动执行与文件校验

先检查备份目标的磁盘容量：
```bash
sudo install -d -m 700 -o root -g root /mnt/mysql-scheduled-backups
df -h /mnt/mysql-scheduled-backups
sudo /opt/qinglong/scripts/mysql-backup.sh
ls -lh /mnt/mysql-scheduled-backups/
```
针对实际生成的文件执行：
```bash
gzip -t /mnt/mysql-scheduled-backups/stp_实际时间.sql.gz
```
只有脚本退出码为 0，且文件非空、gzip -t 通过，才视为“导出完成”。这不等于恢复验证；正式上线后需定期在隔离 MySQL 实例中进行完整导入、核对表和关键数据。
## 创建受限 SSH 执行账号

宿主机执行（已存在则跳过创建）：
```bash
id mysqlbackup || sudo useradd -m -s /bin/bash mysqlbackup
sudo install -d -m 700 -o mysqlbackup -g mysqlbackup /home/mysqlbackup/.ssh
```
不要把 mysqlbackup 加入 docker 用户组。
## 生成青龙专用 SSH 密钥

宿主机执行：
```bash
docker exec qinglong mkdir -p /ql/data/ssh
docker exec qinglong chmod 700 /ql/data/ssh
docker exec qinglong ssh-keygen -t ed25519 -f /ql/data/ssh/mysql_backup_key -N ''
docker exec qinglong chmod 600 /ql/data/ssh/mysql_backup_key
docker exec qinglong cat /ql/data/ssh/mysql_backup_key.pub
```
生成过密钥的环境不要重复覆盖。仅复制 .pub 的整行公钥；私钥只保留在受保护的青龙持久化数据目录。
## 限制公钥与 sudo 执行权限

宿主机编辑：
```bash
sudo vim /home/mysqlbackup/.ssh/authorized_keys
```
将“生成青龙专用 SSH 密钥”小节输出的完整公钥作为一行添加，在公钥前加下列限制，示意：
```text
restrict,command="sudo -n /opt/qinglong/scripts/mysql-backup.sh" ssh-ed25519 AAAA... 真实公钥备注
```
这里的 AAAA... 是占位文字，必须替换为密钥生成步骤输出的完整真实公钥。不要保留一条不受限制的相同公钥授权，否则仍能绕过强制命令进入 Shell。
```bash
sudo chown mysqlbackup:mysqlbackup /home/mysqlbackup/.ssh/authorized_keys
sudo chmod 600 /home/mysqlbackup/.ssh/authorized_keys
sudo visudo -f /etc/sudoers.d/mysqlbackup
```
在 visudo 中加入唯一允许的固定命令：
```text
mysqlbackup ALL=(root) NOPASSWD: /opt/qinglong/scripts/mysql-backup.sh
```
```bash
sudo visudo -c
```
确保这个账号没有额外的宽泛 sudo / Docker 权限，也不要允许该账号改写备份脚本或其父目录。SSH 连接应该只执行脚本并自动退出，而非进入 mysqlbackup@stp-java:~$ 交互终端。
## 校验宿主机 SSH 指纹

在宿主机查看 SSH 服务器真实指纹：
```bash
sudo ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
```
在青龙容器内获取公钥（下面可直接从宿主机调用 docker exec）：
```bash
docker exec qinglong sh -c 'ssh-keyscan -t ed25519 192.168.2.112 > /ql/data/ssh/known_hosts'
docker exec qinglong ssh-keygen -lf /ql/data/ssh/known_hosts
```
人工确认青龙输出的 SHA256 指纹与宿主机输出的指纹完全一致。ssh-keyscan 本身不验证身份，指纹不同必须停止排查，绝不能直接关闭严格校验。
## 验证免交互远程备份

宿主机执行：
```bash
docker exec -it qinglong bash
```
在青龙容器内：
```bash
ssh -T -o ConnectTimeout=15 -i /ql/data/ssh/mysql_backup_key \
  -o UserKnownHostsFile=/ql/data/ssh/known_hosts \
  -o StrictHostKeyChecking=yes \
  -o BatchMode=yes \
  mysqlbackup@192.168.2.112
```
验收标准： 不询问密码，不进入宿主机 Shell；直接输出备份脚本的日志，备份成功后返回青龙终端。再到宿主机检查最新 .sql.gz 的大小、压缩文件校验及脚本退出状态。
## 配置青龙定时任务

打开青龙 Web 面板 → 定时任务 → 新建任务，配置：
示例设置如下（按北京时间每天凌晨 02:00 执行）：

| 配置项 | 示例值 |
| --- | --- |
| 任务名称 | Docker MySQL 每日备份 |
| 定时规则 | `0 2 * * *`（五字段：分、时、日、月、周） |
| 六字段界面 | `0 0 2 * * *`（首字段为秒，仅在界面要求时使用） |
| 时区 | `Asia/Shanghai`，保存后核对页面显示的下次运行时间 |

任务命令：
```bash
ssh -T -o ConnectTimeout=15 -i /ql/data/ssh/mysql_backup_key -o UserKnownHostsFile=/ql/data/ssh/known_hosts -o StrictHostKeyChecking=yes -o BatchMode=yes mysqlbackup@192.168.2.112
```
保存后立即手动运行一次，检查青龙任务日志是否完整、退出码是否成功，并确认宿主机出现新时间戳的备份文件。青龙任务运行用户须有私钥读取权限；如果控制台和任务执行用户不同，需调整密钥的归属与执行上下文，不能开放私钥权限。
## 上线验收与长期维护

逐项确认：
- 备份对象包含四个业务库；其他新业务库上线时同步更新列表。
- 青龙每天定时触发，且失败能告警；脚本执行日志无明文密码。
- 脚本管道失败即失败；.part 文件不会被当成有效备份。
- MySQL 容器重建后，客户端凭据文件仍可用。
- 备份目标不与生产数据库共用故障域：优先 NAS、备份服务器或异地存储；空间不足时不启动循环备份。
- 定义备份保留策略（例如 7 日、4 周、3 月），先确认有成功恢复过的备份，再设计自动清理。
- 定期在隔离环境实际恢复 SQL，核对数据库对象、表数量与关键记录；gzip -t 只证明压缩文件完整。
- 备份脚本、authorized_keys、sudoers、青龙私钥均按最小权限管理。
注意： 本文中的 /mnt/mysql-scheduled-backups 为已使用过的示例路径。若它仍位于剩余空间较少的系统盘，定时任务上线前必须更换为实际可用的独立备份目标。

## 隔离恢复演练

`gzip -t` 只能证明压缩流没有损坏，不能证明 SQL 能导入、权限齐全或业务数据正确。使用与源库兼容的隔离测试实例，先准备独立容器 `mysql-restore-test` 和容器内恢复凭据 `/run/secrets/mysql-restore.cnf`，再执行：

```bash
# 仅在隔离恢复环境中执行，替换为真实备份路径。
# SQL 包含 --databases 生成的建库与选库语句，不能导入生产实例。
set -o pipefail
BACKUP_FILE=/mnt/mysql-scheduled-backups/stp_实际时间.sql.gz
gzip -t "$BACKUP_FILE" && \
  gzip -dc "$BACKUP_FILE" | \
  docker exec -i mysql-restore-test \
    mysql --defaults-extra-file=/run/secrets/mysql-restore.cnf
```

恢复账号需要执行建库、建表、视图、例程、事件等语句的相应权限；备份账号不能直接当作恢复账号。隔离实例禁用事件调度与外部业务连接，避免恢复的事件或应用任务产生副作用。导入后核对四个数据库、表/视图/例程/事件数量、关键记录及业务抽样查询，记录恢复耗时和结果。

本方案备份业务库，不包含 MySQL 用户授权和完整实例配置，也不提供基于 binlog 的时间点恢复。GTID 环境应按实际复制/恢复方案评估 `--set-gtid-purged`，不要直接套用其他实例的 GTID 状态。

## 常见问题

| 现象 | 排查方向 | 处理方式 |
| --- | --- | --- |
| 青龙任务提示 `ssh: not found` | 容器缺少 OpenSSH 客户端 | 用匹配镜像的包管理方式或定制镜像安装，并验证重建后仍可用 |
| SSH 要求输入密码 | 私钥路径、执行用户、authorized_keys 权限或 sudo 配置不符 | 检查任务实际身份与 `sudo -n`；不改成密码交互任务 |
| SSH 能进入宿主机 Shell | 相同公钥存在无限制授权，或强制命令未生效 | 删除重复的不受限授权，重新验收只能执行备份 |
| 容器重建后备份认证失败 | 仍依赖临时 `/tmp` 凭据 | 检查固定只读挂载与 `MYSQL_CNF` 路径 |
| mysqldump 权限不足 | 视图、触发器、事件、例程或 GTID 相关权限缺失 | 根据实际 MySQL 版本和错误补充最小权限，不直接授予全局管理员 |
| 有压缩文件但导出失败 | 忽略管道退出码或拿 `.part` 当成成品 | 使用本文 Bash 脚本与 pipefail，仅认可成功发布的文件 |
| NAS 未挂载却写入系统盘 | 相同目录落回本地文件系统 | 启动前核对挂载；独立挂载点可增加 `mountpoint -q` 检查，失败就退出 |
| 任务长期运行 | 数据量、磁盘 I/O、网络、数据库负载 | 从宿主机检查导出进程和存储，按备份耗时设置任务超时；避免重叠 |

## 参考资料

- [MySQL mysqldump 官方手册](https://dev.mysql.com/doc/refman/8.4/en/mysqldump.html)：参数、一致性、权限和恢复边界以实际 MySQL 版本为准。
- [青龙官方项目](https://github.com/whyour/qinglong)：任务调度、持久化目录及版本说明以安装版本为准。
