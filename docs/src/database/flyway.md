---
title: Flyway
icon: git-branch
---

# Flyway

Flyway 是一个数据库版本管理工具，主要用于管理数据库 Schema 的变更。简单说，它解决的是一个非常现实的问题：

> 项目上线以后，数据库表结构、索引、初始化数据不断变化，这些变化应该如何被记录、执行、回滚和同步？

如果没有版本管理，数据库变更很容易变成：

- 开发环境手动改了一次表
- 测试环境忘记执行某个 SQL
- 生产环境不知道当前执行到哪个版本
- 多个人同时改表，脚本顺序混乱
- 回看历史时不知道某个字段是什么时候加的

Flyway 的思路是：**把数据库变更脚本放进项目仓库，并按照版本号顺序自动执行。**

## Flyway 适合放在哪

在系统中，Flyway 通常属于“数据库版本管理”或“数据库迁移”能力。它和 MySQL、PostgreSQL 这类数据库不是同一层东西：

```text
业务代码
  ↓
Flyway 迁移脚本
  ↓
MySQL / PostgreSQL / Oracle / SQL Server 等数据库
```

所以在文档结构中，更适合把它放在：

```text
数据库
└── 数据库版本管理
    └── Flyway
```

## 核心概念

Flyway 最重要的概念有三个：

| 概念 | 说明 |
| --- | --- |
| Migration | 一次数据库变更脚本 |
| Version | 迁移脚本版本号 |
| Schema History Table | Flyway 用来记录执行历史的表，默认是 `flyway_schema_history` |

Flyway 启动后，会读取迁移脚本目录，检查数据库中的 `flyway_schema_history` 表，然后判断哪些脚本还没有执行。未执行过的脚本会按版本顺序执行，并把执行结果记录下来。

## 脚本命名规则

Flyway 默认使用下面这种命名方式：

```text
V版本号__描述.sql
```

注意中间是两个下划线 `__`。

例如：

```text
V1__create_user_table.sql
V2__add_user_email_column.sql
V3__create_order_table.sql
V4__add_order_index.sql
```

常见命名习惯：

```text
V1__init_schema.sql
V2__create_user_table.sql
V3__create_product_table.sql
V4__alter_order_add_status.sql
```

版本号可以简单递增，也可以使用日期：

```text
V2026091801__create_user_table.sql
V2026091802__add_user_index.sql
```

团队协作时，日期型版本号更不容易冲突。

## 最小目录结构

在 Spring Boot 项目中，Flyway 脚本通常放在：

```text
src/main/resources/db/migration/
├── V1__init_schema.sql
├── V2__create_user_table.sql
└── V3__add_index.sql
```

默认情况下，Spring Boot 集成 Flyway 后，会自动扫描：

```text
classpath:db/migration
```

## 最小 SQL 示例

`V1__init_schema.sql`：

```sql
CREATE TABLE users (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(64) NOT NULL,
    email VARCHAR(128),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

`V2__add_user_status.sql`：

```sql
ALTER TABLE users
ADD COLUMN status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE';
```

`V3__add_user_email_index.sql`：

```sql
CREATE INDEX idx_users_email ON users(email);
```

## Spring Boot 中使用 Flyway

如果是 Maven 项目，可以加入依赖：

```xml
<dependency>
    <groupId>org.flywaydb</groupId>
    <artifactId>flyway-core</artifactId>
</dependency>
```

如果使用 MySQL，还需要对应数据库支持包，具体依赖会随 Spring Boot 和 Flyway 版本变化，以项目实际版本为准。

常见配置：

```yaml
spring:
  datasource:
    url: jdbc:mysql://localhost:3306/demo
    username: root
    password: root

  flyway:
    enabled: true
    locations: classpath:db/migration
    baseline-on-migrate: true
```

启动应用后，Flyway 会自动执行还没有运行过的迁移脚本。

## 执行过程

可以把 Flyway 的执行过程理解成：

```text
应用启动
  ↓
Flyway 连接数据库
  ↓
检查 flyway_schema_history
  ↓
扫描 db/migration 目录
  ↓
找出未执行脚本
  ↓
按版本号顺序执行 SQL
  ↓
记录执行历史
  ↓
应用继续启动
```

如果某个脚本执行失败，Flyway 会报错并中断启动，避免应用在数据库结构不完整的情况下继续运行。

## flyway_schema_history

Flyway 会在数据库中维护一张历史表，默认名为：

```text
flyway_schema_history
```

这张表会记录：

- 已执行的版本号
- 脚本名称
- 脚本校验值
- 执行人
- 执行时间
- 执行结果

因此，不建议手动修改这张表，除非你非常清楚自己在修复什么问题。

## 注意事项

使用 Flyway 时，最重要的是遵守几条规则：

- 已经执行到生产环境的脚本不要随意修改。
- 每次数据库变更都新增一个新的 migration 文件。
- 多人协作时约定好版本号规则。
- DDL 变更要考虑锁表、数据量、回滚和灰度发布。
- 生产环境执行前要先在测试环境验证。
- 大表变更不要简单写一个 `ALTER TABLE` 就直接上线。

## Flyway 和手动 SQL 的区别

| 方式 | 特点 |
| --- | --- |
| 手动执行 SQL | 简单直接，但容易遗漏、无法统一追踪 |
| Flyway 管理 SQL | 可版本化、可审计、可自动执行，适合团队协作和持续交付 |

Flyway 并不是让 SQL 消失，而是让 SQL 变得有顺序、有记录、可重复。

## 常见使用场景

- 新项目初始化数据库表结构
- 微服务独立维护自己的数据库 Schema
- CI/CD 流程中自动执行数据库变更
- 多环境同步数据库结构
- 追踪某个表结构变更来自哪个版本

## 小结

Flyway 的核心价值是：**让数据库变更像代码一样被版本管理。**

它不替代数据库，也不替代 SQL，而是把 SQL 脚本组织起来，让每一次数据库变更都有版本、有顺序、有记录。
