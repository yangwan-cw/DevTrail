---
title: MySQL SQL 性能优化
icon: database
---

# SQL 性能优化

一个用户有十万笔订单，列表每次只展示最近 20 笔。查询慢在哪里？先看数据库为返回这 20 行做了多少工作，再决定是否需要改索引、改写 SQL 或调整资源。以下以 MySQL 8.4 为例，假设订单表 `orders` 的主键是 `id`，创建时间 `created_at` 非空。

## EXPLAIN 执行计划

```sql
EXPLAIN FORMAT=TRADITIONAL
SELECT id, created_at
FROM orders
WHERE user_id = 42
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

| 字段 | 读计划时要问的问题 |
| --- | --- |
| type | 是全表扫描、索引扫描，还是按键查找？ |
| key | 实际选用了哪个索引？ |
| rows | 每次访问预计检查多少行？ |
| filtered | 预计有多少百分比通过剩余条件？ |
| Extra | 是否需要额外排序或临时表？ |

在测试库比较增加 `(user_id, created_at, id)` 联合索引前后的计划。先按用户定位，再按时间和主键逆序读取，有机会取满 20 行就停止。

## EXPLAIN ANALYZE

```sql
EXPLAIN ANALYZE
SELECT id, created_at FROM orders
WHERE user_id = 42
ORDER BY created_at DESC, id DESC LIMIT 20;
```

这条命令会实际运行查询。先在可控数据量上测试，按执行树从下往上看。若某个节点平均每次输出 50 行、循环 200 次，总输出约为一万行。父节点时间包含子节点工作，直接相加会重复计算。参见 [EXPLAIN 手册](https://dev.mysql.com/doc/refman/8.4/en/explain.html)。

## SQL 执行成本

优化器根据统计信息估算读取页面和处理行的代价，`cost` 不能直接换算成毫秒。如果热门用户实际匹配十万行、预计却只有几百行，先检查数据分布和统计信息，再用普通用户和热门用户分别验证计划。

## 慢查询日志分析

从[慢查询日志](./mysql-logs.md)提取相同结构的 SQL，按累计耗时排序。每分钟执行一万次、每次 50 毫秒的查询，累计占用 500 秒，可能比偶发的 3 秒查询更值得优化。低于日志阈值的高频语句可通过 Performance Schema 补查。

重点对比 `Query_time`、`Lock_time`、`Rows_examined` 和 `Rows_sent`。如果只返回 20 行却检查十万行，回到执行计划定位扫描或排序节点。

## JOIN 优化

订单关联明细时，一笔订单可能对应多行。如果需求是展示 20 笔订单及其全部明细，应先选出订单再关联，并检查明细表是否有以 `order_id` 开头的索引。

```sql
SELECT o.id, i.product_id
FROM (
  SELECT id, created_at FROM orders
  WHERE user_id = 42
  ORDER BY created_at DESC, id DESC LIMIT 20
) AS o
LEFT JOIN order_items AS i ON i.order_id = o.id
ORDER BY o.created_at DESC, o.id DESC;
```

若明细条件决定哪些订单有资格入选，必须在分页前完成该筛选。

## ORDER BY 优化

相同创建时间用唯一的 `id` 决定先后顺序。前面的联合索引在固定用户后可逆向扫描。若计划出现 `Using filesort`，说明需要额外排序，是否使用磁盘还取决于数据量和可用内存。

## GROUP BY 优化

统计每位用户的订单量时，先用 WHERE 限制统计时间段，再用 HAVING 筛选聚合结果。时间列在索引首位有利于缩小扫描范围，用户列在首位有利于按用户聚合。对比一天和一年的实际扫描量，再选择索引顺序。

```sql
SELECT user_id, COUNT(*) AS total
FROM orders
WHERE created_at >= '2026-01-01' AND created_at < '2026-01-02'
GROUP BY user_id
HAVING COUNT(*) >= 10;
```

## COUNT 优化

`COUNT(*)` 统计可见行，`COUNT(column)` 跳过该列为空的行。InnoDB 精确计数需要考虑事务可见性。列表只需判断是否有下一页时，可取 21 行，展示前 20 行，用第 21 行判断是否还有数据。

## 深分页优化

`LIMIT 100000, 20` 需要先跳过十万行。连续翻页可保存上一页最后一行的时间和主键，下一次从这个位置继续。

```sql
SELECT id, created_at FROM orders
WHERE user_id = 42
  AND (created_at < '2026-01-02 12:00:00'
       OR (created_at = '2026-01-02 12:00:00' AND id < 8801))
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

