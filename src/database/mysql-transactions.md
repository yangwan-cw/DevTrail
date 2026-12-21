---
title: MySQL 事务与锁
icon: database
---

# MySQL 事务与锁

## 事务与锁知识导览

| 知识分类 | 学习内容 | 要解决的问题 |
| --- | --- | --- |
| 事务基础 | ACID、事务生命周期 | 从开始到提交或回滚，哪些修改属于同一笔交易？ |
| 并发问题 | 脏读、不可重复读、幻读、更新丢失 | 两个请求交错执行时，读到的值和最终写入的值如何变化？ |
| 隔离级别 | RU、RC、RR、Serializable | 同一事务的两次查询能否看见其他事务的新提交？ |
| MVCC | Read View、版本链、Undo Log | 当前版本不可见时，如何找到可读的历史版本？ |
| 锁类型 | 共享锁、排他锁 | 两个事务同时访问一条记录时，谁需要等待？ |
| 锁粒度 | 行锁、表锁、意向锁 | 表级操作如何判断表内是否存在冲突的行锁？ |
| InnoDB 锁 | Record Lock、Gap Lock、Next-Key Lock | 锁住的是索引记录、插入间隙，还是两者？ |
| 特殊锁 | MDL、AUTO-INC Lock | 为什么改表或批量插入会等待？ |
| 死锁 | 产生原理、检测机制、排查方法 | 如何找出循环等待的事务并安全重试？ |
| 并发控制 | 乐观锁、悲观锁 | 何时检查版本，何时提前锁定记录？ |

## 为什么需要事务？从一笔转账开始

Alice 向 Bob 转 100 元，需要扣减 Alice 余额、增加 Bob 余额、记录流水。如果扣款成功后程序异常，收款和流水没有完成，资金记录就不完整。事务把这些数据库操作组织为一个提交单位：成功则一起提交，失败则撤销未提交改动。

事务还要处理并发：两次扣款可能同时读取余额，不能因为每个请求内部用了事务，就假定它们之间不会相互覆盖。**事务边界、隔离级别、锁和业务约束需要共同设计。**

本章以 MySQL 8.0 / 8.4 的 InnoDB 为对象。普通 InnoDB 持久表是实验对象，不能把这里的回滚结论直接套到非事务表或任意 DDL。

## 事务的基本概念与 ACID

事务是数据库的一组工作，通常从显式开始或隐式启动，到提交或回滚结束。一个业务请求可以包含一个事务，但事务不是 HTTP 请求、Java 方法或一条 SQL 的同义词。

| 特性 | 含义 | 转账中的体现 |
| --- | --- | --- |
| 原子性 Atomicity | 一个事务的数据库改动作为整体处理 | 扣款成功、入账失败时应回滚整体 |
| 一致性 Consistency | 事务应使数据从满足约束的状态进入另一个满足约束的状态 | 金额守恒、余额不为负，需要业务逻辑和约束共同保证 |
| 隔离性 Isolation | 并发事务之间的可见性与干扰受规则约束 | 如何看到其他事务更新，能否同时修改同一行 |
| 持久性 Durability | 成功提交的数据在约定故障模型下可恢复 | 提交后的转账通过日志与存储机制恢复 |

一致性不意味着数据库能自动理解“应该给谁转钱”；错误收款人仍可能形成一笔完全提交的错误业务。ACID 的一致性也不是分布式副本之间“任何时候读取都立即相同”的同义词。

## 准备独立实验环境

三章共用 [完整初始化 SQL](/files/mysql-concurrency-init.sql)，只在独立测试环境执行一次，建立 `devtrail_concurrency_lab`，包含 accounts、transfer_log、lock_items、mvcc_items。

初始化后的关键数据为：

| 表 | 初始记录 |
| --- | --- |
| accounts | Alice：id 1，余额 1000；Bob：id 2，余额 1000 |
| lock_items | 主键 10、20、30，stock 分别为 10、20、30 |
| mvcc_items | id 1，amount 100 |
| transfer_log | 空表 |

需要两个真正独立的连接，分别称为会话 A、B；图形工具的两个编辑页未必使用不同连接。各会话先执行：

