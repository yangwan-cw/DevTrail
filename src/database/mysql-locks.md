---
title: MySQL 锁机制：并发控制与数据一致性
icon: database
---

# MySQL 锁机制：并发控制与数据一致性

## 为什么需要锁？

两笔请求同时扣库存，如果都先读 stock=10，再各自把库存改成 9，最终只体现一次扣减。锁用于协调冲突访问，让事务在需要时等待、独占修改或保护读取条件；但旧值覆盖仍需配合正确 SQL，不能认为“有锁就自动明白业务意图”。

本章以 MySQL 8.0 / 8.4 的 InnoDB 为准，沿用[事务章节](./mysql-transactions.md)的 `devtrail_concurrency_lab` 与[初始化 SQL](/files/mysql-concurrency-init.sql)。主要讨论普通 B-tree 索引，空间索引等另有规则。

## 锁如何分类？

| 维度 | 常见类别 | 保护什么 |
| --- | --- | --- |
| 范围或粒度 | 全局、表级、索引记录与间隙 | 从实例操作边界到具体记录或区间 |
| 模式 | S 共享、X 排他、IS / IX 意向 | 冲突兼容性及多粒度协调 |
| 用途 | 元数据锁、数据锁、备份锁 | 结构、记录变更或备份操作等不同对象 |

这些不是互斥的同一层分类。一次 UPDATE 可以同时涉及表级 MDL、表级意向锁，以及若干索引记录锁；“用了行锁”不等于没有任何表级保护。

锁一般随事务或语句边界释放，手动 LOCK TABLES、全局读锁等又有特定生命周期。不要用 COMMIT 去替代所有锁的显式释放方式。

## 全局锁：FLUSH TABLES WITH READ LOCK

以下只在独立测试实例按需观察，不属于普通业务加锁模板，需要相应管理权限：

```sql
FLUSH TABLES WITH READ LOCK;
-- 在持锁连接里完成需要全局一致边界的短操作
UNLOCK TABLES;
```

它取得全局读锁，可阻塞其他会话的数据写入及相关结构变更，某些已有操作或提交也可能被等待链影响；不是把整个数据库变成不可读。持锁会话断开时锁会释放，不能让连接长时间停在这里。

