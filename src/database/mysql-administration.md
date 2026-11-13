---
title: 第三章：管理员必备操作与权限原理
icon: database
---

# 管理员必备操作与权限原理

本章示例以 MySQL 8.4 为基准；请先完成[第一章](./mysql.md)中的 `devtrail` 数据库和 `users` 表创建。账号管理操作使用具备相应权限的管理员执行，示例密码执行前必须替换。

## MySQL 权限如何工作？

MySQL 的访问控制可以分为两个阶段：**连接时确认“你是谁、能否登录”，执行语句时确认“你能操作什么”。**

账号由用户名和来源主机共同组成：

```sql
'devtrail_app'@'localhost'
'devtrail_app'@'10.0.1.20'
```

这两个是不同账号，可以有不同密码和权限。`Host` 指客户端来源，不是被连接的服务器地址。Socket 连接视为本地；TCP 来源匹配受 IP、名称解析及 `skip_name_resolve` 等配置影响。

连接时，服务器根据来源和用户名按匹配规则选择账号，通常更具体的来源匹配优先，再使用该账号配置的认证插件验证身份。**不会把所有同名账号的权限合并，也不会因密码错误就依次尝试所有账号。** `%` 表示很宽泛的来源匹配，不建议作为默认配置；主机名通配符在新版本中也有弃用注意事项。详见 [连接验证规则](https://dev.mysql.com/doc/refman/8.4/en/connection-access.html)。

```sql
SELECT USER(), CURRENT_USER(), CURRENT_ROLE();
```

`USER()` 显示客户端提供的身份及来源；在普通直接会话中，`CURRENT_USER()` 显示实际用于权限检查的匹配账号；`CURRENT_ROLE()` 显示当前激活的角色。排查“明明授权了却不能访问”时，应先确认匹配的是哪一个账号。

验证通过后，服务器按全局、数据库、表、列等范围检查权限。普通直接授权通常具有累加效果，角色激活后也会参与判断；MySQL 不是默认拥有通用的逐条 `DENY` 覆盖模型。

| 权限范围 | 对象写法 | 含义 |
| --- | --- | --- |
| 全局 | `*.*` | 整个实例，影响很广 |
| 数据库 | `devtrail.*` | 指定数据库内对象 |
| 表 | `devtrail.users` | 指定表 |
| 列 | `SELECT (id, username)` 配合表名 | 指定列 |

认证插件决定验证方式，权限决定操作范围，两者不同。MySQL 8.4 默认使用 `caching_sha2_password`；遇到旧驱动不兼容，应优先升级驱动，不要沿用旧教程直接切回已禁用或淘汰的认证插件。

## 查看所有用户

以下管理操作使用具备相应管理权限的账号执行，普通业务账号通常不能查看完整系统账号表。

```sql
SELECT User, Host, plugin, account_locked, password_expired
FROM mysql.user
ORDER BY User, Host;
```

不要查询或传播密码认证摘要，也不要直接修改 `mysql.user`。其中可能包含 `mysql.sys` 等系统账号，不应当作无用账号删除。

## 创建用户

先确认第一章已经创建 `devtrail` 数据库。下面示例创建本地业务账号和只读账号：

```sql
CREATE USER 'devtrail_app'@'localhost'
  IDENTIFIED BY 'Replace_With_App_Strong_Password';
CREATE USER 'devtrail_reader'@'localhost'
  IDENTIFIED BY 'Replace_With_Reader_Strong_Password';
```

新账号默认没有业务库读写权限。创建账号和授权分开执行；不要照搬 MySQL 旧版本的 `GRANT ... IDENTIFIED BY ...` 写法。

远程应用应创建限制来源的独立账号，例如：

```sql
CREATE USER 'devtrail_app'@'10.0.1.20'
  IDENTIFIED BY 'Replace_With_Remote_Strong_Password'
  REQUIRE SSL;
```

示例 IP 必须换成服务器实际看到的应用来源地址，经过 NAT 时可能不是应用自己的内网地址。`REQUIRE SSL` 要求加密连接，客户端仍应配置证书验证以确认服务器身份。

## 修改密码

```sql
ALTER USER 'devtrail_app'@'localhost'
  IDENTIFIED BY 'Replace_With_New_Strong_Password';
```

普通用户修改自己的密码可使用 `ALTER USER USER() IDENTIFIED BY '新密码';`，是否需要提供当前密码取决于密码策略。修改后同步更新应用的密钥配置，并通过新连接验证；已有连接通常不会因改密立即断开。

不要把实际密码提交到 Git 或写入共享文档。密码语句可能进入客户端历史或管理记录，应通过受控会话和密钥管理流程操作。

## 给用户授权

```sql
-- 常规业务读写：不授予建表、删表和授权能力
GRANT SELECT, INSERT, UPDATE, DELETE
ON devtrail.* TO 'devtrail_app'@'localhost';

-- 报表只读
GRANT SELECT
ON devtrail.* TO 'devtrail_reader'@'localhost';
```

如果远程应用使用的是 `'devtrail_app'@'10.0.1.20'`，必须另外向这个完整账号授权，本地账号的权限不会自动复制过去。

按表、按列授权也可以，但下面语句是替代授权方案，不会自动收窄前面已授予的数据库级权限：

```sql
GRANT SELECT ON devtrail.users TO 'devtrail_reader'@'localhost';
GRANT SELECT (id, username)
ON devtrail.users TO 'devtrail_reader'@'localhost';
```

如果账号已有 `devtrail.*` 的 `SELECT`，再授予列权限不会隐藏 email。应先移除宽范围授权，再建立所需的窄范围授权。

`ALL PRIVILEGES` 表示相应范围内可授予的全部权限，不代表自动包含再次授权的能力；`WITH GRANT OPTION` 另行允许转授。普通业务账号通常两者都不需要。

### 使用角色统一管理权限

账号多时，可以把一组权限交给角色，再把角色交给用户：

```sql
CREATE ROLE 'devtrail_readonly';
GRANT SELECT ON devtrail.* TO 'devtrail_readonly';
GRANT 'devtrail_readonly' TO 'devtrail_reader'@'localhost';
SET DEFAULT ROLE 'devtrail_readonly' TO 'devtrail_reader'@'localhost';
```

授予角色和激活角色是两件事。设置默认角色后，新连接默认激活；已有会话可执行 `SET ROLE DEFAULT;`。本例 reader 先前已有直接 `SELECT`，因此也有直接授权路径；实际管理应选清晰的授权方式，避免重复授权影响撤权判断。

##查看用户权限并验证

```sql
SHOW GRANTS FOR 'devtrail_app'@'localhost';
SHOW GRANTS FOR 'devtrail_reader'@'localhost';
SHOW GRANTS FOR 'devtrail_readonly';
SHOW GRANTS FOR 'devtrail_reader'@'localhost'
  USING 'devtrail_readonly';
```

在用户自己的会话中执行 `SHOW GRANTS;` 查看当前账号授权；角色的实际效果还要结合激活状态判断。

使用 reader 新开一个终端连接，验证“允许的操作成功，禁止的操作失败”：

```bash
mysql -u devtrail_reader -p devtrail
```

```sql
SELECT USER(), CURRENT_USER(), CURRENT_ROLE();
SELECT id, username FROM users;
-- 下列语句应因缺少 INSERT 权限而失败
INSERT INTO users (username) VALUES ('reader_should_not_write');
```

如果失败验证意外成功，停止继续操作，检查是否连接到了错误实例、匹配了其他账号，或存在额外直接授权和角色授权；同时处理测试产生的记录。

## 撤销用户权限

```sql
REVOKE DELETE ON devtrail.* FROM 'devtrail_app'@'localhost';
SHOW GRANTS FOR 'devtrail_app'@'localhost';
```

撤销应针对已经存在的授权及对应范围。在表级撤销权限不能抵消仍存在的数据库级或全局权限。如果用户还通过角色拥有同样的权限，撤销直接授权后仍可能访问，需要检查全部授权路径。

下面按顺序演示将前面的 reader 改成只能查询指定列：

```sql
-- 先移除角色路径
REVOKE 'devtrail_readonly' FROM 'devtrail_reader'@'localhost';
-- 再移除数据库、表以及列级直接授权路径
REVOKE SELECT ON devtrail.* FROM 'devtrail_reader'@'localhost';
REVOKE SELECT ON devtrail.users FROM 'devtrail_reader'@'localhost';
REVOKE SELECT (id, username)
ON devtrail.users FROM 'devtrail_reader'@'localhost';
-- 重新建立最小列级权限
GRANT SELECT (id, username)
ON devtrail.users TO 'devtrail_reader'@'localhost';
```

上面假定依次执行过前面的全部授权示例；若只执行了一部分，先 `SHOW GRANTS`，只撤销实际存在的授权。重新连接后，查询 `id, username` 应成功，查询 `email` 或 `SELECT *` 应失败。

通过 `CREATE USER`、`ALTER USER`、`GRANT`、`REVOKE` 等账号管理语句修改权限，**不需要额外执行 `FLUSH PRIVILEGES`**。不同权限范围对现有会话的生效时机不同，不能简单理解为所有权限立即刷新或全部必须重连。练习时重连验证最直观；生产紧急撤权还要检查并按需终止现有会话。参见 [权限变更生效规则](https://dev.mysql.com/doc/refman/8.4/en/privilege-changes.html)。

## 锁定与删除用户

临时停用可以先锁定，保留账号定义便于检查：

```sql
ALTER USER 'devtrail_app'@'localhost' ACCOUNT LOCK;
-- 需要恢复时
ALTER USER 'devtrail_app'@'localhost' ACCOUNT UNLOCK;
```

账号不再使用时删除：

```sql
DROP USER 'devtrail_app'@'localhost';
```

锁定阻止新登录，删除移除账号及其授权；它们不会删除业务表，也不会自动结束已经建立的连接。删除前确认应用已完成账号迁移，并检查视图、存储程序、事件等对象的 `DEFINER` 依赖；存在依赖时操作可能被阻止，或留下后续执行问题。

需要处理已有连接时，先核对会话归属，再由有权限的管理员执行：

```sql
SHOW PROCESSLIST;
-- 将 123 替换成已确认的连接 ID；该操作会中断连接
KILL CONNECTION 123;
```

## 授权原则说明

- **最小权限**：只授予必要操作，优先限定数据库、表或列，避免业务账号使用 `*.*`。
- **账号分离**：应用、报表、数据库迁移和管理员使用不同账号；迁移账号所需的 DDL 权限不应长期交给业务进程。
- **来源收敛**：按实际来源授权，网络规则与 MySQL Host 限制一起配置，不默认开放 `%`。
- **管理能力受控**：root 用于受控管理，不用于应用；谨慎授予 `GRANT OPTION`、全局管理和文件访问等能力。
- **可验证、可回收**：记录账号用途与负责人，定期检查授权和角色；变更后用实际账号的新连接验证正反两种操作。