```sql
USE devtrail_concurrency_lab;
SELECT CONNECTION_ID(), @@session.autocommit, @@session.transaction_isolation;
```

确认 CONNECTION_ID 不同。每个并发实验必须按表格横向顺序逐步执行，不要将两列分别整段一次运行。实验完成后所有会话先 ROLLBACK，再由一个会话按需要重置指定表；不要让上个实验留下的锁影响下个实验。

## 基本语法：开始、提交与回滚

```sql
START TRANSACTION;
UPDATE accounts SET balance = balance - 100 WHERE id = 1 AND balance >= 100;
SELECT ROW_COUNT() AS changed_rows;
-- 本次练习初始余额足够，changed_rows 必须为 1；否则立即 ROLLBACK 并停止后续步骤。
UPDATE accounts SET balance = balance + 100 WHERE id = 2;
SELECT ROW_COUNT() AS changed_rows;
-- 同样必须为 1；否则回滚并停止。
INSERT INTO transfer_log (request_no, from_id, to_id, amount)
VALUES ('demo-transfer-001', 1, 2, 100.00);
COMMIT;

SELECT id, balance FROM accounts ORDER BY id;
```

基于初始数据，结果为 Alice 900、Bob 1100。这个代码块用于交互式顺序练习，注释不是数据库条件分支。**应用不能忽略 affected rows 或异常后直接继续 COMMIT**；需要在应用或存储程序中执行实际分支与回滚。

用相同请求号再次插入会违反唯一键，应用应回滚整笔操作并查询已存在请求的处理结果，而不是重复扣款。数据库事务负责本次改动整体性，唯一业务请求号与业务状态共同实现重试幂等。

回滚观察：

```sql
START TRANSACTION;
UPDATE accounts SET balance = balance - 50 WHERE id = 1;
SELECT balance FROM accounts WHERE id = 1;
ROLLBACK;
SELECT balance FROM accounts WHERE id = 1;
```

第二次读取恢复到本次事务开始前的余额。已提交事务不能靠事后执行 ROLLBACK 撤销；错误提交后的业务补偿与备份恢复是不同方案。

## 自动提交与手动提交：autocommit

```sql
SELECT @@session.autocommit;
SET SESSION autocommit = 0;
UPDATE accounts SET balance = balance + 1 WHERE id = 1;
ROLLBACK;
SET SESSION autocommit = 1;
```

| 方式 | 行为 |
| --- | --- |
| autocommit=1，未显式开始事务 | 普通单条事务型写语句成功后通常立即提交 |
| autocommit=1，START TRANSACTION 后 | 在该显式事务内不会每条写语句独立提交 |
| autocommit=0 | 普通事务型操作进入需要显式结束的事务，提交后后续操作又可开启新事务 |

将 autocommit 从 0 改为 1 会提交当前活动事务，不应当作“无副作用恢复配置”。练习先 ROLLBACK 再恢复。连接池应在归还连接时恢复状态，避免下一请求接手未完成事务或错误隔离级别。

