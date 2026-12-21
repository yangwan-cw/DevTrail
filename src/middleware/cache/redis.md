---
title: Redis 基础入门
icon: database-zap
---

# Redis 基础入门

## Redis 为什么诞生？

学习一项技术，首先应该理解它解决了什么问题。

假设我们正在开发一个电商系统，订单数据存储在 MySQL 中。

用户查看订单时，应用需要执行：

```sql
SELECT status FROM orders WHERE id = 42;
```

当只有几个用户访问时，MySQL 完全能够应对。

但是，如果某个热门商品产生大量订单，用户频繁刷新订单状态，数据库就需要不断处理重复查询。

即使 MySQL 使用索引、InnoDB Buffer Pool 等优化手段，仍然需要完成 SQL 解析、查询执行、结果返回等工作。

这时，我们会发现一个问题：

**为什么每次都要从数据库获取同一份很少发生变化的数据？**

如果把经常访问的数据放到一个读取成本更低的系统中，就能减少 MySQL 承担的重复查询压力。

Redis 正是适合解决这类问题的技术之一。

```mermaid
flowchart LR
    U["用户反复刷新订单 42"] --> A["订单应用"]
    A -->|"每次都查同一个订单"| M["MySQL"]
    M -->|"返回 paid"| A
```

即使订单状态一直是 `paid`，每次刷新仍会产生一次数据库查询。

## Redis 是什么？

Redis（Remote Dictionary Server）诞生于 2009 年，由 Salvatore Sanfilippo 开发。

**Redis 是一个以内存为主要数据存储空间、支持多种数据结构的高性能键值数据库。**

这句话包含三个重要概念。

### 内存数据库

MySQL 的 InnoDB 以磁盘上的数据文件作为持久存储，同时利用内存中的 Buffer Pool 加速访问。

Redis 则主要将数据保存在内存中，直接对内存中的数据结构执行操作，读取速度非常的快。

因此，Redis 读取已有数据时，通常不需要访问磁盘。

需要注意：Redis 也支持把数据持久化到磁盘，但持久化不改变其主要以内存处理数据的特点。

### Key-Value 数据模型

Redis 使用 Key（键）定位数据，通过 Value（值）保存数据。

例如：

```text
Key                 Value
-------------------------
user:1001:name      Zhang
user:1001:age       25
order:42:status     paid
product:88:stock    100
```

我们可以通过一条命令读取订单状态：

```text

Redis 返回：
GET order:42:status
```

```text
"paid"
```

与关系型数据库不同，Redis 不需要为这次查询解析表关联关系。

客户端提供 Key，Redis 根据 Key 查找对应的数据。

### 不只是字符串数据库

Redis 的 Value 并不只能保存字符串。

它还支持多种数据结构：

| 数据类型 | 解决什么问题 | 典型场景 |
|---|---|---|
| String | 保存单个值 | 缓存、计数器 |
| Hash | 保存对象的多个字段 | 用户资料 |
| List | 保存有顺序的数据 | 简单任务列表 |
| Set | 保存不重复的元素 | 标签、去重 |
| Sorted Set | 保存可排序的元素 | 排行榜 |
| Stream | 保存可消费的消息记录 | 消息处理 |

Redis 的重要特点，不只是把数据放进内存，而是提供了能够直接操作这些数据结构的命令。

例如：

```text
INCR page:views
```

它可以原子地将计数器增加 1，而不需要客户端先读取、计算再写回。

## Redis 是如何工作的？

现在，我们已经知道 Redis 使用 Key 保存数据。

接下来需要理解：

**当客户端执行 GET 命令时，Redis 内部发生了什么？**

假设 Java 应用执行：

```text
GET order:42:status
```

典型处理过程如下：

```mermaid
sequenceDiagram
    participant J as Java 应用
    participant R as Redis Server
    participant M as 内存中的 Key 字典
    J->>R: 通过 TCP 发送 GET order:42:status
    Note over R: 解析 GET 命令和 Key
    R->>M: 按 order:42:status 查找
    M-->>R: paid
    R-->>J: 返回 paid
```

