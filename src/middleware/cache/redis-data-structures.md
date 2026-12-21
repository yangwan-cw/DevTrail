---
title: Redis 数据结构
icon: database-zap
---

<script setup>
import RedisStorageVisual from '../../.vuepress/components/RedisStorageVisual.vue'

const models = {
  string: { key: 'example:count', type: 'String', items: ['41'] },
  hash: { key: 'example:meta', type: 'Hash', items: ['color → blue', 'size → M'] },
  list: { key: 'example:list', type: 'List', items: ['左端', 'a', 'b', 'a', '右端'] },
  set: { key: 'example:set', type: 'Set', items: ['10', '20', '40'] },
  zset: { key: 'example:rank', type: 'Sorted Set', items: ['a → 10', 'b → 20', 'c → 25', 'd → 30', 'e → 40'] },
  stream: { key: 'example:events', type: 'Stream', items: ['1000-0 → kind=rise', '1000-1 → kind=fall'] },
}

const sdsSteps = [
  { label: '追加前', rows: [['一次分配', 'len=3', 'alloc=3', 'flags=8 位头', 'a b c NUL']], note: '此处选用 sdshdr8，假设没有可用容量。' },
  { label: '预留空间', rows: [['一次分配', 'len=3', 'alloc≥10', 'flags=8 位头', 'a b c NUL …']], note: '所需长度为 5，贪心扩容请求至少 10 字节的数据容量。分配器可能移动地址。' },
  { label: '追加后', rows: [['一次分配', 'len=5', 'alloc≥10', 'flags=8 位头', 'a b c d e NUL …']], note: '拷贝 de，更新长度并补终止符。' },
]

const dictSteps = [
  { label: '定位与冲突', rows: [['旧表 · 4 桶', '[1] blue → red', '其余桶略']], note: '假设 blue 和 red 的哈希低三位分别是 101 与 001。掩码 011 取低两位，两者同落第 1 桶。' },
  { label: '建立新表', rows: [['旧表', '[1] blue → red'], ['新表 · 8 桶', '尚未迁入']], note: '新表掩码为 111，迁移游标从 0 开始。' },
  { label: '搬迁第 1 桶', rows: [['旧表', '[1] 空'], ['新表', '[1] red', '[5] blue']], note: '按新掩码重算桶位并重接链。其他未迁桶仍可在旧表查询。' },
]

const packSteps = [
  { label: '初始布局', rows: [['连续块', '6 字节头', 'a | backlen', 'c | backlen', 'FF']], note: '每个条目末尾记录自身编码和负载的总长。' },
  { label: '插入 b', rows: [['连续块', '更新头', 'a | backlen', 'b | backlen', 'c | backlen', 'FF']], note: '先确保容量，再把 c 与 FF 向后移动，最后写 b。' },
  { label: '删除 b', rows: [['连续块', '更新头', 'a | backlen', 'c | backlen', 'FF']], note: '将后缀前移填补空位，前后条目的 backlen 不需要重写。' },
]

const quicklistSteps = [
  { label: '块已满', rows: [['链', '头/尾 → 节点 A'], ['A.entry', 'Listpack [a, b]']], note: '为演示节点边界，假设每块最多容纳两个元素。' },
  { label: '尾部追加 c', rows: [['链', '节点 A ⇄ 节点 B'], ['A.entry', 'Listpack [a, b]'], ['B.entry', 'Listpack [c]']], note: '旧尾块装不下，新建尾节点，只修改局部链接。' },
  { label: '移除 c', rows: [['链', '头/尾 → 节点 A'], ['A.entry', 'Listpack [a, b]']], note: 'B 清空后从双向链中摘除。List 命令随后仍可能把单个紧凑节点转换成独立 Listpack。' },
]

const intsetSteps = [
  { label: '定位 20', rows: [['头', 'encoding=2', 'length=3'], ['连续数组', '10', '20 ← 中点', '40']], note: '用统一宽度直接定位中间项，一次比较即命中。' },
  { label: '插入 30', rows: [['头', 'encoding=2', 'length=4'], ['连续数组', '10', '20', '30', '40']], note: '定位插入点，把 40 后移，再写入 30。' },
  { label: '插入 40000', rows: [['头', 'encoding=4', 'length=5'], ['连续数组', '10', '20', '30', '40', '40000']], note: '从右向左把旧成员拓宽，最后写入右端。删除 40000 也不会把宽度降回 2。' },
]