START TRANSACTION 不提供嵌套事务：在已有事务中再次开始可能隐式提交原事务，不能用多次 BEGIN / START 当作保存点。提交、回滚规则见 [MySQL 事务语法](https://dev.mysql.com/doc/refman/8.4/en/commit.html)。

## 保存点：局部撤销

```sql
START TRANSACTION;
UPDATE accounts SET balance = balance + 10 WHERE id = 1;
SAVEPOINT after_first_change;
UPDATE accounts SET balance = balance + 20 WHERE id = 2;
ROLLBACK TO SAVEPOINT after_first_change;
SELECT id, balance FROM accounts ORDER BY id;
RELEASE SAVEPOINT after_first_change;
ROLLBACK;
```

在中间查询中，Alice 的 +10 仍在，Bob 的 +20 被撤销；最后完整 ROLLBACK 把 +10 也撤销。ROLLBACK TO 不结束整个事务，RELEASE 只删除保存点定义，不提交数据。

保存点不是独立事务。部分回滚也不能假定释放全部后来取得的行锁，InnoDB 有相关保留行为；最终提交或完整回滚才是清晰的事务结束边界。

## 并发事务的经典问题

| 问题 | 典型现象 | 要点 |
| --- | --- | --- |
| 脏读 | A 读到 B 未提交且后来回滚的数据 | 读取未提交值 |
| 不可重复读 | A 两次读取同一记录，看到 B 已提交的新值 | 相同记录的可见值改变 |
| 幻读 | A 对同一谓词读取，看到符合条件的记录集合变化 | 新增、删除或字段变化都可能改变集合 |
| 丢失更新 | A、B 都读旧值，分别计算后无条件写回，后者覆盖前者 | 写入串行排队也不等于防止旧值覆盖 |

例如两方都读 balance=1000，各自算出 900，再依次 `SET balance=900`，最终只有一次扣减效果。行锁让两次 UPDATE 不会同时物理写坏记录，但无法猜出应用想扣两次。

可改成 `SET balance = balance - 100 WHERE balance >= 100` 的原子条件更新，或先 FOR UPDATE 锁定再读改写；版本号乐观更新也是方案。不能简单宣称 InnoDB RR 自动消灭所有丢失更新和业务竞态。

## 四种事务隔离级别

| 隔离级别 | 普通读取的主要特点 | InnoDB 中需注意 |
| --- | --- | --- |
| READ UNCOMMITTED（RU） | 允许读到其他事务未提交值 | 不适合依赖稳定准确数据的常规业务 |
| READ COMMITTED（RC） | 每次一致性读使用新的已提交快照 | 同事务两次 SELECT 可不同；普通间隙锁使用更少 |
| REPEATABLE READ（RR） | 同事务一致性读通常复用首次一致性读建立的快照 | 默认级别；锁定范围读通常借助 next-key 等控制插入 |
| SERIALIZABLE | 更强的串行化约束 | 显式事务或关闭自动提交时，普通 SELECT 通常转为共享锁定读；阻塞与死锁成本可能增加 |

RR 的一致性读可保持相同快照下的范围结果；当前读则读取另一套“最新可锁定状态”，不能把所有混合操作都理解为同一个快照。隔离级别的标准异常分类不能替代具体 SQL 与锁行为分析。

```sql
SELECT @@session.transaction_isolation;
SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED;
-- 此后新开始的事务使用该会话默认级别
START TRANSACTION;
SELECT balance FROM accounts WHERE id = 1;
ROLLBACK;
SET SESSION TRANSACTION ISOLATION LEVEL REPEATABLE READ;
```

修改隔离级别前先结束已有事务。`SET TRANSACTION ISOLATION LEVEL ...` 不带 SESSION 时可为下一事务设置特征；SESSION 形式是该连接后续事务的默认值。不要直接为实验修改全局默认配置。官方解释见 [InnoDB 隔离级别](https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html)。

## 双会话实验：RU、RC 与 RR

每个小实验前，所有会话执行 ROLLBACK，再由一个会话在 autocommit=1 下执行 `UPDATE mvcc_items SET amount=100 WHERE id=1;`。以下每一步执行后再进入下一行。

### RU：观察未提交值

| 顺序 | 会话 A | 会话 B |
| --- | --- | --- |
| 开始 | `SET SESSION TRANSACTION ISOLATION LEVEL READ UNCOMMITTED;`；`START TRANSACTION;` | `START TRANSACTION;` |
| 修改 | 等待 | `UPDATE mvcc_items SET amount=200 WHERE id=1;`，不提交 |
| 读取 | `SELECT amount FROM mvcc_items WHERE id=1;`，可见 200 | 保持未提交 |
| 撤销 | 等待 | `ROLLBACK;` |
| 再读 | 同样 SELECT 可见 100；`ROLLBACK;` | 完成 |

### RC：每次语句读取新的提交快照

| 顺序 | 会话 A | 会话 B |
| --- | --- | --- |
| 开始 | 设置 READ COMMITTED；`START TRANSACTION;` | 尚未开始 |
| 首读 | SELECT id=1 的 amount，得到 100 | 等待 |
| 提交修改 | 等待 | `START TRANSACTION;`；UPDATE 为 200；`COMMIT;` |
| 再读 | 同一事务再次 SELECT，得到 200；`ROLLBACK;` | 完成 |

表中“设置 READ COMMITTED”是 `SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED;`；UPDATE 为 200 是 `UPDATE mvcc_items SET amount=200 WHERE id=1;`，其余语句同 RU 实验。不要跨会话复制事务状态。

### RR：复用第一次一致性读的快照

按 RC 实验的顺序，仅将 A 的隔离级别改成 REPEATABLE READ。A 首读 100，B 提交 200 后，A 普通 SELECT 仍读 100；A 完整 ROLLBACK 后新开事务读取，才读到 200。

**普通 START TRANSACTION 通常不是快照创建时刻，第一次一致性读才是。** 如果 A 先 START、B 提交、A 才第一次普通 SELECT，A 会在该时刻建立快照，读到 200。

## 幻读、范围与 Serializable 实验

### RC 的范围结果变化

所有事务结束后重置 lock_items 只含 10、20、30。A 设置 RC 开事务，执行 `SELECT id FROM lock_items WHERE id BETWEEN 10 AND 20 ORDER BY id;`，得到 10、20；B 插入 `(15,15)` 并提交；A 再读得到 10、15、20。

A 改为 RR 并在首次读后建立快照时，相同两次普通一致性读仍看到原集合。但如果 A 切换成 FOR UPDATE，或者执行 UPDATE，它看到和操作的版本规则不同，不能由快照结果推断当前没有新记录。

实验结束所有事务 ROLLBACK；B 已提交的 15 不会被 A 的 ROLLBACK 撤销，需在无活动实验事务时单独删除 15。

### Serializable 下普通读也可能阻塞写

按先后顺序执行，初始化 amount=100：

| 顺序 | 会话 A | 会话 B |
| --- | --- | --- |
| 开始并读 | 设置 SERIALIZABLE；START；普通 SELECT id=1 | 设置会话 `innodb_lock_wait_timeout=3`，START |
| 请求修改 | 保持事务 | UPDATE id=1，等待 A 释放共享读取保护，超时可报 1205 |
| 结束 | `ROLLBACK;` | 等待返回后 `ROLLBACK;` |

实验后新连接恢复默认状态，或先 ROLLBACK 再恢复 RR。不要把这个现象推广为 autocommit=1 的每条独立只读 SELECT 都会长期持锁。

## MVCC 与锁：为什么读不一定阻塞写？

RC / RR 下普通 SELECT 通常是非锁定一致性读：根据 Read View 沿历史版本判断可见数据，因此可以与其他事务修改并行。它仍会涉及元数据锁、内部同步和资源竞争，不是“完全没有任何锁”。

`SELECT ... FOR SHARE`、`SELECT ... FOR UPDATE` 以及 UPDATE、DELETE 涉及锁定访问。锁定读通常读取并保护最新可用状态，遇到其他事务未提交的冲突更改可能等待，不会允许读取对方未提交版本。

```sql
START TRANSACTION;
SELECT id, balance FROM accounts WHERE id=1 FOR UPDATE;
-- 在同一事务中完成必要判断与更新
ROLLBACK;
```

锁定必须有持续的事务边界。若查询以独立自动提交语句结束，再发 UPDATE 时原锁通常已不再保护后续逻辑。

## Undo、Redo 与提交回滚

| 机制 | 主要用途 | 不应误解为 |
| --- | --- | --- |
| Undo Log | 支持撤销事务修改，并为一致性读重建历史版本 | 每个 SELECT 都把整张表复制一遍 |
| Redo Log | 记录恢复所需信息，支持崩溃后重做 | 只在提交后才第一次产生 |
| Binlog | MySQL Server 层变更日志，用于复制及配合备份恢复 | InnoDB Undo 的替代品 |

数据页可在提交前变脏，日志与恢复协议保证事务状态可恢复；提交也不要求所有相关数据页当场完整刷盘。Undo 同样有持久化与恢复需求，不能把它理解为没有日志保护的内存“撤销栈”。

通常用 `innodb_flush_log_at_trx_commit=1` 配合适当存储保证提交日志持久化；binlog 的持久化还涉及 `sync_binlog`。故障保证受日志配置、操作系统和存储影响，不能在关闭同步落盘后仍承诺任何故障下零丢失。Redo 与 binlog 的协调还有内部提交协议，本章先区分职责。

## 常见问题：长事务、死锁、隐式提交与事务失效

- 长事务可能长期持锁或保留旧读视图，增加锁等待与 Undo 清理压力。不要在事务中等待用户输入、慢 HTTP 请求或大文件上传。
- 检测到 InnoDB 死锁时，通常选一个事务整体回滚；默认锁等待超时常只回滚当前语句，事务其余部分可能仍活动。异常后应由应用明确结束事务，按业务决定是否重试整笔。
- 多数常见持久对象 DDL 会隐式提交，TRUNCATE 也不能当作可回滚 DELETE。不要在转账事务中顺手建表或改表。
- 数据库断连、超时或 COMMIT 响应丢失时，应用可能无法仅凭异常判断“服务器肯定未提交”。应通过幂等键与业务状态确认，不能直接无条件重放。
- 本地数据库事务不会回滚已经发送的消息、邮件或远程支付。可靠通知可评估事务消息表 / Outbox 与幂等消费。

错误处理细节见 [InnoDB 错误处理](https://dev.mysql.com/doc/refman/8.4/en/innodb-error-handling.html)。

## Spring Boot 事务管理：@Transactional 扩展

下面是依赖 Spring JDBC 的服务示例，表使用本章 accounts、transfer_log。示例需要项目已经配置数据源与事务管理，不是独立 Java 程序；调用必须经 Spring Bean 代理进入。

```java
@Service
public class TransferService {
    private final JdbcTemplate jdbc;

    public TransferService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional(rollbackFor = Exception.class)
    public void transfer(String requestNo, int fromId, int toId, BigDecimal amount) {
        if (requestNo == null || requestNo.isBlank() || requestNo.length() > 64
                || fromId == toId || amount == null || amount.signum() <= 0) {
            throw new IllegalArgumentException("非法转账参数");
        }
        // 不自动舍入；超过两位有效小数或金额上限时拒绝。
        BigDecimal money = amount.setScale(2, RoundingMode.UNNECESSARY);
        if (money.compareTo(new BigDecimal("9999999999.99")) > 0) {
            throw new IllegalArgumentException("金额超出字段范围");
        }
        int first = Math.min(fromId, toId);
        int second = Math.max(fromId, toId);
        // 统一加锁顺序，降低双方互转时的死锁概率。
        jdbc.queryForObject("SELECT balance FROM accounts WHERE id=? FOR UPDATE",
                BigDecimal.class, first);
        jdbc.queryForObject("SELECT balance FROM accounts WHERE id=? FOR UPDATE",
                BigDecimal.class, second);
        jdbc.update("INSERT INTO transfer_log(request_no,from_id,to_id,amount) VALUES(?,?,?,?)",
                requestNo, fromId, toId, money);
        int changed = jdbc.update(
                "UPDATE accounts SET balance=balance-? WHERE id=? AND balance>=?",
                money, fromId, money);
        if (changed != 1) {
            throw new IllegalStateException("余额不足或账户不存在");
        }
        if (jdbc.update("UPDATE accounts SET balance=balance+? WHERE id=?", money, toId) != 1) {
            throw new IllegalStateException("收款账户不存在");
        }
    }
}
```

使用 `java.math.BigDecimal`、`RoundingMode`、Spring 的 `JdbcTemplate`、`Service`、`Transactional` 等相应 import。合法账户不存在时 queryForObject 抛出异常并回滚；请求号重复则唯一约束报错，先前本次改动也回滚。将“重复请求已经成功”转换成幂等响应，应在合适的事务外边界核对原流水，而不是在事务中吞掉所有异常。

| 常见陷阱 | 说明 |
| --- | --- |
| 同类内部直接调用带注解方法 | 默认代理方式下不会因该调用自动启动新事务 |
| 对象不是 Spring 管理的 Bean | 注解不会自行生效 |
| 捕获异常后正常返回 | 事务拦截器可能看不到回滚信号，或已有 rollback-only 状态导致提交失败 |
| 默认回滚规则误判 | 未定制时通常回滚 RuntimeException / Error，受检异常默认规则不同；示例显式 rollbackFor |
| 新线程或异步任务 | 普通线程绑定事务上下文不会自动传播过去 |
| readOnly=true | 通常是优化提示，不应视为可靠的禁止写入权限机制 |
| REQUIRED / REQUIRES_NEW 混淆 | 前者通常参与已有事务，后者使用独立事务并带来额外连接与隔离问题 |

隔离级别设置通常只在新建事务时生效，参与已有事务不能想当然覆盖它。方法可见性与代理类型也有关，入门示例使用外部代理调用的 public 方法。新 Spring 版本允许配置更广的全局回滚策略，实际以项目配置为准。参见 [Spring 官方事务注解说明](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/annotations.html)。

## 特殊锁：MDL 与 AUTO-INC Lock

一个事务查询账户表后迟迟没有结束，即使只是普通 SELECT，也可能持有表的元数据锁（MDL），使另一个会话的 ALTER TABLE 等待。此时应检查 `performance_schema.metadata_locks` 中的持有者与等待者，单看行锁可能找不到原因。

AUTO-INC Lock 用于协调自增值分配。其行为取决于 `innodb_autoinc_lock_mode` 和插入方式。以 MySQL 8.4 为例，默认模式 2 允许并发语句交错分配编号，不使用表级 AUTO-INC 锁。模式 1 下，事先无法确定行数的 INSERT ... SELECT 等批量插入会持有这种表级锁直到语句结束。事务回滚也可能留下编号空洞，因此不能根据自增值是否连续判断业务记录是否丢失。详见 [InnoDB 锁机制](https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html)。

## 乐观锁与悲观锁

假设独立示例表 `wallet` 以 id 为主键，balance 表示余额，version 是非空整数版本号。两个请求都读到版本 7，各自准备扣减 100 元。

**乐观锁**在写入时校验之前读到的版本。所有修改余额的路径都要遵守同一版本更新规则。

```sql
UPDATE wallet
SET balance = balance - 100, version = version + 1
WHERE id = 1 AND version = 7 AND balance >= 100;
```

第一个请求提交后，版本变为 8。第二个请求继续使用版本 7 会影响 0 行。应用要重新读取并区分版本冲突、余额不足和账户不存在，再决定是否重试。

**悲观锁**在事务内先锁定账户，再根据当前余额处理后续步骤。

```sql
START TRANSACTION;
SELECT balance FROM wallet WHERE id = 1 FOR UPDATE;
UPDATE wallet
SET balance = balance - 100, version = version + 1
WHERE id = 1 AND balance >= 100;
-- 应用检查影响行数，成功才提交，否则回滚
```

同一连接执行完检查后，成功执行 `COMMIT`，失败执行 `ROLLBACK`。如果转账需要锁两个账户，所有请求按相同的账户 ID 顺序加锁，可以减少相互等待形成死锁的机会。

## 综合案例与经典面试题

| 问题 | 判断要点 |
| --- | --- |
| 加了事务，余额一定不会扣错吗？ | 不一定，还要防旧值覆盖、检查条件更新与幂等 |
| RR 是事务开始立刻建快照吗？ | 普通事务通常到首次一致性读，WITH CONSISTENT SNAPSHOT 有显式行为 |
| RR 下当前读与快照读一定相同吗？ | 不一定，它们读取规则不同 |
| 提交成功意味着所有数据页都已落盘吗？ | 不意味着，Redo 等日志支持之后恢复 |
| 死锁与超时回滚范围相同吗？ | 不一定，必须区分并主动结束失败事务 |
| 同一个请求重试可只靠事务吗？ | 不够，需要幂等身份和结果确认 |
| “账户不出现负数”能否只靠先查余额？ | 并发下不够，应配合条件写入、锁或版本校验 |

完成实验后，在 A、B 分别执行 `ROLLBACK; SET SESSION autocommit=1; SET SESSION TRANSACTION ISOLATION LEVEL REPEATABLE READ;`。账户或其他表的已提交实验改动需要单独重置；不要以为别的连接回滚会撤销已经提交的事务。

上一章：[索引原理](./mysql-indexes.md)。下一章：[日志与持久化](./mysql-logs.md)。