传统备份流程可能借此建立一致边界，但并非所有 InnoDB 备份都需要全程全局读锁。逻辑一致性备份、混合存储引擎、并发 DDL、复制位点等要求不同；`LOCK INSTANCE FOR BACKUP` 也有独立用途，不能直接视为全局读锁的同义替换。参考 [FLUSH 语法](https://dev.mysql.com/doc/refman/8.4/en/flush.html)。

## 表级锁与元数据锁 MDL

### 显式表读写锁

```sql
USE devtrail_concurrency_lab;
LOCK TABLES lock_items READ;
SELECT * FROM lock_items;
UNLOCK TABLES;
```

READ 允许对应读取并限制写入；WRITE 具有更强的表访问排他性。这类手工表锁不等同于 InnoDB 行锁，LOCK TABLES 还涉及隐式提交及 InnoDB 交互限制，不要夹进普通转账事务当作“更强的 FOR UPDATE”。具体规则见 [LOCK TABLES](https://dev.mysql.com/doc/refman/8.4/en/lock-tables.html)。

### MDL：防止读写期间结构被改掉

事务访问表时，MySQL 会对表结构取得相应元数据锁。即使普通 SELECT 不加 InnoDB 数据行锁，也可能持有事务级 MDL，使另一个连接的 ALTER TABLE 等待。

独立实验，确认初始化已完成：

| 顺序 | 会话 A | 会话 B |
| --- | --- | --- |
| 访问表 | `START TRANSACTION; SELECT * FROM lock_items WHERE id=10;` | 等待 |
| 申请 DDL | 保持事务 | `SET SESSION lock_wait_timeout=3;`；`ALTER TABLE lock_items COMMENT='MDL lab';` |
| 结束 | B 等待时可观察；随后 `ROLLBACK;` | 等待返回或超时后结束 |

如果 B 已经超时，需在 A 结束后重新执行 DDL；如果 A 在超时前释放，DDL 可继续完成。这条 ALTER 本身可能因版本和实现进行不同处理，但仍需取得必要 MDL。DDL 等待队列还可能拖住后续请求，不能因改表操作“很轻”就忽略长事务。

MDL 等待主要看 lock_wait_timeout，InnoDB 行锁等待主要看 innodb_lock_wait_timeout，二者不同。

## 意向锁 IS 与 IX：协调表级与行级保护

事务准备取得记录共享锁前通常申请表级 IS，取得记录排他锁前申请表级 IX。它们表达“本事务正在或将对表内某些记录加锁”，让需要整表 S / X 的请求不必逐条检查所有记录。

| 已持有 / 新请求 | IS | IX | S | X |
| --- | --- | --- | --- | --- |
| IS | 兼容 | 兼容 | 兼容 | 冲突 |
| IX | 兼容 | 兼容 | 冲突 | 冲突 |
| S | 兼容 | 冲突 | 兼容 | 冲突 |
| X | 冲突 | 冲突 | 冲突 | 冲突 |

这是 InnoDB 相应表级意向与 S/X 模式的兼容关系，不是 MDL 的兼容表。两个事务的 IX 可以兼容，因为它们可能修改不同记录；具体记录上的 X 冲突仍会导致等待。IS / IX 不是“先占好锁以后才升级”的业务预约机制。

## 行级共享锁与排他锁

```sql
START TRANSACTION;
SELECT * FROM lock_items WHERE id=10 FOR SHARE;
ROLLBACK;

START TRANSACTION;
SELECT * FROM lock_items WHERE id=10 FOR UPDATE;
ROLLBACK;
```

- S 允许其他兼容的共享读取保护，但与同一记录的 X 冲突。
- X 与其他事务对同一记录的 S、X 都冲突。
- 两个事务对不同记录的 X 通常可以并存，但访问范围、关联约束和其他索引可能引入额外冲突。

MySQL 8.0 使用 FOR SHARE；旧教程的 LOCK IN SHARE MODE 也应了解，但新例子优先使用清晰的新语法。锁定读要在有效的显式事务或关闭自动提交的环境中才能持续保护后续操作。参见 [锁定读](https://dev.mysql.com/doc/refman/8.4/en/innodb-locking-reads.html)。

## 记录锁 Record Lock：锁的是索引记录

InnoDB 通过索引定位记录并加锁，不是给 SQL 文本里显示的“业务行号”上锁。主键是聚簇索引，即使表没有用户定义索引，InnoDB 也会有聚簇组织，不存在“无索引就完全没法加锁”。

精确查找存在的完整唯一键，例如 `WHERE id=20 FOR UPDATE`，通常只需要记录锁，不需要保护前面的间隙。部分联合唯一键、非唯一条件、范围条件、找不到的唯一键，行为不能照此一概推断。

## 间隙锁 Gap Lock：保护记录之间的插入位置

本表主键有 10、20、30，可按顺序理解为：

<figure class="devtrail-structure-diagram" aria-label="结构示意"><pre v-pre>(-∞,10)  10  (10,20)  20  (20,30)  30  (30,+∞)&#10;  间隙  记录   间隙   记录   间隙   记录   间隙</pre></figure>

纯间隙锁保护区间内插入，通常不等于锁定区间端点记录。不同事务的纯间隙锁可以同时存在，其共享 / 排他标记不按普通记录 S/X 冲突表理解；它们主要用于阻止插入。

RR 下唯一键等值查询未命中，也可能保护该键应插入的位置。**没有查到记录，不等于没有加锁。**

## 临键锁 Next-Key Lock：记录与前间隙组合

Next-key 可以理解为“当前索引记录锁 + 它前面的间隙锁”。例如索引键为 10、20、30 时，典型区间有 `(-∞,10]`、`(10,20]`、`(20,30]`，最后还涉及最大记录以上与 supremum 伪记录的区间。

这是解释基础组合的模型，不代表每条范围 SQL 都恰好只锁它在 WHERE 中写出的数学区间。具体锁边界取决于实际访问索引、唯一性、端点是否存在、扫描方向和版本优化，应通过实验与 data_locks 核对。

RR 的范围锁定读与写入通常利用这类机制限制新的匹配记录插入。普通一致性 SELECT 则主要靠 MVCC 保持快照，不应说它也为每个范围自动加同样的间隙锁。完整定义见 [InnoDB 锁文档](https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html)。

## 插入意向锁：INSERT 为什么会等待？

插入前会涉及插入意向间隙锁，表达向某个间隙的某个位置插入。多个事务若在同一间隙插入不同键，通常不因为这个意向本身相互阻塞；如果有其他事务保护该间隙的锁，插入可能等待。

例如 A 在 RR 下锁定 10 到 20 之间的范围，B 插入 15 就可能等待。重复键检查、外键检查和已有记录冲突也可能使 INSERT 等待，不是所有插入等待都能简单归为“间隙锁”。

## 快照读与当前读

| 语句 | 常见行为 |
| --- | --- |
| RC / RR 普通 SELECT | 非锁定一致性读，按 Read View 判断历史版本 |
| SELECT ... FOR SHARE | 锁定读取，取得相应共享保护 |
| SELECT ... FOR UPDATE | 锁定读取，取得相应排他保护 |
| UPDATE / DELETE | 对待修改状态进行锁定访问，处理当前可用记录 |

“当前读”不表示越过其他事务直接看未提交值。若有冲突未提交更新，它可能等待持锁者结束；锁定访问的“最新”也不是不受隔离级别和 SQL 规则约束的一句万能定义。

## RC 与 RR 下的加锁差异

| 场景 | RC | RR |
| --- | --- | --- |
| 普通 SELECT | 每次新一致性读快照，通常不锁数据行 | 通常复用首次快照，不锁数据行 |
| 精确匹配已有完整唯一键的锁定读 | 通常记录锁 | 通常记录锁 |
| 普通范围锁定读 | 通常记录锁，常规范围间隙保护减少 | 常使用 next-key / gap 保护范围 |
| 外键与重复键检查 | 仍可能涉及间隙等锁 | 同样有相关保护 |

不能把 RC 概括为“绝对没有间隙锁”，也不能把 RR 概括为“任何语句都锁间隙”。UPDATE 的扫描、条件判断与非匹配记录锁释放也存在隔离级别差异。

## 双会话实验：逐项核对锁行为

每次实验前，A、B 都 ROLLBACK，恢复 autocommit=1，再由一个会话保证 lock_items 只有 `(10,10)、(20,20)、(30,30)`。可执行 `DELETE FROM lock_items WHERE id NOT IN (10,20,30); UPDATE lock_items SET stock=id;`，仅限本教程独立实验表。

B 设置 `SET SESSION innodb_lock_wait_timeout=3;`，避免一直等待。以下“等待”表示语句可能阻塞；在它返回前不要向同一连接继续发送下一条查询。超时后 B 仍应执行 ROLLBACK。

### 同一记录 X 冲突，不同记录通常可并发

| 顺序 | 会话 A | 会话 B |
| --- | --- | --- |
| 加锁 | `START TRANSACTION; SELECT * FROM lock_items WHERE id=20 FOR UPDATE;` | 等待 |
| 同行写 | 保持事务 | `START TRANSACTION; UPDATE lock_items SET stock=stock+1 WHERE id=20;`，等待 |
| 释放 | `ROLLBACK;` | 若超时前释放可继续成功，否则报 1205；随后 ROLLBACK |

重新实验，把 B 的 id 改为 30，通常可以立即完成。这说明已有唯一键 20 的记录锁没有自动保护整张表。

### 共享读之间兼容，但排他写等待

A、B 各自 START 后执行 `SELECT * FROM lock_items WHERE id=20 FOR SHARE;`，两者可成功。B 再 UPDATE 20，需要升级取得 X，但 A 的 S 仍存在，因此可能等待。A 回滚后 B 可继续，最后 B 回滚。

如果双方都持 S 再同时升级 X，可能形成死锁。因此明确要修改时，不宜先取 S 再无计划升级。

### RR 范围锁阻止插入，RC 作对照

| 顺序 | 会话 A | 会话 B |
| --- | --- | --- |
| 设置与加锁 | `SET SESSION TRANSACTION ISOLATION LEVEL REPEATABLE READ; START TRANSACTION; SELECT * FROM lock_items WHERE id>10 AND id<20 FOR UPDATE;` | 等待 |
| 插入 | A 查询结果为空，但保持事务 | `START TRANSACTION; INSERT INTO lock_items VALUES(15,15);`，通常等待 |
| 结束 | `ROLLBACK;` | 插入返回或超时后 `ROLLBACK;` |

两端 10、20 已存在，范围中尚无记录，仍保护了 15 的插入位置。确认插入未提交或已清理后，A 改为 READ COMMITTED 重做，在本表无外键、无重复键冲突的条件下，B 插入 15 可完成而不等待该范围间隙保护，最后回滚。

### 命中范围：同时观察记录保护与间隙保护

重置后 A 在 RR 事务中执行 `SELECT * FROM lock_items WHERE id>=10 AND id<=20 FOR UPDATE;`，返回 10、20。B 开事务尝试 UPDATE id=20 会等待；结束 B 后重新开事务插入 15，也会等待 A 释放范围保护。

前者观察已存在记录的冲突，后者观察中间插入位置的冲突。最终具体 next-key / record / gap 组合及额外边界，仍以 data_locks 和实际计划为准，不根据这一条 SQL 就推断所有相邻区间都完全未受影响。

### 同一间隙的不同插入位置可以并发

确认没有其他范围锁后，A START 并插入 `(11,11)`，暂不提交；B START 并插入 `(12,12)`，本案例可以完成。两条新记录虽然都落在原来的 `(10,20)` 间隙，插入位置不同，不会仅因为都申请插入意向就相互排斥。最后两边 ROLLBACK，避免留下实验记录。

### 不存在的唯一键也可能锁住插入位置

A 在 RR 中 `SELECT * FROM lock_items WHERE id=15 FOR UPDATE;` 返回零行；B 尝试 INSERT 15，仍可能等待。将“SELECT 返回零行”当成“可以随便创建且无人竞争”是常见错误，仍需唯一约束和正确异常处理。

## 索引如何影响锁范围？

SQL 的逻辑条件不是直接的锁列表。引擎访问哪个索引、扫描多少记录，都可能影响锁数量与区间：

- 已有主键或完整唯一键等值命中，通常锁定范围更精确。
- 非唯一索引条件可能对应多条记录及相邻间隙，还可能锁定关联聚簇记录。
- 无合适索引时可能扫描大量聚簇记录，RR 下涉及的锁范围可能很大；不等于引擎把所有行锁自动“升级成一个表锁”。
- 联合索引只给出部分键，不能套用完整唯一键单行命中的结论。

因此优化索引也可能改善并发范围，但不是简单地“所有 WHERE 字段都建索引”。先看 EXPLAIN，再在目标隔离级别下看实际锁。

## 锁等待与死锁

等待是一方等另一方；死锁是等待关系形成环，例如 A 持 10 等 20，B 持 20 等 10。

| 顺序 | 会话 A | 会话 B |
| --- | --- | --- |
| 各锁一行 | START；`UPDATE lock_items SET stock=stock+1 WHERE id=10;` | START；`UPDATE lock_items SET stock=stock+1 WHERE id=20;` |
| A 等 B | `UPDATE lock_items SET stock=stock+1 WHERE id=20;`，等待 | 保持事务 |
| B 请求 A 的行 | 仍等待 | `UPDATE lock_items SET stock=stock+1 WHERE id=10;` |
| 检测结果 | 某一事务被选为牺牲者整体回滚，另一方可继续 | 不保证固定选择 A 或 B |

此实验要让 B 最后一条发生在 A 的锁等待超时之前，可在专门实验会话临时将等待时间设为 15 秒。前提 `innodb_deadlock_detect=ON`；关闭检测时可能通过超时解除，表现不同。最后两侧都 ROLLBACK，不保留实验增量。

降低死锁概率的方法包括统一按主键顺序加锁、缩短事务、减少访问范围、合理索引。不能保证永无死锁，应用仍需对可重试的整笔事务进行有界重试，并保证幂等与退避。默认等待超时常只回滚当前语句，死锁牺牲者通常整体回滚，详见[事务章节](./mysql-transactions.md)。

## 锁的排查与监控

使用有相应查看权限的管理连接 C，先观察，不要直接终止不明连接：

```sql
SHOW FULL PROCESSLIST;
SHOW ENGINE INNODB STATUS;

SELECT trx_id, trx_state, trx_started, trx_mysql_thread_id, trx_query
FROM information_schema.innodb_trx
ORDER BY trx_started;

SELECT ENGINE_TRANSACTION_ID, THREAD_ID, OBJECT_SCHEMA, OBJECT_NAME,
       INDEX_NAME, LOCK_TYPE, LOCK_MODE, LOCK_STATUS, LOCK_DATA
FROM performance_schema.data_locks
WHERE OBJECT_SCHEMA='devtrail_concurrency_lab';
```

`SHOW ENGINE INNODB STATUS\G` 是 mysql 命令行的竖排显示形式；在一般 SQL 编辑器中使用分号版本。最新死锁信息与当前等待不是一回事，必要时结合时间与事务信息判断。

查看等待方与阻塞方的连接 ID：

```sql
SELECT rt.PROCESSLIST_ID AS waiting_connection,
       bt.PROCESSLIST_ID AS blocking_connection,
       r.OBJECT_NAME, r.INDEX_NAME,
       r.LOCK_MODE AS requested_mode, b.LOCK_MODE AS blocking_mode
FROM performance_schema.data_lock_waits AS w
JOIN performance_schema.data_locks AS r
  ON r.ENGINE=w.ENGINE AND r.ENGINE_LOCK_ID=w.REQUESTING_ENGINE_LOCK_ID
JOIN performance_schema.data_locks AS b
  ON b.ENGINE=w.ENGINE AND b.ENGINE_LOCK_ID=w.BLOCKING_ENGINE_LOCK_ID
LEFT JOIN performance_schema.threads AS rt ON rt.THREAD_ID=r.THREAD_ID
LEFT JOIN performance_schema.threads AS bt ON bt.THREAD_ID=b.THREAD_ID
WHERE r.OBJECT_SCHEMA='devtrail_concurrency_lab';
```

查看 MDL：

```sql
SELECT OBJECT_SCHEMA, OBJECT_NAME, LOCK_TYPE, LOCK_DURATION,
       LOCK_STATUS, OWNER_THREAD_ID
FROM performance_schema.metadata_locks
WHERE OBJECT_SCHEMA='devtrail_concurrency_lab';
```

Performance Schema THREAD_ID 不是 KILL 使用的连接 ID，应通过 threads.PROCESSLIST_ID 等映射。LOCK_DATA、锁模式组合与伪记录用于帮助解释，但会受访问路径和状态影响，不能将某一份输出硬编码成所有版本的答案。InnoDB 行锁等待与 MDL 应查不同表，信息瞬间变化也可能在你查询时已经结束。参见 [锁监控示例](https://dev.mysql.com/doc/refman/8.4/en/innodb-information-schema-examples.html)。

## NOWAIT 与 SKIP LOCKED：扩展

MySQL 8.0 支持在适用的锁定读中快速失败或跳过已锁行：

```sql
START TRANSACTION;
SELECT * FROM lock_items WHERE id=20 FOR UPDATE NOWAIT;
ROLLBACK;

START TRANSACTION;
SELECT * FROM lock_items ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED;
ROLLBACK;
```

NOWAIT 遇到行锁冲突可立即报错，SKIP LOCKED 可跳过冲突记录，适合某些队列领取场景。它们不是一致快照报告的通用加速器，可能漏过当前被锁的任务，还需配合状态更新、提交、失败恢复与公平性设计；也不能据此忽略 MDL 等其他等待。

## 常见问题与面试题

| 问题 | 答案要点 |
| --- | --- |
| 普通 SELECT 一定没有锁吗？ | 通常不取 InnoDB 数据行锁，但仍有 MDL 等；Serializable 等场景不同 |
| 查不到记录就不会有锁吗？ | 不一定，RR 下缺失唯一键或范围可能锁插入间隙 |
| Gap Lock 会阻止区间端点记录更新吗？ | 纯间隙锁不等于记录锁，next-key 则是二者组合 |
| 所有间隙锁之间都互斥吗？ | 不是，纯间隙锁可共存，重点在阻止插入 |
| 没合适索引是否升级成表锁？ | 不应这样概括，可能锁住大量扫描记录与范围 |
| 两个 IX 是否冲突？ | 通常兼容，具体行锁仍单独判断 |
| 锁超时后可以继续 COMMIT 吗？ | 不应盲目继续，失败语句与事务整体状态需明确处理 |
| InnoDB 锁住的行越多越安全吗？ | 只保证所选协议下的保护，范围过大会降低并发，仍可能逻辑错误 |

实验结束，A/B 都 ROLLBACK，恢复 RR 和自动提交；检查没有遗留待执行语句。不要为观察锁而在生产库持有全局读锁或长时间阻塞 DDL。

上一章：[MySQL 事务](./mysql-transactions.md)。下一章：[MySQL MVCC](./mysql-mvcc.md)。
