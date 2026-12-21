---
title: MySQL 日志与持久化
icon: database
---

# MySQL 日志与持久化

沿用[转账事务](./mysql-transactions.md)的例子。扣款后主动取消、提交后机器断电、第二天发现转错账户，这三种情况分别要考虑 Undo、Redo 和备份配合 Binlog。下面以开启二进制日志的 MySQL 8.4 InnoDB 为例。

| 日志 | 主要用途 | 转账场景 |
| --- | --- | --- |
| Undo Log | 事务回滚、MVCC | 撤销扣款或读取旧余额 |
| Redo Log | 崩溃恢复、保证持久性 | 重放尚未写入数据文件的页修改 |
| Binlog | 数据复制、时间点恢复 | 将备份推进到误操作之前 |
| Relay Log | 中继主库发送的复制日志 | 在副本暂存待应用事件 |
| Error Log | 数据库错误排查 | 检查异常重启及恢复进度 |
| Slow Query Log | 慢 SQL 分析 | 找出耗时的流水查询 |
| General Log | SQL 请求记录 | 核对客户端发来了哪些语句 |

## Undo Log

扣款后执行 `ROLLBACK`，InnoDB 利用撤销记录恢复原值。即使事务已提交，较早建立的读视图也可能需要沿版本链读取旧余额。长时间持有快照会延迟历史版本清理，详见 [事务与锁](./mysql-transactions.md)。

## Redo Log

修改余额时，InnoDB 在内存里修改数据页，同时记录对应的页修改。只要恢复所需的 Redo 已持久化，数据页就可以稍后写回。Redo 还会包含未提交事务的修改，恢复时仍要判断事务状态。

## Binlog

MySQL 服务层记录变更事件，行格式下可记录受影响行的变化。要恢复到误操作前，先在独立实例还原此前的全量备份，再从备份对应的日志位置连续回放，停在错误事务之前。先核对事务边界和余额，避免遗漏同一秒内的其他交易。

## Relay Log

副本的接收线程把源库事件写入本地 Relay Log，应用线程再执行这些事件。用 `SHOW REPLICA STATUS\G` 对比接收与执行进度。接收持续前进而执行停滞时，优先查看应用线程错误和锁等待。

## Error Log

按故障时间找到启动、异常退出和恢复记录，结合错误码追踪第一条异常。用 `SHOW VARIABLES LIKE 'log_error';` 确认输出位置，容器环境还要检查标准错误输出。

## Slow Query Log

慢查询日志按耗时、检查行数等条件筛选语句。对流水列表查询，先比较检查行数与返回行数，再结合[执行计划](./mysql-performance.md)判断索引是否有效。

## General Log

通用查询日志按接收顺序记录连接和语句，可用于确认客户端是否重复发送请求。收到语句并不能证明提交成功。日志可能包含敏感参数且写入量大，排查时应限制采集窗口和访问权限。

## WAL 机制

Write-Ahead Logging 要求数据页写回持久存储之前，先持久化覆盖该页修改的 Redo。这样即使写回过程中断电，也有日志可用于恢复。提交时无需同步写回转账涉及的全部数据页。

## 两阶段提交（2PC）

开启 Binlog 时，MySQL 需要协调 InnoDB 与服务层的提交决定。

1. **Prepare** 阶段，InnoDB 将事务置于可提交也可回滚的准备状态。
2. **Commit** 阶段，服务层写入 Binlog 并按配置同步，再通知引擎完成提交。

如果在最后一步前崩溃，恢复时可根据有效 Binlog 中的事务标识决定已准备的内部事务是否提交。

## Redo Log 刷盘机制

`innodb_flush_log_at_trx_commit` 控制提交路径。写入操作系统缓存后，断电仍可能丢失数据。各取值见 [InnoDB 参数手册](https://dev.mysql.com/doc/refman/8.4/en/innodb-parameters.html)。

| 值 | 提交时的行为 | 故障风险 |
| --- | --- | --- |
| 0 | 由后台周期写出并刷盘 | 进程崩溃也可能丢失近期提交 |
| 1 | 提交要求写出并刷盘 | 依赖存储正确执行同步请求 |
| 2 | 提交写出，后台周期刷盘 | 系统崩溃可能丢失未同步部分 |

后台周期受配置和调度影响，不能把默认的一秒当作严格的丢失上限。

## Binlog 刷盘机制

[`sync_binlog`](https://dev.mysql.com/doc/refman/8.4/en/replication-options-binary-log.html) 为 0 时由操作系统决定同步时机，为 1 时每个提交组同步一次，大于 1 时每累计指定数量的提交组同步一次。需要同时保障本地提交和复制日志持久性时，通常将两个参数都设为 1。

```sql
SELECT @@global.innodb_flush_log_at_trx_commit, @@global.sync_binlog;
```

## Group Commit 组提交

若三笔独立转账同时进入同一个提交组，一次 Binlog 同步可以覆盖三笔事务。每笔仍保留独立的事务边界。评估组提交收益时同时观察吞吐量和提交延迟，低并发下主动等待凑组可能增加响应时间。

## Checkpoint 检查点

日志序列号（LSN）标记日志进度。随着脏页写回，检查点向前推进，较早的 Redo 空间可以复用。在 `SHOW ENGINE INNODB STATUS\G` 的 LOG 区域比较当前 LSN 和上次检查点。差距持续扩大时，检查后台刷页速度和磁盘负载。

## Doublewrite Buffer

一个数据页可能跨多个磁盘扇区，断电时可能只写完一部分。启用双写保护时，InnoDB 先保存完整页副本，再写入目标位置。恢复时可先用完整副本修复破损页，再应用 Redo。

## Crash Recovery 崩溃恢复

假设扣款和入账已经提交并同步日志，但只有扣款页写回。重启后，InnoDB 从检查点开始检查 Redo，补上入账页缺少的修改，并回滚未提交且需撤销的事务。恢复过程可通过 Error Log 跟踪，详见 [InnoDB 恢复流程](https://dev.mysql.com/doc/refman/8.4/en/innodb-recovery.html)。

若客户端在收到提交响应之前断线，先按唯一流水号核对交易结果，避免直接重试造成重复扣款。