Redis 的数据库使用哈希表等内部结构组织 Key。

对普通的 Key 查找而言，哈希表平均可以实现 O(1) 的查找复杂度。

这意味着查找所需的平均操作次数，不会简单地随着 Key 数量线性增长。

不过，O(1) 不等于任何情况下都只需要固定的实际时间。网络传输、返回值大小、哈希表扩容等因素仍然会影响性能。

## Redis 为什么快？

Redis 的高性能并不是因为某一项技术，而是多个设计共同作用的结果。

### 基于内存访问

Redis 主要在内存中完成数据读取与修改。

相较于需要访问磁盘的操作，内存访问通常具有更低的延迟。 但是，不能因此简单认为 MySQL 的每次查询都会读取磁盘。 MySQL 也有内存缓存机制。如果数据页已经存在于 Buffer Pool 中，查询就可能避免磁盘读取。
Redis 的优势在于：它针对内存数据结构提供了比较直接的访问与操作路径。

### 高效的数据结构

Redis 使用了哈希表、跳表、整数集合、紧凑列表等内部数据结构。

不同数据结构对应不同的操作需求。

例如：

- 查询一个 Key：通常使用哈希表定位。
- 获取排行榜：可以使用 Sorted Set。
- 统计计数器：可以使用 String 和 INCR。
- 判断某个元素是否存在于集合中：可以使用 Set。

通过提供适合特定问题的数据结构，Redis 避免了应用自己重复实现大量基础操作。

### 核心命令顺序执行

Redis 经常被称为单线程模型，但这个说法需要准确理解。

**Redis 的普通命令执行主要采用单线程顺序处理的模型，并不代表整个 Redis 进程只有一个线程。**

这样的设计能够减少核心数据操作中复杂的线程竞争与锁管理。

例如，多个客户端同时执行：

```text
INCR counter
```

Redis 可以顺序执行这些命令，确保每次自增操作的原子性。

不过，顺序执行也有代价：如果一条命令执行很久，后续命令可能受到影响。

### I/O 多路复用

这里有一个值得思考的问题：

**既然核心命令主要由一个线程执行，Redis 为什么还能处理大量客户端连接？**

原因之一是 Redis 使用事件驱动的网络模型。

它不需要为每一个连接分配一个专门负责等待网络数据的线程。

通过 I/O 多路复用机制，一个事件循环就能够监控许多网络连接，并处理已经准备好读写的连接。

在 Linux 系统中，可以使用 epoll 等机制完成这类工作。

```mermaid
flowchart LR
    A["连接 A · 等待数据"]
    B["连接 B · GET 已到达"] -->|"可读事件"| L["事件循环"]
    C["连接 C · 等待数据"]
    L -.->|"继续监听"| A
    L -.->|"继续监听"| C
    L -->|"处理就绪连接"| R["解析并执行 B 的 GET"]
```

这个时刻只有 B 的命令已经到达。Redis 可以先处理 B，A 和 C 留待后续网络事件。

需要区分：

- I/O 多路复用解决的是如何高效管理大量网络连接。
- 内存数据结构解决的是如何高效读取、修改数据。
- 命令顺序执行降低了核心数据操作中的并发协调复杂度。

Redis 6.0 以后还支持可配置的 I/O 线程，用于分担部分网络读写工作，但并不意味着普通命令全部变成多线程并行执行。

## Redis 的基本操作

先通过五组命令理解 Redis 的常见能力。

### String：保存订单状态

```text
SET order:42:status paid
GET order:42:status
```

`SET` 写入数据，`GET` 读取数据。

### Hash：保存订单详情

```text
HSET order:42 status paid amount 99.00
HGET order:42 status
HGETALL order:42
```

Hash 适合把一个对象的多个字段放在同一个 Key 中。

### String：实现计数器

```text
SET page:views 0
INCR page:views
INCR page:views
GET page:views
```

结果为 2。

`INCR` 是原子操作，适合简单计数场景。

