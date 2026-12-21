---
title: MySQL
icon: database
---

# MySQL 入门教程

本教程分为十五章，可通过侧边栏切换章节。

- [第一章：数据库基础与安装使用](./mysql.md)
- [第二章：MySQL 数据类型](./mysql-data-types.md)
- [第三章：管理员操作与权限原理](./mysql-administration.md)
- [第四章：DDL 数据定义语言](./mysql-ddl.md)
- [第五章：DML 数据操作](./mysql-dml.md)
- [SELECT：查询基础](./mysql-select.md)
- [条件查询：WHERE 与条件表达式](./mysql-where.md)
- [排序与分页：ORDER BY 和 LIMIT](./mysql-order-pagination.md)
- [分组查询与聚合统计](./mysql-group-by.md)
- [常见函数与窗口函数](./mysql-functions.md)
- [连接查询：JOIN 与多表关联](./mysql-join.md)
- [子查询与 CTE](./mysql-subqueries.md)
- [MySQL 内部架构](./mysql-architecture.md)
- [索引原理](./mysql-indexes.md)
- [事务与锁](./mysql-transactions.md)
- [日志与持久化](./mysql-logs.md)
- [SQL 性能优化](./mysql-performance.md)
- [MySQL 主从复制](./mysql-replication.md)
- [MySQL 高可用架构](./mysql-ha.md)
- [分库分表与分布式数据库](./mysql-sharding.md)

示例以 MySQL 8.4 LTS 为基准，Ubuntu 系统软件源提供的版本可能不同，请先执行 `SELECT VERSION();` 确认。

终端代码块使用 `bash`，进入 MySQL 后执行的语句使用 `sql`。SQL 语句以分号结束；密码占位符执行前必须替换为自己的强密码。

## 第一章：数据库基础与 MySQL 安装使用

### 1. 数据库背景介绍

#### 为什么需要数据库

在日常生活中，我们经常使用微信、抖音、电商平台以及各种网站和 App。这些应用每天都会产生大量数据，例如用户信息、订单记录、商品信息、聊天记录等。

以一个简单的用户注册功能为例：当用户输入账号、密码并完成注册后，系统需要保存用户的相关信息，以便用户下次登录时能够找到对应的账号。

那么，这些数据应该保存在哪里？

最简单的方式，是将数据写入文件。例如，可以把用户信息保存为 JSON 或文本文件。

这种方式对于少量数据和简单应用是可行的。但是，随着用户数量增加，我们很快会遇到一些问题：

1. **数据查询**：如果需要根据用户名查找某个用户，怎样快速定位对应的数据？
2. **并发访问**：如果多个用户同时修改数据，如何避免产生冲突？
3. **数据一致性**：如果一次业务操作涉及多个数据修改，怎样保证它们正确完成？
4. **数据恢复**：如果程序崩溃或服务器异常，如何尽可能恢复已经保存的数据？
5. **数据管理**：如何方便地增加、修改、删除和统计数据？

虽然这些问题也可以通过自行开发程序解决，但实现和维护成本会逐渐增加。

因此，我们通常会使用专门的软件来管理数据，这类软件称为**数据库管理系统（Database Management System，DBMS）**。

数据库管理系统不仅负责保存数据，还提供查询、事务、并发控制、权限管理和故障恢复等能力。

#### 常见的数据库管理系统

随着软件系统的发展，出现了多种数据库产品，例如 **MySQL、PostgreSQL、Oracle Database 和 Microsoft SQL Server**。

这些数据库在功能、性能特征、许可方式、生态和适用场景上各有不同，并不存在适用于所有业务场景的统一最优选择。

#### 当前流行的数据库排行

下面展示 **DB-Engines 2026 年 10 月综合榜单前十名**，包含关系型、文档、键值等不同数据库模型，MySQL 在该榜单位列第 2。

![2026 年 10 月 DB-Engines 数据库流行度排行前十名，MySQL 位列第二](/images/database/db-engines-ranking-2026-10.svg)