const streamSteps = [
  { label: '写入 1000-0', rows: [['Rax', '大端键 1000-0 → 块 A'], ['A · Listpack', '主字段 kind', 'Δ=(0,0) · rise']], note: '首条记录的 ID 同时作为新块的主 ID。' },
  { label: '追加 1000-1', rows: [['Rax', '大端键 1000-0 → 块 A'], ['A · Listpack', '主字段 kind', 'Δ=(0,0) · rise', 'Δ=(0,1) · fall']], note: '两条短记录在同一块，第二条复用字段名，并保存相对于主 ID 的差值。' },
  { label: '定位 1000-1', rows: [['Rax', '定位不大于起点的块键 1000-0'], ['A · Listpack', '跳过 1000-0', '读取 1000-1 · fall']], note: 'XRANGE 从覆盖起点的块内逐条比较还原后的 ID。' },
]

const raxSteps = [
  { label: '插入 abc', rows: [['入口', '压缩边 abc → 终点 abc']], note: '三字节路径只有一个方向，可以压缩为一段。' },
  { label: '插入 abd', rows: [['入口', '压缩边 ab → 分支'], ['分支', 'c → 终点 abc', 'd → 终点 abd']], note: '比较到第三字节发现分歧，在共同前缀 ab 之后拆开路径。' },
  { label: '删除 abd', rows: [['入口', '压缩边 abc → 终点 abc']], note: '删除 d 分支后，如果中间节点既无其他子节点也不承载有效键，就可以重新压缩。' },
]
</script>

## 数据类型与底层数据结构