游标要保留时间原始精度。该方式适合连续浏览，直接跳到任意页需要额外的位置数据。

## 批量插入优化

用一条多值 INSERT 减少网络往返。固定总数据量，分别测试每批 100、500 和 1000 行，记录吞吐、单批延迟和报文大小。宽行要特别检查 `max_allowed_packet`，并用唯一业务键处理重复导入。

## 大事务优化

清理历史订单时，按主键范围分批处理，记录已成功提交的上界，失败后从该位置继续。观察锁等待、Undo 积压和副本延迟，必要时减小批次。拆分会改变原子性，扣款与入账等必须一起成功的操作应保留在同一事务内。

## 数据库连接池优化

分开记录获取连接的等待时间和持有连接的时间。每秒 200 次请求、每次平均占用一个连接 50 毫秒，平均需要约 10 个活跃连接。容量还要考虑突发流量和实例总数。若数据库已经饱和，先缩短连接持有时间，避免在事务中等待外部接口。

## Buffer Pool 参数优化

```sql
SHOW VARIABLES LIKE 'innodb_buffer_pool_size';
SHOW GLOBAL STATUS LIKE 'Innodb_buffer_pool_read%';
```

在同一负载区间采样两次，用 `Innodb_buffer_pool_reads` 增量除以 `Innodb_buffer_pool_read_requests` 的非零增量，估算逻辑读中需要物理读取的比例。结合磁盘延迟和系统剩余内存判断是否扩容，给连接、排序及操作系统留出空间。

## Performance Schema

按归一化语句定位累计耗时最高的查询。下例将皮秒换算为秒，并保留执行次数和检查行数，便于区分高频与单次昂贵的查询。

```sql
SELECT SCHEMA_NAME, DIGEST_TEXT, COUNT_STAR,
       ROUND(SUM_TIMER_WAIT / 1e12, 2) AS total_seconds,
       SUM_ROWS_EXAMINED
FROM performance_schema.events_statements_summary_by_digest
WHERE SCHEMA_NAME = DATABASE()
ORDER BY SUM_TIMER_WAIT DESC LIMIT 10;
```

先选中业务数据库。汇总值受采集配置和重置时间影响，验证改动时比较等长时间窗口内的增量。

## Information Schema

检查已有联合索引的列顺序，避免重复创建相同索引。注意 `CARDINALITY` 是估算值。

```sql
SELECT INDEX_NAME, SEQ_IN_INDEX, COLUMN_NAME, CARDINALITY
FROM information_schema.STATISTICS
WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders'
ORDER BY INDEX_NAME, SEQ_IN_INDEX;
```

## Sys Schema

[sys 库](https://dev.mysql.com/doc/refman/8.4/en/sys-schema.html)提供便于阅读的诊断视图。用下面的查询找出平均检查行数较多的语句，再对照平均返回行数。

```sql
SELECT query, exec_count, avg_latency, rows_examined_avg, rows_sent_avg
FROM sys.statement_analysis
WHERE db = DATABASE()
ORDER BY rows_examined_avg DESC LIMIT 10;
```

回到订单列表，在相同数据和并发下复测。先核对返回的订单 ID 和顺序，再比较检查行数、P95 延迟与写入成本，确认新增索引的实际收益。