数据直接来自榜单发布方 [DB-Engines Ranking](https://db-engines.com/en/ranking)，查阅日期为 **2026 年 10 月 21 日**。DB-Engines 是第三方排行机构，这里引用的是其自行发布的一手数据，并非数据库厂商联合发布的官方排名。

该榜单每月更新，综合网络提及、搜索兴趣、技术讨论、招聘及职业与社交网络等信号衡量流行度，**不代表市场份额、安装数量或数据库性能**。统计方法见 [DB-Engines 排名说明](https://db-engines.com/en/ranking_definition)。图表保留为当月快照，不会自动随原站更新。

其中，MySQL 是应用广泛的关系型数据库管理系统之一，拥有成熟的生态、完善的文档和丰富的实践资料。其社区版本可以在相应开源许可证条件下使用，也提供商业产品与服务。

因此，本教程选择 MySQL 作为学习对象，从数据库的基本概念开始，逐步学习 SQL、数据类型、索引、事务、锁、存储引擎、查询优化以及底层工作原理。

学习目标不仅是能够编写 SQL，还要理解：**数据为什么这样组织、数据库如何执行查询，以及如何保证数据的正确性和系统的性能。**


### 2. 数据库、DBMS 与关系型数据库

#### Database 和 DBMS 有什么区别？

**数据库（Database）是按一定结构组织起来的数据集合；数据库管理系统（DBMS）是管理这些数据的软件。** 例如，`devtrail` 是我们创建的数据库，MySQL 是负责管理它的软件。日常说“安装 MySQL 数据库”，实际安装的是 DBMS。

文件存储并非不能做查询或并发控制，而是通常要由应用自行实现索引、锁、校验、恢复和权限。DBMS 将这些通用能力集中提供，让不同应用可以遵循一致的规则访问数据。数据库依然需要备份；事务和故障恢复不能替代备份。

#### 什么是关系型数据库？

关系型数据库以关系模型组织数据，通常表现为表。不同表通过字段建立关联，例如订单表的 `user_id` 对应用户表的 `id`；外键约束可以进一步保证引用的数据确实存在。

| 术语 | 含义 | 用户表示例 |
| --- | --- | --- |
| 表（Table） | 同一类数据的集合，有预先定义的结构 | `users` |
| 行（Row） | 一条记录 | 一个用户 |
| 列（Column） | 记录的某一项属性，有指定类型 | `username` |
| 主键（Primary Key） | 唯一标识每行，不能重复、不能为 NULL | `id` |

一个表只有一个主键约束，但主键可以由多个列组成。没有 `ORDER BY` 时，不应依赖查询返回行的先后顺序。

#### 什么是 SQL？

SQL（Structured Query Language，结构化查询语言）用于定义、查询和管理关系型数据。它描述“想要什么数据”，数据库决定具体执行方式。

| 类别 | 常见语句 | 用途 |
| --- | --- | --- |
| 结构定义 | `CREATE`、`ALTER`、`DROP` | 创建、修改和删除数据库对象 |
| 数据操作 | `INSERT`、`UPDATE`、`DELETE` | 新增、修改、删除记录 |
| 数据查询 | `SELECT` | 查询记录及统计 |
| 权限控制 | `GRANT`、`REVOKE` | 授予和撤销权限 |
| 事务控制 | `START TRANSACTION`、`COMMIT`、`ROLLBACK` | 管理一次事务 |

SQL 有标准，但各产品的自增列、日期函数、分页和管理语法存在差异，不能假定所有 SQL 都能直接跨产品运行。

#### MySQL、PostgreSQL、Oracle 有什么区别？

| 产品 | 主要特点 | 学习时需要注意 |
| --- | --- | --- |
| MySQL | 常用于 Web 业务，InnoDB 提供事务、行锁和外键 | 本文使用其账号、类型和 SQL 语法 |
| PostgreSQL | 强调 SQL 能力、复杂查询与扩展机制 | 与 MySQL 的类型、扩展和管理方式不同 |
| Oracle Database | 提供丰富的企业数据库与管理能力 | 授权许可、部署架构和运维体系需要单独学习 |

三者都可以处理事务型业务。选择时应结合现有系统、团队能力、功能需求和许可成本，不能只按“哪个更快”判断。

### 3. MySQL 的基本架构

<figure class="devtrail-structure-diagram" aria-label="结构示意"><pre v-pre>命令行 mysql / DBeaver / Navicat / 应用程序驱动&#10;                     ↓ Socket 或 TCP 连接&#10;MySQL Server（mysqld）&#10;  连接与身份认证 → 权限检查 → SQL 解析与优化 → 执行&#10;                                               ↓&#10;                                      InnoDB 等存储引擎&#10;                                               ↓&#10;                                      数据文件与恢复日志</pre></figure>

**MySQL Server** 是运行在后台的服务进程，常见程序名为 `mysqld`，负责连接、查询、事务和数据持久化。**MySQL Client** 是向服务器发送请求的程序，`mysql` 命令就是一种客户端。只安装客户端不会自动拥有一个可用的数据库服务。

一次连接通常经过：建立通信通道、匹配账号、验证身份、创建会话，然后逐条执行 SQL 并返回结果。

| 对象 | 含义 |
| --- | --- |
| 实例（Instance） | 一个运行中的 MySQL 服务及其内存、配置和数据目录等运行环境 |
| 数据库（Database） | 实例内的逻辑命名空间；MySQL 中 `SCHEMA` 通常与它同义 |
| 表（Table） | 数据库内保存业务记录的对象 |

一个实例可以管理多个数据库，一个数据库可以有多张表。同一台机器可以运行多个实例，但需要分别配置端口、Socket 和数据目录。

数据最终保存在服务器所在机器的文件系统中，不在 Navicat 或 DBeaver 里。InnoDB 将表数据和索引保存在表空间中，并通过 redo、undo 等机制支持恢复和事务；是否每张表对应独立 `.ibd` 文件取决于配置。不要把直接复制运行中的数据目录当作一致性备份。

```sql
SELECT VERSION(), @@hostname, @@port, @@datadir;
SHOW VARIABLES LIKE 'innodb_file_per_table';
```

### 4. 安装 MySQL

#### 社区版、商业产品与版本选择

MySQL Community Edition 是社区发行版，按其开源许可证提供；MySQL Enterprise 等商业产品提供相应商业支持及附加能力。学习基础 SQL、事务和权限管理可以使用社区版。商业使用和再分发应依据实际许可证评估。

本文固定使用 **8.4 LTS**，便于保持练习环境一致，并不表示它永远是最新版本。不要直接安装未指定版本的软件包后就假定它是 8.4；安装前检查软件源和应用驱动兼容性。版本与平台支持以 [MySQL 安装手册](https://dev.mysql.com/doc/refman/8.4/en/installing.html) 为准。

#### macOS：使用 Homebrew

先安装好 Homebrew，然后在终端执行：

```bash
brew update
brew install mysql@8.4
brew services start mysql@8.4
export PATH="$(brew --prefix mysql@8.4)/bin:$PATH"
mysql --version
mysql -u root
```

`export` 只影响当前终端；需要长期使用时，将相同的 PATH 配置加入 `~/.zshrc`。不要为了找到命令而同时混装多个 MySQL 发行版。

首次安装的 root 初始化方式以 Homebrew 安装输出为准。如果提示无初始密码，可按上面的命令登录；已有数据目录时不能假定 root 没有密码。随后运行：

```bash
mysql_secure_installation
mysql -u root -p
```

按向导设置密码、处理匿名账号和测试库、限制 root 远程登录。`-p` 后不写密码，由提示交互输入。Homebrew 版本包是 keg-only，详细说明见 [mysql@8.4 公式页](https://formulae.brew.sh/formula/mysql@8.4)。

也可以使用 MySQL 官方 DMG/PKG 安装包，按芯片架构选择 ARM64 或 x86_64；它的安装目录与服务管理方式和 Homebrew 不同，本文后续 macOS 命令均针对 Homebrew 安装。

#### Ubuntu：使用系统软件源

```bash
sudo apt update
apt-cache policy mysql-server
sudo apt install mysql-server
sudo systemctl enable --now mysql
sudo systemctl status mysql
sudo mysql
```

系统源提供的版本取决于 Ubuntu 版本及仓库。需要严格统一到 8.4 时，可以按 [MySQL APT 仓库说明](https://dev.mysql.com/doc/refman/8.4/en/linux-installation-apt-repo.html) 配置支持当前 Ubuntu 的官方仓库，或使用下方 Docker 环境，不要直接混用不匹配的发行版仓库。

Ubuntu 包安装的 root 常使用基于本地 Socket 的系统身份认证，因此 `sudo mysql` 可以登录，而 `mysql -u root -p` 未必可用。不要为了使用图形客户端就关闭该机制；创建一个独立的密码账号更合适。

```bash
sudo mysql_secure_installation
```

向导的提示取决于版本和认证配置，不要假定它一定会把 root 改成密码登录。安装流程可参考 [Ubuntu 官方说明](https://ubuntu.com/server/docs/install-and-configure-a-mysql-server/)。

#### Docker：统一练习版本

已安装并启动 Docker 时，在 macOS 或 Ubuntu 都可以运行：

```bash
docker volume create devtrail-mysql-data
read -s 'MYSQL_ROOT_PASSWORD?设置练习库 root 密码: ' # macOS 默认 zsh
export MYSQL_ROOT_PASSWORD
docker run -d --name devtrail-mysql \
  -e MYSQL_ROOT_PASSWORD \
  -p 127.0.0.1:3307:3306 \
  -v devtrail-mysql-data:/var/lib/mysql \
  mysql:8.4
unset MYSQL_ROOT_PASSWORD
docker logs devtrail-mysql
docker exec -it devtrail-mysql mysql -u root -p
```

Ubuntu 的 Bash 请将 `read` 一行换成 `read -s -p '设置练习库 root 密码: ' MYSQL_ROOT_PASSWORD`。等待日志出现可接受连接的提示后再登录。环境变量仅用于首次初始化空数据目录，修改它不会重置已有卷中的密码。此方式用于本地练习，容器环境变量可被有 Docker 管理权限的人查看。

宿主机端口使用 `3307`，避免与本机 MySQL 的 `3306` 冲突；卷用于保留数据。`docker stop devtrail-mysql` 停止，`docker start devtrail-mysql` 启动。重新创建容器前应先确认卷与备份。

### 5. 服务管理、配置文件与目录

| 操作 | macOS（Homebrew） | Ubuntu（systemd） |
| --- | --- | --- |
| 启动 | `brew services start mysql@8.4` | `sudo systemctl start mysql` |
| 停止 | `brew services stop mysql@8.4` | `sudo systemctl stop mysql` |
| 重启 | `brew services restart mysql@8.4` | `sudo systemctl restart mysql` |
| 查看状态 | `brew services list` | `sudo systemctl status mysql` |

服务运行不代表账号一定能登录；登录成功也不代表拥有业务表权限，这是不同层面的检查。

`my.cnf` 是 MySQL 常见配置文件名。`[mysqld]` 配置服务端，`[client]` 配置支持该组的客户端。例如，本地练习可以配置：

```ini
[mysqld]
port=3306
bind-address=127.0.0.1
character-set-server=utf8mb4
```

| 安装方式 | 常见配置位置 | 常见数据位置 |
| --- | --- | --- |
| Homebrew | `$(brew --prefix)/etc/my.cnf` | `$(brew --prefix)/var/mysql` |
| Ubuntu 系统包 | `/etc/mysql/my.cnf`，包含 `/etc/mysql/mysql.conf.d/mysqld.cnf` 等文件 | `/var/lib/mysql` |
| 本文 Docker | 镜像内配置；自定义文件通常挂载至 `/etc/mysql/conf.d/` | 容器内 `/var/lib/mysql`，本文映射到命名卷 |

表中的 `$(brew --prefix)` 是终端表达式，不是配置文件中的变量。实际加载位置和包含关系以安装包为准，可用 `mysqld --verbose --help` 查看默认配置搜索路径。修改前备份配置，启动参数类配置通常需要重启服务。

```sql
SHOW VARIABLES WHERE Variable_name IN
  ('datadir', 'port', 'socket', 'log_error', 'slow_query_log_file', 'log_bin');
```

数据目录与日志目录不一定相同。错误日志记录启动和运行异常；慢查询日志用于分析慢 SQL；二进制日志用于复制及配合备份恢复，不能单独替代完整备份。日志路径可能是相对路径，错误日志也可能输出到标准错误；Docker 用 `docker logs`，Ubuntu 还可用 `sudo journalctl -u mysql -n 100 --no-pager` 排查。

### 6. 连接 MySQL

#### 命令行、本地连接与远程连接

```bash
# 本地 Socket，具体 Socket 路径由安装配置决定
mysql -u root -p

# 明确使用 TCP；用第三章创建的账号替换用户名
mysql --protocol=TCP -h 127.0.0.1 -P 3306 -u devtrail_app -p

# 远程 TCP：示意地址需要替换
mysql -h db.example.com -P 3306 -u devtrail_app -p
```

`-u` 是用户，`-p` 表示提示输入密码，`-h` 是服务器地址，`-P` 是端口，大小写不能混淆。在 Unix/macOS 上，`localhost` 通常使用 Socket，`127.0.0.1` 通常使用 TCP；Socket 连接不会因为写了 `-P` 就自动改成 TCP。

远程访问需要同时满足：服务器监听合适的网卡地址、网络与防火墙允许连接、账号允许该客户端来源、认证通过。优先使用私有网络或 SSH 隧道；需要直接跨网络连接时配置 TLS，并在客户端校验证书，例如 `--ssl-mode=VERIFY_IDENTITY --ssl-ca=/path/to/ca.pem`。

不要把 root 账号作为应用连接账号。命令行中也不要写 `-p明文密码`，以免进入历史记录或进程参数。

#### 图形客户端

在 DBeaver、Navicat 或 MySQL Workbench 中创建 MySQL 连接，填写主机、端口、用户名和密码，测试后保存。工具只是客户端，仍然需要运行中的 MySQL Server 和有效账号。

本机原生服务通常填写 `127.0.0.1:3306`；本文 Docker 在宿主机映射为 `127.0.0.1:3307`，但是否能登录仍由容器内账号的来源限制决定。必要时先通过 `docker exec` 进入管理，不要为图方便开放 root 远程访问。Ubuntu 的 Socket root 也不应直接套用到图形客户端的 TCP 连接。

常见错误：`Connection refused` 优先检查服务和端口；连接超时检查路由、防火墙和监听地址；`Access denied` 检查用户名、来源主机、密码和认证方式；登录后查询被拒绝则检查对象权限。

### 7. 创建第一个数据库

以下操作在管理员会话中执行：

```sql
CREATE DATABASE devtrail
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;
SHOW DATABASES;
USE devtrail;

CREATE TABLE users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  username VARCHAR(50) NOT NULL,
  email VARCHAR(254) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uk_users_username (username)
) ENGINE=InnoDB;

INSERT INTO users (username, email)
VALUES ('alice', 'alice@example.com'), ('bob', NULL);

SELECT id, username, email, created_at FROM users ORDER BY id;
SHOW TABLES;
DESCRIBE users;
SHOW CREATE TABLE users;
```

`USE` 选择当前会话的默认数据库，也可以直接写 `SELECT * FROM devtrail.users;`。`SHOW DATABASES` 的结果受当前账号权限影响。建库和建表不是只读操作，重复执行上述脚本会遇到对象已存在或唯一键冲突；练习前确认环境。

`utf8mb4` 支持完整 Unicode，包括常见 emoji；排序规则决定字符串如何比较，示例中的 `ai_ci` 表示不区分重音、不区分大小写，因此唯一用户名也会按该规则判断重复。