### Set：保存不重复的用户

```text
SADD article:1:likes user1 user2
SADD article:1:likes user1
SCARD article:1:likes
```

结果为 2，因为 Set 中的元素不能重复。

### Sorted Set：实现排行榜

```text
ZADD ranking 100 user1
ZADD ranking 200 user2
ZADD ranking 150 user3
ZREVRANGE ranking 0 -1 WITHSCORES
```

Redis 会按照分数排序，返回从高到低的排行榜。

## Redis 的数据会一直存在吗？

Redis 主要使用内存保存数据，因此还需要考虑三个问题。

### Key 什么时候过期？

例如：

```text
SET token:1001 abc123 EX 60
```

表示创建一个有效期为 60 秒的 Key。

查看剩余时间：

```text
TTL token:1001
```

Redis 结合惰性过期与主动过期机制清理过期 Key。

### 内存满了怎么办？

Redis 可以设置最大内存：

```text
maxmemory 1gb
```

达到限制后，Redis 根据配置的 `maxmemory-policy` 决定如何处理新的写入请求。

常见策略包括：

- `noeviction`：不主动淘汰 Key，可能拒绝需要额外内存的写入。
- `allkeys-lru`：在所有 Key 中近似淘汰最近最少使用的数据。
- `allkeys-lfu`：在所有 Key 中近似淘汰使用频率较低的数据。

### Redis 重启后数据怎么办？

如果 Redis 只使用内存、不启用持久化，进程退出后数据可能丢失。

Redis 提供两种主要持久化机制：

**RDB：** 在特定时间点生成数据库快照。

**AOF：** 将修改数据的操作记录到追加日志中，用于重启恢复。

两种机制在恢复速度、磁盘开销、数据丢失窗口等方面各有取舍。

## Redis 与 MySQL 如何配合？

在实际项目中，Redis 和 MySQL 通常不是相互替代的关系。

例如查询订单状态：

```mermaid
flowchart TD
    U["读取订单 42"] --> R["查询 Redis"]
    R --> H{"缓存里有订单状态吗？"}
    H -->|"命中"| OUT["返回订单状态"]
    H -->|"未命中"| M["查询 MySQL"]
    M --> F["把查到的状态写入 Redis"]
    F --> OUT
```

这种模式称为 Cache Aside（旁路缓存）。

读取时优先查询缓存，缓存不存在时读取数据库并回填缓存。

如果订单支付状态发生改变，应用还需要设计缓存失效策略，避免 Redis 长时间返回旧状态。

Redis 并不自动保证它与 MySQL 中的订单数据一致。

因此，使用 Redis 缓存时，要结合业务决定是否可以容忍短暂的数据不一致。

## 动手验证

建议使用 Docker Compose 在独立实验环境运行 Redis：

```yaml
services:
  redis:
    image: redis:7.4
    ports:
      - "127.0.0.1:6379:6379"
```

启动：

```bash
docker compose up -d
```

连接：

```bash
docker compose exec redis redis-cli
```

执行：

```text
PING
SET hello world
GET hello
```

如果得到 `PONG` 和 `"world"`，说明 Redis 已经能够正常工作。

接下来可以通过 `INFO memory` 查看内存信息、`DBSIZE` 查看当前数据库的 Key 数量，通过 `redis-benchmark` 观察简单命令的吞吐和延迟。

这些测试适合建立直观认识，但不能直接得出 Redis 比 MySQL 快多少倍的结论。

## 总结

Redis 的核心设计思想，可以概括为：

**以内存为主要工作区，利用高效数据结构和事件驱动模型，提供低延迟的数据访问与操作。**

学习 Redis，不应该只记住 `SET`、`GET` 这些命令。

更应该理解为什么需要缓存、Redis 如何组织数据、为什么采用这样的并发模型，以及如何在性能、数据一致性与可靠性之间做取舍。

掌握这些基础后，再学习持久化、主从复制、Sentinel、Cluster 和分布式锁，才会更容易理解它们各自解决的问题。