Redis 的数据库可以视为一张从 **Key 到 Value** 的映射。Key 是用于查找的二进制安全字节串，在 7.4.0 的键空间里以 SDS 保存。Value 是该键绑定的 Redis 对象，可以表示一个字节串，也可以表示字段映射、有序序列、集合或消息流。将这些模型放在服务器端，客户端就能直接更新一个字段、移除队首或查询分数范围，无需先读出整个值再自行计算。[键空间实现 db.c](https://github.com/redis/redis/blob/7.4.0/src/db.c)

**数据类型**定义客户端可操作的逻辑模型。**对象编码**是对象头里的实现标记，告诉 Redis 如何解释载荷。**底层数据结构**是载荷在内存中的组织形式，例如带长度头的字节缓冲区，或由桶和链接组成的字典。下面以一个 Hash 为例。

```text
键空间中的 SDS 键 example:meta
    ↓
RedisObject：type=Hash
    ↓
encoding=listpack 或 hashtable
    ↓
连续的字段和值，或按字段名索引的字典
    ↓
实际内存中的字节、长度信息与指针
```

String 是类型，SDS 是可用于承载 String 字节串的结构。Hash 定义字段到值的映射，Hashtable 只是它的一种实现。字段很少时，顺序扫描紧凑区域通常只访问少量内存。字段多时，建立索引能避免每次查找都遍历所有字段。编码让 Redis 在保持命令语义的同时改变内部表示。

本文以 **Redis 7.4.0** 为源码基准。下文假设示例用到的键尚不存在。关键回复已在 7.4.0 实例验证。复杂度采用官方口径，实际开销还会受对象编码影响。[Redis 7.4 命令参考](https://redis.io/docs/latest/commands/redis-7-4-commands/) · [Redis 7.4.0 源码](https://github.com/redis/redis/tree/7.4.0)

## 数据类型

| 数据类型 | 重点命令 | 核心能力 |
| --- | --- | --- |
| String | `SET`、`GET`、`INCR`、`DECR` | 整值读写、缓存、计数、条件写入 |
| Hash | `HSET`、`HGET`、`HGETALL`、`HDEL` | 按字段读写、读取整条记录 |
| List | `LPUSH`、`RPUSH`、`LPOP`、`RPOP`、`LRANGE` | 有序序列、队列、栈 |
| Set | `SADD`、`SREM`、`SISMEMBER`、`SINTER` | 去重、成员判断、集合运算 |
| Sorted Set | `ZADD`、`ZRANGE`、`ZRANK`、`ZINCRBY` | 按分数排序、查询排名、更新分数 |
| Stream | `XADD`、`XREADGROUP`、`XPENDING`、`XACK` | 追加消息、分组投递、跟踪和确认消息 |

每小节的示例按表格中的顺序执行。回复采用便于阅读的表示，集合成员和 Hash 字段的返回顺序没有保证。

### String（字符串）

String 保存一个完整的字节串，可以是文本、序列化数据，也可以是整数的十进制表示。下面的计数器从 `41` 开始，加一后再减一。GET 返回字节串，INCR 和 DECR 返回操作后的整数。

<RedisStorageVisual :model="models.string" />

| 常用语法 | 作用 | 示例与回复 |
| --- | --- | --- |
| `SET key value` | 写入或覆盖整个值 | `SET example:count 41` → `OK` |
| `GET key` | 读取完整值，键缺失时返回空值 | `GET example:count` → `"41"` |
| `INCR key` | 将整数加一并写回 | `INCR example:count` → 整数 `42` |
| `DECR key` | 将整数减一并写回 | `DECR example:count` → 整数 `41` |
| `SET key value NX EX seconds` | 只在键不存在时写入，并设置以秒为单位的过期时间 | `SET example:cache ready NX EX 60` → `OK`。对已有计数器执行 `SET example:count 0 NX EX 60` → 空值，计数仍为 `41` |

只想在键已存在时写入，可以使用 `SET key value XX`。INCR 和 DECR 遇到缺失键都从零起算，遇到非整数或结果超出有符号 64 位整数范围时返回错误。

String 适合整值缓存和计数器。需要单独更新记录中的多个字段时，可以使用 Hash。上述命令的官方复杂度为 O(1)，复制或发送长度为 B 的值仍需处理 O(B) 字节。[SET](https://redis.io/docs/latest/commands/set/) · [GET](https://redis.io/docs/latest/commands/get/) · [INCR](https://redis.io/docs/latest/commands/incr/) · [DECR](https://redis.io/docs/latest/commands/decr/)

### Hash（哈希）

Hash 把多个字段和值放在同一个键下。更新或删除一个字段，其余字段仍然保留。

<RedisStorageVisual :model="models.hash" />

| 常用语法 | 作用 | 示例与回复 |
| --- | --- | --- |
| `HSET key field value [field value ...]` | 新增或覆盖字段，返回新增字段数 | `HSET example:meta color blue size M` → `2` |
| `HGET key field` | 读取单个字段，字段缺失时返回空值 | `HGET example:meta color` → `"blue"` |
| `HGETALL key` | 读取全部字段及其值 | `HGETALL example:meta` → `color=blue` 和 `size=M` |
| `HDEL key field [field ...]` | 删除指定字段，返回实际删除数 | `HDEL example:meta size` → `1`，只剩 `color=blue` |

此时执行 `HSET example:meta color red` 会返回 `0`，因为这次更新了已有字段。再执行 `HGET example:meta color` 会读到 `"red"`。HGETALL 在 RESP2 返回交替排列的字段和值，在 RESP3 返回映射。

Hash 适合频繁单独读写字段的平坦记录。需要按字段值排序或反查时，要另外组织索引。官方将 HGET 和 HSET 每对字段列为 O(1)，字典编码下这是平均成本，紧凑布局仍可能扫描 O(N) 个字段。HGETALL 遍历全部字段，复杂度为 O(N)。[HSET](https://redis.io/docs/latest/commands/hset/) · [HGET](https://redis.io/docs/latest/commands/hget/) · [HGETALL](https://redis.io/docs/latest/commands/hgetall/) · [HDEL](https://redis.io/docs/latest/commands/hdel/)

### List（列表）

List 是有序序列，元素可以重复。把左端看作表头，右端看作表尾。图中是第一次 RPUSH 执行后的状态。

<RedisStorageVisual :model="models.list" />

| 常用语法 | 作用 | 示例与回复 |
| --- | --- | --- |
| `RPUSH key element [element ...]` | 逐个从右端加入，返回新长度 | `RPUSH example:list a b a` → `3`，得到 `["a","b","a"]` |
| `LPUSH key element [element ...]` | 逐个从左端加入，返回新长度 | `LPUSH example:list x y` → `5`，得到 `["y","x","a","b","a"]` |
| `LRANGE key start stop` | 读取下标闭区间，下标从 0 起，`-1` 表示末尾 | `LRANGE example:list 0 -1` → `["y","x","a","b","a"]` |
| `LPOP key [count]` | 从左端移除，给出 count 时返回至多 count 项 | `LPOP example:list` → `"y"` |
| `RPOP key [count]` | 从右端移除，给出 count 时返回至多 count 项 | `RPOP example:list` → `"a"`，剩余 `["x","a","b"]` |

RPUSH 配 LPOP 是先进先出的队列，RPUSH 配 RPOP 是后进先出的栈。频繁访问任意下标或按值查重时，需要遍历。官方将 LPUSH、RPUSH 列为每项 O(1)，LPOP、RPOP 为 O(N)，N 是取出项数。LRANGE 为 O(S+N)，S 是定位起点的距离，N 是返回项数。实际端点操作也可能移动块内字节。[LPUSH](https://redis.io/docs/latest/commands/lpush/) · [RPUSH](https://redis.io/docs/latest/commands/rpush/) · [LPOP](https://redis.io/docs/latest/commands/lpop/) · [RPOP](https://redis.io/docs/latest/commands/rpop/) · [LRANGE](https://redis.io/docs/latest/commands/lrange/)

### Set（集合）

Set 存放互不重复的成员。重复添加 `20` 只会保留一份。交集只包含同时出现在所有输入集合中的成员。

<RedisStorageVisual :model="models.set" />

| 常用语法 | 作用 | 示例与回复 |
| --- | --- | --- |
| `SADD key member [member ...]` | 添加成员，返回实际新增数 | `SADD example:set 10 20 40 20` → `3`。再执行 `SADD example:set:other 20 30 40` → `3` |
| `SISMEMBER key member` | 检查成员是否存在 | `SISMEMBER example:set 20` → `1` |
| `SINTER key [key ...]` | 查询所有给定集合的交集 | `SINTER example:set example:set:other` → `{"20","40"}`，两个集合均保持原状 |
| `SREM key member [member ...]` | 删除成员，返回实际删除数 | `SREM example:set 10` → `1`，集合剩下 `20` 和 `40` |

Set 适合去重和成员判断，例如筛选同时具备两种标签的对象。需要记录出现次数或排名时，要另外保存这些信息。官方给出 SISMEMBER O(1)，SADD 和 SREM 每项 O(1)。这是字典编码的平均成本，小对象也可能在整数数组中二分，或在紧凑列表中扫描。SINTER 最坏为 O(N×M)，N 是最小集合的成员数，M 是集合数量。[SADD](https://redis.io/docs/latest/commands/sadd/) · [SREM](https://redis.io/docs/latest/commands/srem/) · [SISMEMBER](https://redis.io/docs/latest/commands/sismember/) · [SINTER](https://redis.io/docs/latest/commands/sinter/)

### Sorted Set（有序集合）

Sorted Set 的每个成员唯一，并关联一个分数。默认按分数升序排列，同分时按成员的字节序比较。成员的分数改变后，它在序列中的位置也可能变化。

<RedisStorageVisual :model="models.zset" />

| 常用语法 | 作用 | 示例与回复 |
| --- | --- | --- |
| `ZADD key score member [score member ...]` | 新增成员或更新分数，默认返回新增成员数 | `ZADD example:rank 10 a 20 b 25 c 30 d 40 e` → `5` |
| `ZRANGE key start stop [BYSCORE] [REV] [WITHSCORES]` | 默认按排名下标取闭区间。BYSCORE 按分数取范围，REV 反转顺序 | `ZRANGE example:rank 0 1` → `["a","b"]`，`ZRANGE example:rank 25 30 BYSCORE` → `["c","d"]` |
| `ZRANK key member` | 查询升序排名，从 0 开始，成员缺失时返回空值 | `ZRANK example:rank d` → `3` |
| `ZINCRBY key increment member` | 在原分数上加 increment，返回新分数。增量可为负，成员缺失时从零起算 | `ZINCRBY example:rank 15 d` → `45` |
| `ZSCORE key member` | 查询成员当前的分数 | `ZSCORE example:rank d` → `45` |

`d` 从 30 分涨到 45 分后超过了 `e`。再执行 `ZRANK example:rank d` 得到 `4`，执行 `ZRANGE example:rank 0 1 REV` 则从最高分开始，得到 `["d","e"]`。分数的回复类型取决于 RESP 版本。

Sorted Set 适合排行榜和按时间取到期项。只做去重和成员判断时，Set 更直接。官方列出 ZADD 每项、ZINCRBY 和 ZRANK 为 O(log N)，ZSCORE 为 O(1)，ZRANGE 为 O(log N+M)，M 是返回项数。紧凑编码实际可能扫描或移动一段数据。[ZADD](https://redis.io/docs/latest/commands/zadd/) · [ZRANGE](https://redis.io/docs/latest/commands/zrange/) · [ZRANK](https://redis.io/docs/latest/commands/zrank/) · [ZINCRBY](https://redis.io/docs/latest/commands/zincrby/) · [ZSCORE](https://redis.io/docs/latest/commands/zscore/)

### Stream（消息流）

Stream 按递增 ID 存放消息，每条消息包含一组字段和值。消费者组还记录投递进度和待确认消息。下面依次写入两条消息、创建组、投递一条、检查待确认状态，再确认这条投递。

<RedisStorageVisual :model="models.stream" />

| 常用语法 | 作用 | 示例与回复 |
| --- | --- | --- |
| `XADD key id field value [field value ...]` | 追加消息，id 用 `*` 时由 Redis 生成 | `XADD example:events 1000-0 kind rise` → `"1000-0"`。再执行 `XADD example:events 1000-1 kind fall` → `"1000-1"` |
| `XGROUP CREATE key group id` | 创建组并指定读取起点，`0` 从已有消息开始，`$` 从当前末尾开始 | `XGROUP CREATE example:events workers 0` → `OK` |
| `XREADGROUP GROUP group consumer [COUNT count] STREAMS key id` | 指定消费者读取消息。单流示例中的 `>` 请求尚未投递给该组的消息 | `XREADGROUP GROUP workers w1 COUNT 1 STREAMS example:events >` → 投递 `1000-0`，内容是 `kind=rise` |
| `XPENDING key group` | 查看待确认总数、最小和最大待确认 ID，以及各消费者的待确认条数 | `XPENDING example:events workers` → 共 1 条，最小和最大 ID 均为 `1000-0`，`w1` 持有 1 条 |
| `XACK key group id [id ...]` | 确认指定投递，返回从待确认列表移除的条数 | `XACK example:events workers 1000-0` → `1`，再次 XPENDING 时待确认数为 0 |
| `XRANGE key start end [COUNT count]` | 按 ID 读取消息，区间包含两端 | `XRANGE example:events 1000-0 1000-1` → 图中的两条消息仍可读取 |

在 XACK 前执行 `XPENDING example:events workers - + 10` 可以查看最多 10 条待确认记录的明细。这里会看到 `1000-0`、消费者 `w1`、空闲毫秒数和投递次数 1。`1000-1` 还没投递，所以不在待确认列表中。上面的命令可直接输入交互式 `redis-cli`。如果从 shell 调用，给 `>` 加单引号，避免被解释成重定向。

Stream 适合追加日志、按 ID 重放和维护消费进度。按任意字段查找或随机改写历史记录时，需要其他模型或额外索引。官方将普通 XADD 列为 O(1)，裁剪消息和唤醒等待客户端有额外开销。XREADGROUP 对每个流的成本随返回条目数增长。XPENDING 明细通常随返回条目数增长，带 IDLE 筛选时还要计入检查过的条目。XACK 每个 ID 为 O(1)。[XADD](https://redis.io/docs/latest/commands/xadd/) · [XGROUP CREATE](https://redis.io/docs/latest/commands/xgroup-create/) · [XREADGROUP](https://redis.io/docs/latest/commands/xreadgroup/) · [XPENDING](https://redis.io/docs/latest/commands/xpending/) · [XACK](https://redis.io/docs/latest/commands/xack/) · [XRANGE](https://redis.io/docs/latest/commands/xrange/)
