---
title: MySQL Linux 安装指南
icon: database
---

# Linux: 数据库安装
适用系统：Ubuntu 22.04
---
## MySQL 8.0 安装
版本：8.0.35
安装路径：/opt/app/mysql
### 1. 安装依赖
```bash
sudo apt update
sudo apt install -y libaio1 libmecab2 libncurses5 libssl-dev
```
### 2. 下载安装包
```bash
cd /tmp
 wget https://dev.mysql.com/get/Downloads/MySQL-8.0/mysql-8.0.45-linux-glibc2.28-x86_64.tar.xz
```
### 3. 解压安装
```bash
sudo mkdir -p /opt/app/mysql
sudo tar -zxf mysql-8.0.35-linux-glibc2.28-x86_64.tar.gz -C /opt/app/mysql --strip-components=1
```
### 4. 创建用户和数据目录
```bash
sudo groupadd mysql
sudo useradd -r -g mysql -s /bin/false mysql
sudo mkdir -p /opt/app/mysql/data /opt/app/mysql/logs
sudo chown -R mysql:mysql /opt/app/mysql
```
### 5. 配置文件
创建 `/etc/mysql/my.cnf`：
```ini
[mysqld]
basedir=/opt/app/mysql
datadir=/opt/app/mysql/data
socket=/opt/app/mysql/mysql.sock
log-error=/opt/app/mysql/logs/error.log
pid-file=/opt/app/mysql/mysql.pid
port=3306
character-set-server=utf8mb4
collation-server=utf8mb4_unicode_ci
default-storage-engine=InnoDB
max_connections=500
innodb_buffer_pool_size=256M

[client]
socket=/opt/app/mysql/mysql.sock
default-character-set=utf8mb4
```
### 6. 初始化数据库
```bash
sudo /opt/app/mysql/bin/mysqld --initialize --user=mysql \
  --basedir=/opt/app/mysql \
  --datadir=/opt/app/mysql/data
```
查看临时密码：
```bash
sudo grep 'temporary password' /opt/app/mysql/logs/error.log
```
### 7. 配置 systemd 服务
创建 `/etc/systemd/system/mysql.service`：
```ini
[Unit]
Description=MySQL 8.0 Database Server
After=network.target

[Service]
Type=forking
User=mysql
Group=mysql
ExecStart=/opt/app/mysql/bin/mysqld --defaults-file=/etc/mysql/my.cnf --daemonize
ExecStop=/opt/app/mysql/bin/mysqladmin -u root -p shutdown
PIDFile=/opt/app/mysql/mysql.pid
TimeoutSec=300

[Install]
WantedBy=multi-user.target
```
```bash
sudo systemctl daemon-reload
sudo systemctl enable mysql
sudo systemctl start mysql
```
### 8. 修改 root 密码
```bash
/opt/app/mysql/bin/mysql -u root -p --socket=/opt/app/mysql/mysql.sock
```
```sql
ALTER USER 'root'@'localhost' IDENTIFIED BY 'your_password';
FLUSH PRIVILEGES;
```
### 9. 配置环境变量
```bash
export MYSQL_HOME=/opt/app/mysql
export PATH=$MYSQL_HOME/bin:$PATH
```
### Spring Boot 连接配置
```yaml
spring:
  datasource:
    url: jdbc:mysql://localhost:3306/mydb?useSSL=false&serverTimezone=Asia/Shanghai&characterEncoding=utf8mb4&allowPublicKeyRetrieval=true
    username: root
    password: your_password
    driver-class-name: com.mysql.cj.jdbc.Driver
```
常见连接问题：
- 连接被拒绝：检查 `bind-address` 配置，确认服务启动
- 时区错误：连接串加 `serverTimezone=Asia/Shanghai`
- 公钥认证失败：添加 `allowPublicKeyRetrieval=true`
---
## PostgreSQL 16 安装
版本：16.1
### 1. 添加仓库
```bash
sudo apt install -y curl ca-certificates
curl https://www.postgresql.org/media/keys/ACCC4CF8.asc | sudo apt-key add -
sudo sh -c 'echo "deb http://apt.postgresql.org/pub/repos/apt $(lsb_release -cs)-pgdg main" > /etc/apt/sources.list.d/pgdg.list'
sudo apt update
```
### 2. 安装
```bash
sudo apt install -y postgresql-16
```
### 3. 启动服务
```bash
sudo systemctl enable postgresql
sudo systemctl start postgresql
sudo systemctl status postgresql
```
### 4. 配置数据目录（可选，迁移至 /opt/app/postgresql）
```bash
sudo systemctl stop postgresql
sudo mkdir -p /opt/app/postgresql/data
sudo chown postgres:postgres /opt/app/postgresql/data
sudo -u postgres /usr/lib/postgresql/16/bin/initdb -D /opt/app/postgresql/data
```
修改 `/etc/postgresql/16/main/postgresql.conf`：
```ini
data_directory = '/opt/app/postgresql/data'
```
重启：
```bash
sudo systemctl start postgresql
```
### 5. 创建用户和数据库
```bash
sudo -u postgres psql
```
```sql
CREATE USER myuser WITH PASSWORD 'your_password';
CREATE DATABASE mydb OWNER myuser;
GRANT ALL PRIVILEGES ON DATABASE mydb TO myuser;
\q
```
### 6. 配置远程访问
编辑 `/etc/postgresql/16/main/pg_hba.conf`，添加：
```
host    all             all             0.0.0.0/0               md5
```
编辑 `postgresql.conf`：
```ini
listen_addresses = '*'
port = 5432
```
重启：
```bash
sudo systemctl restart postgresql
```
### Spring Boot 连接配置
```yaml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/mydb
    username: myuser
    password: your_password
    driver-class-name: org.postgresql.Driver
```
---
## Redis 7 安装
版本：7.2.3
安装路径：/opt/app/redis
### 1. 安装依赖
```bash
sudo apt install -y build-essential tcl
```
### 2. 下载源码编译
```bash
cd /tmp
wget https://download.redis.io/releases/redis-7.2.3.tar.gz
tar -zxf redis-7.2.3.tar.gz
cd redis-7.2.3
make -j$(nproc)
sudo make install PREFIX=/opt/app/redis
```
### 3. 创建配置和数据目录
```bash
sudo mkdir -p /opt/app/redis/{conf,data,logs,run}
sudo cp /tmp/redis-7.2.3/redis.conf /opt/app/redis/conf/redis.conf
```
### 4. 修改配置
编辑 `/opt/app/redis/conf/redis.conf`：
```ini
# 绑定地址（0.0.0.0 允许远程访问）
bind 127.0.0.1

# 端口
port 6379

# 后台运行
daemonize yes

# 日志
logfile /opt/app/redis/logs/redis.log

# 数据目录
dir /opt/app/redis/data

# PID 文件
pidfile /opt/app/redis/run/redis.pid

# 设置密码
requirepass your_password

# 最大内存
maxmemory 256mb
maxmemory-policy allkeys-lru

# 持久化
save 900 1
save 300 10
save 60 10000

appendonly yes
appendfilename "appendonly.aof"
```
### 5. 配置 systemd 服务
创建 `/etc/systemd/system/redis.service`：
```ini
[Unit]
Description=Redis 7.2.3 In-Memory Data Store
After=network.target

[Service]
Type=forking
ExecStart=/opt/app/redis/bin/redis-server /opt/app/redis/conf/redis.conf
ExecStop=/opt/app/redis/bin/redis-cli -p 6379 -a your_password shutdown
PIDFile=/opt/app/redis/run/redis.pid
Restart=on-failure

[Install]
WantedBy=multi-user.target
```
```bash
sudo systemctl daemon-reload
sudo systemctl enable redis
sudo systemctl start redis
```
### 6. 验证
```bash
/opt/app/redis/bin/redis-cli ping
/opt/app/redis/bin/redis-cli -a your_password info server
```
### 7. 配置环境变量
```bash
export REDIS_HOME=/opt/app/redis
export PATH=$REDIS_HOME/bin:$PATH
```
### Spring Boot 连接配置
```yaml
spring:
  data:
    redis:
      host: localhost
      port: 6379
      password: your_password
      timeout: 3000ms
      lettuce:
        pool:
          max-active: 8
          max-idle: 8
          min-idle: 0
```
---
## 生产安全建议
| 数据库 | 建议 |
|--------|------|
| MySQL | 删除匿名用户、禁用远程 root 登录、删除 test 数据库 |
| PostgreSQL | 修改 pg_hba.conf 限制访问 IP、使用强密码 |
| Redis | 设置 requirepass、禁用危险命令（FLUSHALL、CONFIG 等）|
MySQL 安全加固：
```bash
/opt/app/mysql/bin/mysql_secure_installation
```
Redis 禁用危险命令（在 redis.conf 中）：
```ini
rename-command FLUSHALL ""
rename-command FLUSHDB ""
rename-command CONFIG ""
rename-command KEYS ""
```
---
## 卸载
### MySQL
```bash
sudo systemctl stop mysql
sudo systemctl disable mysql
sudo rm /etc/systemd/system/mysql.service
sudo rm -rf /opt/app/mysql
sudo rm /etc/mysql/my.cnf
```
### PostgreSQL
```bash
sudo systemctl stop postgresql
sudo apt remove --purge postgresql-16
sudo rm -rf /opt/app/postgresql
```
### Redis
```bash
sudo systemctl stop redis
sudo systemctl disable redis
sudo rm /etc/systemd/system/redis.service
sudo rm -rf /opt/app/redis
```
