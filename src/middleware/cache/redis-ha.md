---
title: Redis 高可用架构
icon: database-zap
---

<script setup>
import RedisArchitectureVisual from '../../.vuepress/components/RedisArchitectureVisual.vue'
</script>

# Redis 高可用架构

## Redis 高可用基础

订单服务把订单 42 的展示状态缓存为 `order:{42}:detail`，从 `pending`（待支付）变为 `paid`（已支付）。Redis 停机后，若订单查询全部回源，数据库可能被压垮，最终连正常下单都受影响。数据库仍保存订单的权威状态。此时需要同时考虑 Redis 恢复、应用降级和数据库的回源限流。若换成登录 Session，恢复后的 Redis 即使能接受请求，丢失 Session 也可能导致用户重新登录。库存扣减等权威数据则还需要明确持久化、幂等及对账边界。

高可用描述的是系统在约定故障范围内持续服务或迅速恢复服务的能力。衡量时应从应用端观察成功率、错误窗口和恢复情况。单点故障指某个组件失效就足以中断整个服务，例如唯一 Redis 实例、唯一客户端访问入口或承载所有副本的一台宿主机。

| 概念 | 解决的问题 | Redis 中的例子 |
| --- | --- | --- |
| 数据冗余 | 保留额外的数据副本 | 主节点把写入复制到副本 |
| 高可用 | 故障后恢复可用的服务入口和数据访问 | 检测故障、晋升副本、客户端重连 |
| 负载均衡 | 分摊请求处理压力 | 客户端将可接受陈旧结果的读请求分发到副本 |
| 数据分片 | 分摊不同 Key 的容量和写入流量 | Cluster 将槽分配给不同主节点 |

**RTO** 是目标恢复时间，例如从故障导致写入失败到应用恢复写入不超过 30 秒。检测、选举、重新连接和重试都消耗这段时间。**RPO** 是可接受的数据恢复点与故障时刻的时间差，例如允许恢复到故障前最多 2 秒的状态。目标需要通过故障演练验证，尤其要统计已经返回成功却未出现在新主的数据。异步复制下，写入成功与副本确认之间存在窗口，因此低 RTO 可以和非零 RPO 同时出现。

下文始终追踪这笔订单。学习时在一台 Linux 机器上任选原生 Redis 7.4 或 Docker Compose v2（镜像 `redis:7.4`）。每种模式从自己的空目录创建配置和节点，可以直接选任一节进入。单机多进程只演练进程故障；宿主机断电会同时失去所有实例。命令后的示例输出用于帮助核对，实际输出以本机为准。

## Standalone 单机模式

### 背景与设计目标

订单查询量增长后，团队先在 6379 启动一个 Redis，把热点订单放进内存，以减少数据库查询。

### 整体架构与工作原理

客户端直接连到一个 Redis 的 IP 和端口。Redis 在内存中执行命令，应用通常通过连接池复用 TCP 连接。同一实例上普通命令的核心执行通常由主线程串行完成，部分网络 I/O 和后台任务可以由其他线程或进程处理。长时间运行的命令或脚本会拖慢同一实例上的其他请求。

```mermaid
flowchart LR
    A["订单服务"] -->|"SET / GET 订单缓存"| R["Redis 6379"]
    R --> M["内存数据集"]
    R --> D["AOF / RDB 文件"]
```

内存承担实时请求。RDB 保存时间点快照，AOF 记录可以重放的数据变更，落盘策略影响恢复窗口。

### 部署实践与故障模拟

验证订单 42 能读写，再停止唯一进程，最后重启观察订单能否从 AOF 恢复。AOF 是把数据变更追加到磁盘文件的机制。

#### Linux 原生

在这台 Linux 实验机上操作。确认本节端口空闲，在 Bash 中进入独立空目录 `~/redis-labs/native/standalone`。先整段粘贴下方命令，进入目录并定义函数。函数只在当前 Bash 会话可用，后续命令继续在同一终端执行。目录如果已有实验数据，请另选空目录。

```bash
mkdir -p ~/redis-labs/native/standalone
cd ~/redis-labs/native/standalone

make_node() {
  local port="$1"
  shift
  mkdir -p "$port"
  {
    printf '%s\n' 'bind 127.0.0.1' "port $port" 'dir .' 'appendonly yes'
    printf '%s\n' "$@"
  } > "$port/redis.conf"
}

start_node() {
  (cd "$1" && redis-server redis.conf --daemonize yes --logfile redis.log)
}

stop_node() {
  redis-cli -p "$1" SHUTDOWN
}
```

**目标与拓扑**　验证「客户端 → 127.0.0.1:6379」只有一个入口，以及 AOF 如何在进程重启后恢复数据。

```bash
make_node 6379 'appendfsync everysec'
start_node 6379
```

`appendfsync everysec` 在性能与故障时的数据恢复点之间取舍。正常关机演练用于观察不可用窗口和恢复，不能用它估计断电后的数据丢失量。

用下列命令验证。

```bash
redis-cli -p 6379 SET 'order:{42}:detail' pending
redis-cli -p 6379 GET 'order:{42}:detail'
stop_node 6379
redis-cli -p 6379 PING
start_node 6379
redis-cli -p 6379 GET 'order:{42}:detail'
```

停止后 `PING` 应失败，数据只在原实例恢复后重新可读。启动失败检查 `6379/redis.log`、端口占用和数据目录权限。完成后执行 `stop_node 6379`。需要从头重做时使用新的实验目录。

#### Docker Compose

在这台 Linux 实验机上操作。确认本节端口空闲，在 Bash 中进入独立空目录 `~/redis-labs/compose/standalone`。先整段粘贴下方命令，进入目录并定义函数。函数只在当前 Bash 会话可用，后续命令继续在同一终端执行。目录如果已有实验数据，请另选空目录。

将本节 YAML 保存为当前目录的 `compose.yaml`。可先执行 `docker compose config --quiet` 检查配置，再启动。实验面向常规 Linux Docker Engine。YAML 使用当前 Linux 用户的 UID 和 GID 运行 Redis，这样宿主机和容器可以编辑同一份配置。容器使用宿主机网络，端口直接绑定到本机。

```bash
mkdir -p ~/redis-labs/compose/standalone
cd ~/redis-labs/compose/standalone
export REDIS_LAB_UID="$(id -u)" REDIS_LAB_GID="$(id -g)"

make_node() {
  local port="$1"
  shift
  mkdir -p "$port"
  {
    printf '%s\n' 'bind 127.0.0.1' "port $port" 'dir .' 'appendonly yes'
    printf '%s\n' "$@"
  } > "$port/redis.conf"
}
```

客户端访问 6379，启用 AOF。

```bash
make_node 6379 'appendfsync everysec'
```

```yaml
services:
  redis:
    image: redis:7.4
    user: "${REDIS_LAB_UID}:${REDIS_LAB_GID}"
    network_mode: host
    volumes: ["./6379:/data"]
    command: ["redis-server", "redis.conf"]
```

停止后 6379 不再提供服务。重新启动时，AOF 应恢复 `order:{42}:detail`。

```bash
docker compose up -d
docker compose exec -T redis redis-cli SET 'order:{42}:detail' pending
docker compose exec -T redis redis-cli GET 'order:{42}:detail'
docker compose stop redis
docker compose start redis
docker compose exec -T redis redis-cli GET 'order:{42}:detail'
docker compose down
```

### 结果、局限与小结

如果正常关机前后的两次 GET 都返回 `pending`，说明这次数据恢复成功。进程退出后客户端会遇到断连或连接拒绝，随后需要重启进程并加载数据。整机或磁盘故障时，恢复还取决于备份位置与恢复所需时间。持久化能帮助恢复数据，但没有在线的接替节点。于是下一步是提前在另一台机器维持一份可接替的数据。

## Replication 主从复制模式

### 背景与设计目标

6379 停机时，只能等待原实例启动和恢复数据。为了给订单服务准备一个可接替的实例，我们让第二个 Redis 持续接收主节点的变更。实验换用 6380 和 6381，这两个实例从空目录创建。

### 整体架构与核心机制

#### 一次写入怎样到达副本

假设订单服务连接主节点 `127.0.0.1:6380`，副本在 `127.0.0.1:6381`。订单服务发送 `SET order:{42}:detail pending`，主节点先修改自己的内存，并向应用返回 `OK`。主节点也会把这次变更编码成 Redis 协议字节，发送给已经连接的副本。副本收到后应用变更，随后在 6381 上执行 `GET order:{42}:detail` 才会读到 `pending`。

这里的**复制流**指主节点持续发送给副本的一串协议字节。其中包含数据变更，也可能包含复制控制消息。应用收到 `OK` 时，副本可能还没有收到对应的字节。因此写完立刻改从 6381 读取，可能读到旧值。让每次写入都等待远端确认会增加延迟，Redis 默认让复制在后台跟进。

#### 新副本怎样拿到已有数据

当 6381 第一次启动时，6380 可能已经存了大量订单缓存。配置 `replicaof 127.0.0.1 6380` 后，6381 会主动连接 6380，检查连通性，按配置认证并交换复制能力，然后发出 `PSYNC ? -1`。这表示自己没有可用于续传的复制历史。

主节点会回复 `FULLRESYNC`，给出复制历史的 ID 和基准位置，再发送一份 **RDB 快照**，也就是某个时间点的完整数据。发送快照期间，订单服务还可以继续写入，例如把 `order:{42}:detail` 改为 `paid`。主节点会积累快照之后的变更，副本加载完快照再应用这些变更，最终追上主节点。这个过程叫**全量同步**。数据集越大，生成、传输和加载快照的成本通常越高。

#### 断线重连为什么有时只需要补一小段

假设 6381 断线时已经处理到复制流的第 1,000 个字节。断线期间，6380 继续接收写入，进度到了第 1,200 个字节。下面的数字用于说明字节位置，实际命令占用的字节数由 Redis 协议编码决定。

| 术语 | 在这次重连中的含义 |
| --- | --- |
| Replication ID（复制 ID） | 这段复制历史的标识，假设是 `history-A`。不同历史都可能有第 1,000 个字节，因此需要先确认双方说的是同一段历史。 |
| Replication Offset（复制偏移量） | 复制流中的字节位置。主节点已经发到 1,200，副本处理到 1,000，下次需要从 1,001 开始。它按字节计数。 |
| Replication Backlog（复制积压缓冲区） | 主节点内存里保留的一段近期复制流，容量由 `repl-backlog-size` 控制。例如它还保留第 901 到 1,200 个字节，就能补发副本缺少的内容。新字节会逐渐覆盖旧字节。 |
| PSYNC（复制同步请求） | 副本发给主节点的同步命令。此时发 `PSYNC history-A 1001`，请求从该复制历史的第 1,001 个字节开始继续接收。 |

```mermaid
sequenceDiagram
    participant C as 订单服务
    participant M as 主节点 6380
    participant R as 副本 6381
    C->>M: SET order:{42}:detail pending
    M-->>C: OK
    M-->>R: 发送写入变更
    Note over M,R: 副本处理到字节 1000 后断线
    C->>M: SET order:{42}:detail paid
    Note over M: 写入继续，复制流推进到字节 1200
    R->>M: PSYNC history-A 1001
    alt 主节点识别复制历史且仍保留缺失字节
        M-->>R: CONTINUE，补发字节 1001 到 1200
    else 缺失字节已被覆盖或复制历史无法匹配
        M-->>R: FULLRESYNC，重新发送快照和后续变更
    end
```

<RedisArchitectureVisual view="backlog" />

第一种结果叫**部分重同步**。副本已有第 1,000 个字节以前的数据，只补缺失的部分。如果主节点现在只保留第 1,101 个字节以后的内容，缺掉的前 100 个字节无法补齐，就要全量同步。副本晋升时会生成新的复制 ID，并在一定的偏移范围内保留对旧 ID 的识别，让仍持有旧历史的其他副本有机会续传。可以用「峰值复制流字节数每秒 × 希望覆盖的断线秒数」初估 backlog 容量，再用断线实验检查 `INFO stats` 的 `sync_partial_ok` 和 `sync_full` 变化。

#### 主节点在副本追上前宕机会怎样

例如订单服务已经收到 `SET order:{42}:detail paid` 的 `OK`，但 6380 在把变更传给 6381 之前宕机。此时即使把 6381 提升为主，它读出的仍是 `pending`。`WAIT` 可以让应用等待指定数量的副本确认当前连接之前的写入，应用需要检查实际确认数。故障切换仍可能选到未确认这笔写入的副本。

### 部署实践与故障模拟

写入 6380，读 6381，并检查复制进度。停掉主节点后先尝试向副本写入，观察它仍然只读，再手动晋升。

#### Linux 原生

在这台 Linux 实验机上操作。确认本节端口空闲，在 Bash 中进入独立空目录 `~/redis-labs/native/replication`。先整段粘贴下方命令，进入目录并定义函数。函数只在当前 Bash 会话可用，后续命令继续在同一终端执行。目录如果已有实验数据，请另选空目录。

```bash
mkdir -p ~/redis-labs/native/replication
cd ~/redis-labs/native/replication

make_node() {
  local port="$1"
  shift
  mkdir -p "$port"
  {
    printf '%s\n' 'bind 127.0.0.1' "port $port" 'dir .' 'appendonly yes'
    printf '%s\n' "$@"
  } > "$port/redis.conf"
}

start_node() {
  (cd "$1" && redis-server redis.conf --daemonize yes --logfile redis.log)
}

stop_node() {
  redis-cli -p "$1" SHUTDOWN
}
```

**目标与拓扑**　客户端写入 6380，6381 主动复制 6380。验证初次同步、断线续传和手动接管。

```bash
make_node 6380 'repl-backlog-size 8mb'
make_node 6381 'replicaof 127.0.0.1 6380' 'replica-read-only yes'
start_node 6380
start_node 6381
```

`repl-backlog-size` 决定主节点保留的历史量，`replica-read-only` 保持副本只读。

等待 6381 的 `master_link_status:up` 后验证。

```bash
redis-cli -p 6381 INFO replication
redis-cli -p 6380 SET 'order:{42}:detail' pending
redis-cli -p 6381 GET 'order:{42}:detail'
redis-cli -p 6380 INFO stats | rg 'sync_(full|partial)'
```

原生环境可获取副本的 `INFO server` 中的 `process_id`，在确认 PID 后短暂使用 `kill -STOP PID` 暂停副本，等待超过 `repl-timeout` 并写少量数据，再用 `kill -CONT PID` 恢复。主节点的 `sync_partial_ok` 增长表明发生续传。若所需字节已被 backlog 覆盖，检查 `sync_full` 和 `sync_partial_err`。暂停过程中原 PID 需要恢复后才能正常清理。

```bash
stop_node 6380
redis-cli -p 6381 SET 'order:{42}:detail' paid   # 预期 READONLY
redis-cli -p 6381 REPLICAOF NO ONE
redis-cli -p 6381 CONFIG REWRITE
redis-cli -p 6381 SET 'order:{42}:detail' paid
printf '\nreplicaof 127.0.0.1 6381\n' >> 6380/redis.conf
start_node 6380
redis-cli -p 6380 INFO replication
redis-cli -p 6380 GET 'order:{42}:detail'
```

旧主现在应是副本，并在同步后读到 `paid`。断线期间如果 6380 仍可接受业务写入，应先隔离再晋升。复制无法建立时检查地址、认证和 `master_link_status`。结束时执行 `stop_node 6380` 和 `stop_node 6381`。

#### Docker Compose

在这台 Linux 实验机上操作。确认本节端口空闲，在 Bash 中进入独立空目录 `~/redis-labs/compose/replication`。先整段粘贴下方命令，进入目录并定义函数。函数只在当前 Bash 会话可用，后续命令继续在同一终端执行。目录如果已有实验数据，请另选空目录。

将本节 YAML 保存为当前目录的 `compose.yaml`。可先执行 `docker compose config --quiet` 检查配置，再启动。实验面向常规 Linux Docker Engine。YAML 使用当前 Linux 用户的 UID 和 GID 运行 Redis，这样宿主机和容器可以编辑同一份配置。容器使用宿主机网络，端口直接绑定到本机。

```bash
mkdir -p ~/redis-labs/compose/replication
cd ~/redis-labs/compose/replication
export REDIS_LAB_UID="$(id -u)" REDIS_LAB_GID="$(id -g)"

make_node() {
  local port="$1"
  shift
  mkdir -p "$port"
  {
    printf '%s\n' 'bind 127.0.0.1' "port $port" 'dir .' 'appendonly yes'
    printf '%s\n' "$@"
  } > "$port/redis.conf"
}
```

6380 为写入口，6381 从 6380 复制。

```bash
make_node 6380 'repl-backlog-size 8mb'
make_node 6381 'replicaof 127.0.0.1 6380' 'replica-read-only yes'
```

```yaml
x-redis: &redis
  image: redis:7.4
  user: "${REDIS_LAB_UID}:${REDIS_LAB_GID}"
  network_mode: host
  command: ["redis-server", "redis.conf"]
services:
  primary:
    <<: *redis
    volumes: ["./6380:/data"]
  replica:
    <<: *redis
    volumes: ["./6381:/data"]
```

先确认 6381 的 `master_link_status:up`，并等待测试键在副本上可读。暂停副本超过 `repl-timeout` 后恢复，可观察主节点 `INFO stats` 的 `sync_partial_ok`。下面演示手动晋升和旧主重新加入。

```bash
docker compose up -d
docker compose exec -T replica redis-cli -p 6381 INFO replication
docker compose exec -T primary redis-cli -p 6380 SET 'order:{42}:detail' pending
docker compose exec -T replica redis-cli -p 6381 GET 'order:{42}:detail'
docker compose exec -T replica redis-cli -p 6381 SET 'order:{42}:detail' paid
```

预期主节点的 SET 返回 `OK`，副本的 GET 最终返回 `pending`，直接写副本得到 `READONLY`。若 GET 一直没有跟上，用 `INFO replication` 核对它连接的是否是 6380，并检查 `docker compose logs replica`。确认上述结果后，再停止旧主并晋升。

```bash
docker compose stop primary
docker compose exec -T replica redis-cli -p 6381 REPLICAOF NO ONE
docker compose exec -T replica redis-cli -p 6381 CONFIG REWRITE
docker compose exec -T replica redis-cli -p 6381 SET 'order:{42}:detail' paid
printf '\nreplicaof 127.0.0.1 6381\n' >> 6380/redis.conf
docker compose start primary
docker compose exec -T primary redis-cli -p 6380 INFO replication
docker compose exec -T primary redis-cli -p 6380 GET 'order:{42}:detail'
```

等 6380 显示 `master_port:6381` 且能读到 `paid`，再执行 `docker compose down`。若旧主仍显示 `role:master`，检查 6380 的挂载配置是否包含更新后的 `replicaof`。

### 结果、局限与小结

普通复制没有负责判断故障、仲裁和更新客户端入口的组件。手工切换时先隔离旧主，比较可用副本的复制进度，再执行 `REPLICAOF NO ONE`，验证角色后切应用流量，最后让旧主作为副本重新加入。提升副本和让应用找到它是两个独立步骤。

## 主从复制 + Keepalived

### 背景与设计目标

6381 晋升后，应用还得更新连接地址。假设一个旧订单服务只能配置固定 IP，逐个重启应用来换地址会延长不可用时间。

### 整体架构与工作原理

给订单服务配置一个能转交的 IP，例如 `10.10.10.100`。平时由 A 持有，切换后由 B 持有。这个会随服务移动的地址叫虚拟 IP（VIP）。连接断开后，订单服务仍可用同一个地址重连。

A 和 B 还需要知道谁在持有地址。Keepalived 使用 VRRP，持有地址的一方定期发送通告。备用方长时间收不到通告，并且自己的健康检查通过时，可以接管地址。接管后，B 通常发送 Gratuitous ARP，通知同一个二层网络里的邻居把该 IP 改关联到 B 的网卡。原有连接仍需重建，部署前还要确认网络允许这种地址接管。

Keepalived 原生可根据 VRRP 通告、网卡状态和 `track_script` 检查决定 VIP 的归属。Redis 角色检查需要自定义脚本。判断旧主是否已被隔离、挑选数据较新的副本、执行晋升和恢复复制属于额外编排。只检查 `PING` 会把健康的只读副本当成可写候选，VIP 漂移后写命令可能返回 `READONLY`。若 Redis 仅绑定物理 IP，即使 VIP 已绑定到网卡，客户端访问 VIP 的连接也可能被拒绝。这种拓扑可使用 IPv4 通配监听接收 VIP 请求，并在网络层限制访问。

```mermaid
sequenceDiagram
    participant C as 应用
    participant A as A 主节点 10.10.10.11
    participant B as B 副本 10.10.10.12
    participant O as 操作员或外部编排
    C->>A: 经 VIP 10.10.10.100 写入
    A-->>B: 异步复制
    Note over A,B: A 故障或链路中断
    O->>A: 隔离旧主的写入能力
    O->>B: REPLICAOF NO ONE
    Note over B: 角色检查通过，Keepalived 绑定 VIP
    C->>B: 重连 VIP 并验证写入
    O->>A: 以 B 的副本身份恢复
    B-->>A: 建立复制并同步
```

### 故障推演

这张图以两台独立宿主机为前提。单机实验环境保留下面的过程推演。先观察订单服务连接的地址不变，再观察该地址背后的主机、Redis 角色如何变化。

图中采用先晋升再漂移的顺序，故障期间允许 VIP 暂时无人接管。

### 结果、局限与小结

若网络分区且两端都能服务各自的客户端，双方可能失去 VRRP 通告，并在各自网络中都宣告 VIP。如果脚本同时把两台 Redis 变成主节点，就会出现双写和数据历史分叉。生产自动化需要独立仲裁和可靠隔离机制，例如通过受控的网络或主机管理系统切断旧主。Keepalived 提供稳定的地址入口，Sentinel 则负责 Redis 的拓扑发现、故障仲裁和副本重配置。

## Sentinel 哨兵模式

### 背景与设计目标

凌晨 6380 停机了，即使 6381 已经拿到最新的订单状态，应用也需要有人确认故障、挑选副本，并发现新主。Sentinel 把这些步骤自动化，数据的读写依然由 Redis 节点处理。

### 整体架构与核心组件

本节独立部署 A（6390）、B（6391）和 C（6392）。A 接收写入，B 和 C 复制订单数据。三个 Sentinel S1、S2、S3 分别在 26379、26380、26381，监控组名为 `shop`。应用先问 Sentinel 当前主节点地址，再直接向该 Redis 写入。

```mermaid
flowchart LR
    J["订单服务"] -->|"查询 shop"| S["S1 / S2 / S3"]
    J -->|"写入订单 42"| A["A：6390"]
    A -->|"复制"| B["B：6391"]
    A -->|"复制"| C["C：6392"]
```

### 工作原理

**副本从哪里来。** 配置只提供主节点 A 的地址，但监控需要知道 B 和 C。Sentinel 从 A 的 `INFO` 响应发现副本，再通过 Redis 节点上的 `__sentinel__:hello` 消息互相发现。这样新增副本加入复制后可以被发现。

**S2 能单独判断什么。** 如果 S2 连续 5 秒没有收到 A 的可接受响应，它把 A 标记为主观下线（SDOWN）。例如 S2 到 A 的链路故障，而 S3 仍能连到 A，此时只有 S2 看到了故障。这个标记表达的是 S2 的本地观测。

**什么时候把 A 当成整个监控组的故障。** S2 向其他 Sentinel 询问。若 S3 也判断 A 下线，两个判断达到 `quorum 2`，S2 可把 A 标记为客观下线（ODOWN）。把证据要求提高到两个观察者，可以避免一条链路的短暂故障直接触发切换。

**谁来执行晋升。** S2 和 S3 都可能发起切换，因此还要投票选执行者。`epoch` 是给这次投票编号的一轮，Sentinel 每轮只能授权一个候选。有三个已知 Sentinel 时，S2 获得自己和 S3 两票就有多数。即使五个 Sentinel 的 quorum 为 2，实际执行切换仍需至少三票。授权须同时满足多数派和 quorum。

**B 和 C 选谁。** 优先排除断线过久等不合格副本，以及 `replica-priority 0` 的副本。实验给 B 配置优先级 10、C 配置 20，两个都合格时选 B。若优先级相同，则比较上一节的复制偏移量，靠前者优先，仍相同再比较 run ID 的字典序。这让 Sentinel 能在多个副本之间做出确定的选择。

```mermaid
sequenceDiagram
    participant S1 as Sentinel A
    participant S2 as Sentinel B
    participant S3 as Sentinel C
    participant B as Redis B
    participant C as Redis C
    participant J as Java 应用
    Note over S1,S3: Redis A 停机，S1 同时不可达
    S2->>S3: 查询对 A 的下线判断
    S3-->>S2: 本地也已 SDOWN
    Note over S2: 达到 quorum 2，认定 ODOWN
    S2->>S3: 请求本 epoch 领导者投票
    S3-->>S2: 授权，S2 获两票
    S2->>B: REPLICAOF NO ONE
    B-->>S2: INFO 确认主角色
    S2->>C: REPLICAOF 127.0.0.1 6391
    J->>S3: GET-MASTER-ADDR-BY-NAME shop
    S3-->>J: 127.0.0.1:6391
    J->>B: 重建写连接
```

<RedisArchitectureVisual view="sentinel" />

S2 确认 B 成为主节点，再把 C 的复制上游改为 B。切换事件帮助客户端尽快断开旧连接，重连时仍应查询 `shop` 并核对角色。A 恢复后也会被改成 B 的副本。

### 部署实践与故障模拟

先确认三个 Sentinel 互相发现且两个副本都读到订单状态，再停掉 A 和 S1。观察 S2、S3 如何完成检测、授权和晋升。

#### Linux 原生

在这台 Linux 实验机上操作。确认本节端口空闲，在 Bash 中进入独立空目录 `~/redis-labs/native/sentinel`。先整段粘贴下方命令，进入目录并定义函数。函数只在当前 Bash 会话可用，后续命令继续在同一终端执行。目录如果已有实验数据，请另选空目录。

```bash
mkdir -p ~/redis-labs/native/sentinel
cd ~/redis-labs/native/sentinel

make_node() {
  local port="$1"
  shift
  mkdir -p "$port"
  {
    printf '%s\n' 'bind 127.0.0.1' "port $port" 'dir .' 'appendonly yes'
    printf '%s\n' "$@"
  } > "$port/redis.conf"
}

start_node() {
  (cd "$1" && redis-server redis.conf --daemonize yes --logfile redis.log)
}

stop_node() {
  redis-cli -p "$1" SHUTDOWN
}

start_sentinel() {
  (cd "$1" && redis-server sentinel.conf --sentinel --daemonize yes --logfile sentinel.log)
}
```

**目标与拓扑**　三台数据实例 6390、6391、6392 对应前文 A、B、C。三个 Sentinel 为 26379、26380、26381。客户端向任一 Sentinel 查询 `shop`，再直连主节点。

```bash
make_node 6390
make_node 6391 'replicaof 127.0.0.1 6390' 'replica-priority 10'
make_node 6392 'replicaof 127.0.0.1 6390' 'replica-priority 20'
for port in 26379 26380 26381; do
  mkdir -p "$port"
  cat > "$port/sentinel.conf" <<CONF
bind 127.0.0.1
port $port
dir .
sentinel monitor shop 127.0.0.1 6390 2
sentinel down-after-milliseconds shop 5000
sentinel failover-timeout shop 60000
sentinel parallel-syncs shop 1
CONF
done
for port in 6390 6391 6392; do start_node "$port"; done
for port in 26379 26380 26381; do start_sentinel "$port"; done
```

这里用优先级确保 B 在两个副本都合格时优先。quorum 为 2，`parallel-syncs` 限制切换后同时重新同步的副本数量。`failover-timeout` 用于切换过程的控制和重试间隔，应用端实际恢复时间需测量。

**先确认正常复制与监控。** 等待 S2 发现另外两个 Sentinel，`CKQUORUM` 应报告可达到故障判断门槛和切换授权。写入 A 后，两台副本最终应读到 `pending`。

```bash
redis-cli -p 26380 SENTINEL CKQUORUM shop
redis-cli -p 26380 SENTINEL SENTINELS shop
redis-cli -p 26380 SENTINEL REPLICAS shop
redis-cli -p 6390 SET 'order:{42}:detail' pending
redis-cli -p 6391 GET 'order:{42}:detail'
redis-cli -p 6392 GET 'order:{42}:detail'
```

**停止 A 和 S1。** 下方日志筛选用于观察故障检测和选举。停机后每隔几秒重复查询主地址。可能是 S2 或 S3 获得授权，所以检查两份日志。看到 `+sdown` 是某个 Sentinel 首次判断下线，`+odown` 是达到 quorum，`+elected-leader` 表示获得执行权，`+switch-master` 表示地址已改。

```bash
stop_node 6390
stop_node 26379
redis-cli -p 26380 SENTINEL GET-MASTER-ADDR-BY-NAME shop
rg '\+(sdown|odown|elected-leader|switch-master)' {26380,26381}/sentinel.log
```

**验证写入并恢复旧主。** 等返回 `127.0.0.1` 和 `6391` 再继续。重启 A 后轮询复制状态，确认 `role:slave` 和 `master_port:6391`，最终读到 `paid`。若还没有切换，先检查 quorum、副本是否合格，以及 Sentinel 配置目录是否可写。

```bash
redis-cli -p 6391 ROLE
redis-cli -p 6391 SET 'order:{42}:detail' paid
start_node 6390
start_sentinel 26379
redis-cli -p 6390 INFO replication
redis-cli -p 6390 GET 'order:{42}:detail'
```

检查结束后执行 `for port in 26379 26380 26381 6390 6391 6392; do stop_node "$port"; done`。先停哨兵可以避免清理主节点时又触发切换。

#### Docker Compose

在这台 Linux 实验机上操作。确认本节端口空闲，在 Bash 中进入独立空目录 `~/redis-labs/compose/sentinel`。先整段粘贴下方命令，进入目录并定义函数。函数只在当前 Bash 会话可用，后续命令继续在同一终端执行。目录如果已有实验数据，请另选空目录。

将本节 YAML 保存为当前目录的 `compose.yaml`。可先执行 `docker compose config --quiet` 检查配置，再启动。实验面向常规 Linux Docker Engine。YAML 使用当前 Linux 用户的 UID 和 GID 运行 Redis，这样宿主机和容器可以编辑同一份配置。容器使用宿主机网络，端口直接绑定到本机。

```bash
mkdir -p ~/redis-labs/compose/sentinel
cd ~/redis-labs/compose/sentinel
export REDIS_LAB_UID="$(id -u)" REDIS_LAB_GID="$(id -g)"

make_node() {
  local port="$1"
  shift
  mkdir -p "$port"
  {
    printf '%s\n' 'bind 127.0.0.1' "port $port" 'dir .' 'appendonly yes'
    printf '%s\n' "$@"
  } > "$port/redis.conf"
}
```

数据节点使用 6390–6392，Sentinel 使用 26379–26381，监控组 `shop` 的 quorum 为 2。

```bash
make_node 6390
make_node 6391 'replicaof 127.0.0.1 6390' 'replica-priority 10'
make_node 6392 'replicaof 127.0.0.1 6390' 'replica-priority 20'
for port in 26379 26380 26381; do
  mkdir -p "$port"
  cat > "$port/sentinel.conf" <<CONF
bind 127.0.0.1
port $port
dir .
sentinel monitor shop 127.0.0.1 6390 2
sentinel down-after-milliseconds shop 5000
sentinel failover-timeout shop 60000
sentinel parallel-syncs shop 1
CONF
done
```

```yaml
x-node: &node
  image: redis:7.4
  user: "${REDIS_LAB_UID}:${REDIS_LAB_GID}"
  network_mode: host
  command: ["redis-server", "redis.conf"]
x-sentinel: &sentinel
  <<: *node
  command: ["redis-server", "sentinel.conf", "--sentinel"]
services:
  a:
    <<: *node
    volumes: ["./6390:/data"]
  b:
    <<: *node
    volumes: ["./6391:/data"]
  c:
    <<: *node
    volumes: ["./6392:/data"]
  s1:
    <<: *sentinel
    volumes: ["./26379:/data"]
  s2:
    <<: *sentinel
    volumes: ["./26380:/data"]
  s3:
    <<: *sentinel
    volumes: ["./26381:/data"]
```

确保两个副本已同步，并从 S2 确认能发现另外两个 Sentinel。停止 A 和 S1 后，等待查询返回 6391，再在 B 写入。重新启动 A 后等待它被配置为 B 的副本。

```bash
docker compose up -d
docker compose exec -T s2 redis-cli -p 26380 SENTINEL CKQUORUM shop
docker compose exec -T s2 redis-cli -p 26380 SENTINEL SENTINELS shop
docker compose exec -T a redis-cli -p 6390 SET 'order:{42}:detail' pending
docker compose exec -T b redis-cli -p 6391 GET 'order:{42}:detail'
docker compose exec -T c redis-cli -p 6392 GET 'order:{42}:detail'
```

两个 GET 都返回 `pending` 后再停止 A、S1。重复查询直到返回 6391，并对照两份 Sentinel 日志。

```bash
docker compose stop a s1
docker compose exec -T s2 redis-cli -p 26380 SENTINEL GET-MASTER-ADDR-BY-NAME shop
docker compose logs s2 s3
```

日志中找到下线和切换事件后，用 `ROLE` 核对 6391 的角色，再验证写入并恢复 A。

```bash
docker compose exec -T b redis-cli -p 6391 ROLE
docker compose exec -T b redis-cli -p 6391 SET 'order:{42}:detail' paid
docker compose start a s1
docker compose exec -T a redis-cli -p 6390 INFO replication
docker compose exec -T a redis-cli -p 6390 GET 'order:{42}:detail'
```

若 A 刚启动时尚未显示 `master_port:6391`，稍后重试，确认 A 读到 `paid` 后执行 `docker compose down` 清理。

若迟迟未切换，用 `docker compose logs s2 s3` 查看下线判定、选举和切换日志，并检查副本资格与挂载目录权限。

### 结果、局限与小结

下面是 A 重新加入后的状态。对比切换前的图，业务仍向同一个监控组查询，但两个副本的复制上游已经变成 B。

```mermaid
flowchart LR
    J["订单服务"] -->|"写入订单 42"| B["B：6391，新主"]
    B -->|"复制"| C["C：6392，副本"]
    B -->|"恢复后同步"| A["A：6390，旧主转为副本"]
```

通常部署至少三个 Sentinel 并分布于独立故障域，三个里丢掉一个仍能获得多数派。若旧 A 被隔在部分客户端可达的网络，它仍可能接受写入。可用 `min-replicas-to-write` 和 `min-replicas-max-lag` 缩小孤立主节点接收写入的窗口，代价是副本不足时正常写入也会被拒绝。Sentinel 保留单一主节点和完整副本，容量及写入仍受单主机约束。

## Redis Cluster 集群模式

### 背景与设计目标

订单和用户缓存增长到 30 GB，而单台 Redis 可用内存只有 16 GB。给现有主节点增加一个 16 GB 副本，也只会多出一份相同的数据，主节点仍得放下全部 30 GB。若能换更大的机器，可以做垂直扩容。需要继续用多台现有规格的机器时，就把不同 Key 分到不同主节点，这叫数据分片，也是 Cluster 水平扩容的基础。


<RedisArchitectureVisual view="capacity" />

<RedisArchitectureVisual view="placement" />

### 整体架构与核心组件

初始主节点是 7000、7001、7002。7003–7005 用作副本，实际配对由 `CLUSTER NODES` 确认。假设 A、B、C 三个主节点分别负责槽 0–5460、5461–10922、10923–16383，A′、B′、C′ 分别复制它们。每个主节点接受自己槽的写入，因此容量和不同 Key 的写负载可以分摊。一个特别热的 Key 仍由单个主节点处理。


### 客户端怎么找到订单 42

如果直接按节点数量对 Key 取模，扩容时大量 Key 会突然映射到别处。Redis 先把 Key 映射到固定编号，再单独维护每个编号由谁负责。这样的编号叫哈希槽（Hash Slot）。`CRC16-XMODEM(key) % 16384` 得到槽号，槽表决定目标节点。

槽数是协议设计取舍，16384 位槽位图约 2 KiB，适合在集群心跳里反复传播，且有足够的重分片粒度。

订单详情和订单明细有时需要在一条命令中一起读。怎样让它们落在同一个节点？给两个 Key 使用同一个花括号内容。这样一段内容叫 Hash Tag。示例中的 `order:{42}:detail` 与 `order:{42}:items` 按第一个符合规则的非空花括号内容 `42` 计算槽，均落到 8000，可用 `CLUSTER KEYSLOT` 验证。空括号或缺少闭括号时按整个 Key 计算。应按业务聚合维度使用 Hash Tag，避免大量 Key 因共享一个标签而形成热点。

```mermaid
sequenceDiagram
    participant J as 集群客户端
    participant A as A 槽 0 至 5460
    participant B as B 槽 5461 至 10922
    participant R as B 的副本
    J->>A: 拓扑过期，SET order:{42}:detail paid
    A-->>J: MOVED 8000 B
    J->>B: 写入槽 8000
    B-->>J: OK
    B-->>R: 异步复制写入
```

客户端从种子节点加载槽表，例如 Redis 7 可用 `CLUSTER SHARDS`，一些驱动仍使用 `CLUSTER SLOTS`。平时按槽直连对应主节点。`MOVED` 表示当前权威槽归属在另一节点，客户端应更新或刷新整个槽表。

#### 实验：建群并验证路由

任选一种方式创建实验集群。后续故障和扩容检查沿用本节刚创建的节点。

##### Linux 原生

在这台 Linux 实验机上操作。确认本节端口空闲，在 Bash 中进入独立空目录 `~/redis-labs/native/cluster`。先整段粘贴下方命令，进入目录并定义函数。函数只在当前 Bash 会话可用，后续命令继续在同一终端执行。目录如果已有实验数据，请另选空目录。

```bash
mkdir -p ~/redis-labs/native/cluster
cd ~/redis-labs/native/cluster

make_node() {
  local port="$1"
  shift
  mkdir -p "$port"
  {
    printf '%s\n' 'bind 127.0.0.1' "port $port" 'dir .' 'appendonly yes'
    printf '%s\n' "$@"
  } > "$port/redis.conf"
}

start_node() {
  (cd "$1" && redis-server redis.conf --daemonize yes --logfile redis.log)
}

stop_node() {
  redis-cli -p "$1" SHUTDOWN
}
```

**目标与拓扑**　主节点为 7000–7002，各有一个副本，副本端口为 7003–7005，实际配对以 `CLUSTER NODES` 为准。使用 7006 加入新分片，7007 为其副本。端口 17000–17007 用于总线。客户端使用种子节点建立槽表，并直连槽所有者。

```bash
for port in {7000..7007}; do
  make_node "$port" 'cluster-enabled yes' \
    'cluster-config-file nodes.conf' 'cluster-node-timeout 5000'
done
for port in {7000..7005}; do start_node "$port"; done
```

每个实例在自己的目录写入 `nodes.conf`，其中包括节点 ID 和拓扑。`cluster-node-timeout` 影响故障判断和少数派可继续服务的窗口。

```bash
redis-cli --cluster create \
  127.0.0.1:7000 127.0.0.1:7001 127.0.0.1:7002 \
  127.0.0.1:7003 127.0.0.1:7004 127.0.0.1:7005 --cluster-replicas 1
```

执行建群命令后，工具会列出每个主节点的槽范围，以及副本对应的主节点。看到 `Can I set the above configuration? (type 'yes' to accept):`，先核对六个端口和主从分配，再输入 `yes`。随后检查是否出现 `[OK] All 16384 slots covered.`。槽检查未通过时，先看端口、节点是否已有数据，以及各节点的总线端口（数据端口 + 10000）能否互通。

验证路由时，`CLUSTER KEYSLOT` 应返回 `8000`。如果 7000 不负责这个槽，直接写入示例返回 `MOVED 8000 127.0.0.1:7001`（实际地址由槽表决定）。带 `-c` 的 CLI 会跟随重定向，写入返回 `OK`，从 7002 读回 `paid`。

```bash
redis-cli --cluster check 127.0.0.1:7000
redis-cli -p 7000 CLUSTER KEYSLOT 'order:{42}:detail'
redis-cli -p 7000 SET 'order:{42}:detail' paid
redis-cli -c -p 7000 SET 'order:{42}:detail' paid
redis-cli -c -p 7002 GET 'order:{42}:detail'
```

##### Docker Compose


在这台 Linux 实验机上操作。确认本节端口空闲，在 Bash 中进入独立空目录 `~/redis-labs/compose/cluster`。先整段粘贴下方命令，进入目录并定义函数。函数只在当前 Bash 会话可用，后续命令继续在同一终端执行。目录如果已有实验数据，请另选空目录。

将本节 YAML 保存为当前目录的 `compose.yaml`。可先执行 `docker compose config --quiet` 检查配置，再启动。实验面向常规 Linux Docker Engine。YAML 使用当前 Linux 用户的 UID 和 GID 运行 Redis，这样宿主机和容器可以编辑同一份配置。容器使用宿主机网络，端口直接绑定到本机。

```bash
mkdir -p ~/redis-labs/compose/cluster
cd ~/redis-labs/compose/cluster
export REDIS_LAB_UID="$(id -u)" REDIS_LAB_GID="$(id -g)"

make_node() {
  local port="$1"
  shift
  mkdir -p "$port"
  {
    printf '%s\n' 'bind 127.0.0.1' "port $port" 'dir .' 'appendonly yes'
    printf '%s\n' "$@"
  } > "$port/redis.conf"
}
```

初始节点使用 7000–7005，7006、7007 用于扩容。总线端口为各数据端口加 10000。

```bash
for port in {7000..7007}; do
  make_node "$port" 'cluster-enabled yes' \
    'cluster-config-file nodes.conf' 'cluster-node-timeout 5000'
done
```

```yaml
x-node: &node
  image: redis:7.4
  user: "${REDIS_LAB_UID}:${REDIS_LAB_GID}"
  network_mode: host
  command: ["redis-server", "redis.conf"]
services:
  n7000: { <<: *node, volumes: ["./7000:/data"] }
  n7001: { <<: *node, volumes: ["./7001:/data"] }
  n7002: { <<: *node, volumes: ["./7002:/data"] }
  n7003: { <<: *node, volumes: ["./7003:/data"] }
  n7004: { <<: *node, volumes: ["./7004:/data"] }
  n7005: { <<: *node, volumes: ["./7005:/data"] }
  n7006: { <<: *node, volumes: ["./7006:/data"], profiles: ["scaleout"] }
  n7007: { <<: *node, volumes: ["./7007:/data"], profiles: ["scaleout"] }
```

先创建三主三从，确认 16384 个槽都已覆盖，并从不同入口读写同一个 Key。

```bash
docker compose up -d
docker compose exec n7000 redis-cli --cluster create \
  127.0.0.1:7000 127.0.0.1:7001 127.0.0.1:7002 \
  127.0.0.1:7003 127.0.0.1:7004 127.0.0.1:7005 --cluster-replicas 1
```

执行建群命令后，工具会列出每个主节点的槽范围，以及副本对应的主节点。看到 `Can I set the above configuration? (type 'yes' to accept):`，先核对六个端口和主从分配，再输入 `yes`。随后检查是否出现 `[OK] All 16384 slots covered.`。槽检查未通过时，先看端口、节点是否已有数据，以及各节点的总线端口（数据端口 + 10000）能否互通。

验证路由时，`CLUSTER KEYSLOT` 应返回 `8000`。如果 7000 不负责这个槽，直接写入示例返回 `MOVED 8000 127.0.0.1:7001`（实际地址由槽表决定）。带 `-c` 的 CLI 会跟随重定向，写入返回 `OK`，从 7002 读回 `paid`。

```bash
docker compose exec -T n7000 redis-cli --cluster check 127.0.0.1:7000
docker compose exec -T n7000 redis-cli -p 7000 CLUSTER KEYSLOT 'order:{42}:detail'
docker compose exec -T n7000 redis-cli -p 7000 SET 'order:{42}:detail' paid
docker compose exec -T n7000 redis-cli -c -p 7000 SET 'order:{42}:detail' paid
docker compose exec -T n7002 redis-cli -c -p 7002 GET 'order:{42}:detail'
docker compose exec -T n7000 redis-cli -p 7000 CLUSTER NODES
```

### 7001 停机后谁接管它的槽

如果只看到 7001 的客户端连接报错，其他节点还无法据此决定是否接管。集群需要自己的通信通道。集群总线用于节点间二进制通信，默认端口为数据端口加 10000。节点在心跳中携带部分其他节点的状态，Gossip 让局部观测扩散，也传播槽归属等信息。

如果 7000 连不上 7001，但 7002 仍能连通，7000 暂时只能记录自己的怀疑。超过 `cluster-node-timeout` 未收到响应时，观察者可以标记对方 `PFAIL`。多个主节点交换观测之后，获得足够的、时间上有效的主节点故障报告后进入 `FAIL`，并传播故障结论。

```mermaid
flowchart TD
    X["B 失联"] --> P["A、C 观察超时，记录 PFAIL"]
    P --> G["心跳交换故障报告"]
    G --> F["达到主节点多数，传播 FAIL"]
    F --> E["B 的合格副本请求新 epoch 投票"]
    E --> V["A、C 授权，副本晋升"]
    V --> S["新主宣布接管 B 的槽，包括 8000"]
    S --> J["客户端重连并刷新槽表"]
```

有多个候选时，复制偏移靠前者通常更早发起选举，候选仍须满足复制新鲜度和授权条件。晋升者凭新的配置 epoch 宣布接管原槽。失去持槽主节点多数派时，少数派在超时后无法继续正常提供集群服务。默认 `cluster-require-full-coverage yes` 下，无可用节点负责部分槽也会导致集群拒绝正常请求；设为 `no` 时仍有多数派且有归属的槽可继续服务，缺失槽仍不可用。网络分区和异步复制使已确认写入仍可能丢失。

#### 实验：停止槽 8000 的主节点

在刚完成建群的同一个实验目录执行。先用 `CLUSTER NODES` 找到含槽 8000 的主节点及其副本。以下使用常见布局 7001 为例；如果槽表显示其他端口，应替换停机目标，并选择仍在线的节点作为查询入口。确认副本已同步订单数据，再停主。

**Linux 原生**

```bash
redis-cli -p 7000 CLUSTER NODES
stop_node 7001
redis-cli -p 7000 CLUSTER NODES
# 等待副本接管槽 8000 后继续
redis-cli -c -p 7000 GET 'order:{42}:detail'
start_node 7001
redis-cli -p 7000 CLUSTER NODES
```

**Docker Compose**

```bash
docker compose exec -T n7000 redis-cli -p 7000 CLUSTER NODES
docker compose stop n7001
docker compose exec -T n7000 redis-cli -p 7000 CLUSTER NODES
# 等待副本接管槽 8000 后继续
docker compose exec -T n7000 redis-cli -c -p 7000 GET 'order:{42}:detail'
docker compose start n7001
docker compose exec -T n7000 redis-cli -p 7000 CLUSTER NODES
```

重复查询时，先看到旧主带有 `fail`，随后看到原副本带有 `master` 并接管旧主槽范围。切换完成后 `GET` 应返回 `paid`。旧主恢复后观察它的 `slave` 标记，后面的上游节点 ID 应指向新主。若迟迟看不到晋升，检查是否有可用副本、是否仍有持槽主节点多数派，以及实例的日志。

### 7006 启动后如何分到写入

新启动的 7006 即使已能响应 PING，现有订单还是由原来的主节点处理。添加主节点 D（7006）只建立成员身份，需要再把部分槽迁给它。以槽 8000 从 B 迁往 D 为例。下方实验由工具选择迁移槽，可能迁到其他槽号。

```mermaid
sequenceDiagram
    participant O as 运维工具
    participant B as 源节点 B
    participant D as 目标节点 D
    participant J as 客户端
    O->>D: 将 8000 标为 IMPORTING
    O->>B: 将 8000 标为 MIGRATING
    O->>B: 批量枚举 Key 并迁移至 D
    J->>B: 访问已经迁走的 Key
    B-->>J: ASK 8000 D
    J->>D: ASKING 后在同连接重试
    O->>D: 提交槽归属为 D 并同步到集群
    J->>B: 旧槽表仍指向 B
    B-->>J: MOVED 8000 D
```

迁移期间 B 仍处理留在本地的 Key。访问已经搬走的 Key 时，`ASK` 只让这一次请求改道，客户端要先在目标连接发 `ASKING`。槽归属提交后，`MOVED` 才要求客户端更新长期路由。跨越迁移两端的同槽多 Key 请求也可能暂时收到 `TRYAGAIN`。缩容先用 reshard 搬空待下线主节点的槽，调整副本布局并验证覆盖，再移除节点。槽迁移会消耗网络、主线程时间和目标内存，应分批观察尾延迟和错误率。

#### 实验：增加一组主从并迁槽

先确认旧主已重新加入，且全部槽已覆盖。添加 7006、7007 前后分别比较 `CLUSTER NODES`，看 7006 是否从空节点变成持槽主节点。

在同一个实验目录运行 reshard。依次回答这些提示：

| 提示 | 输入与含义 |
| --- | --- |
| `How many slots do you want to move` | 输入 `100`，表示本次迁 100 个槽。 |
| `What is the receiving node ID?` | 输入 7006 的节点 ID。前面的 `target_id` 保存了它，可用 `printf '%s\n' "$target_id"` 查看。 |
| `Source node #1` | 输入一个当前持槽主节点的 ID，例如 7000 的 ID。也可首次输入 `all`，由工具从多个主节点选择。 |
| 下一条 `Source node` | 只选择一个来源时输入 `done`。如果已经输入 `all`，工具会转入计划预览。 |
| `Do you want to proceed with the proposed reshard plan (yes/no)?` | 查看实际槽列表，确认来源和目标后输入 `yes`。这里选择的是一批槽，未必包含 8000。 |

迁移后再执行槽覆盖检查。7006 起初没有槽，现在应该显示分给它的槽，7007 仍复制 7006。若数据读写或槽检查失败，先看是否存在未完成的迁移、目标内存不足或总线通信故障，再决定是否继续。

**Linux 原生**

扩容前确认稳定且有完整槽覆盖。执行下列命令启动扩容节点并加入集群。

```bash
start_node 7006
start_node 7007
redis-cli --cluster add-node 127.0.0.1:7006 127.0.0.1:7000
target_id="$(redis-cli -p 7006 CLUSTER MYID)"
redis-cli --cluster add-node 127.0.0.1:7007 127.0.0.1:7000 \
  --cluster-slave --cluster-master-id "$target_id"

redis-cli --cluster reshard 127.0.0.1:7000
```

```bash
redis-cli --cluster check 127.0.0.1:7000
redis-cli -p 7006 CLUSTER NODES
```

**Docker Compose**

```bash
docker compose --profile scaleout up -d n7006 n7007
docker compose exec -T n7000 redis-cli --cluster add-node 127.0.0.1:7006 127.0.0.1:7000
target_id="$(docker compose exec -T n7006 redis-cli -p 7006 CLUSTER MYID)"
docker compose exec -T n7000 redis-cli --cluster add-node 127.0.0.1:7007 127.0.0.1:7000 \
  --cluster-slave --cluster-master-id "$target_id"
docker compose exec n7000 redis-cli --cluster reshard 127.0.0.1:7000
```

```bash
docker compose exec -T n7000 redis-cli --cluster check 127.0.0.1:7000
docker compose exec -T n7006 redis-cli -p 7006 CLUSTER NODES
```

迁移前后可以用这张图核对实际变化。7006 加入时是一个空主节点，迁槽后才会处理那 100 个槽中的 Key，7007 复制它的变更。

```mermaid
flowchart LR
    subgraph Before["迁槽前"]
      A["原三个主节点：16384 槽"]
      D["7006：0 槽"] --> DR["7007：副本"]
    end
    subgraph After["迁槽后"]
      A2["原三个主节点：16284 槽"]
      D2["7006：100 槽"] --> DR2["7007：副本"]
    end
    A -->|"迁移 100 个槽"| D2
```

#### 清理

Linux 原生在原命令会话执行 `for port in {7000..7007}; do stop_node "$port"; done`。只在本实验占用这些端口时执行。Compose 在本节目录执行 `docker compose --profile scaleout down`。清理保留数据和节点状态，想重做请另建空目录。

### 结果、局限与小结

Cluster 仅支持 DB 0，槽表以 Key 为路由单位，没有按逻辑库建立独立路由。服务端多 Key 命令、事务以及 Lua 使用的 Key 通常必须同槽，跨槽请求会返回 `CROSSSLOT`。客户端把某些批量操作拆成多次调用时也不具备单次服务端命令的原子性。脚本访问的 Key 应显式作为 `KEYS` 传入，按业务原子操作设计同槽键。

## Redis 高可用架构选型

| 维度 | 单机 | 主从 | 主从 + Keepalived | Sentinel | Cluster |
| --- | --- | --- | --- | --- | --- |
| 架构复杂度 | 单进程 | 一写多副本 | 增加 VRRP 与角色编排 | 增加 Sentinel 控制面 | 分片、总线、拓扑收敛 |
| 复制 | 无 | 异步 | 异步 | 异步 | 分片内异步 |
| 自动故障转移 | 无 | 手动 | VIP 原生，晋升另行编排 | 支持 | 按分片支持 |
| 分片 | 无 | 无 | 无 | 无 | 16384 槽 |
| 读写分离 | 无 | 应用选择副本 | 写走 VIP，读另行配置 | 客户端可选副本 | 客户端可按分片选副本 |
| 一致性 | 单实例按执行顺序可见 | 副本可能滞后 | 副本可能滞后，依赖隔离 | 副本可能滞后 | 以分片为边界，副本可能滞后 |
| 数据丢失风险 | 取决于持久化与备份 | 提升落后副本可能丢写 | 同左，双写可放大损失 | 异步切换可能丢写 | 异步切换按分片发生 |
| 网络分区 | 入口不可达 | 手动晋升需隔离旧主 | 双 VIP 与双主需外部防护 | 多数派授权，孤立旧主仍有写入窗口 | 多数派与超时限制少数派写入 |
| 扩容 | 垂直 | 垂直和增加读副本 | 垂直和增加读副本 | 垂直和增加读副本 | 迁槽后水平分摊 |
| 多逻辑库 | 支持 | 支持 | 支持 | 支持 | 仅 DB 0 |
| 客户端 | 固定地址 | 主地址及可选读副本 | 固定 VIP | Sentinel 种子及组名 | Cluster 种子和槽路由 |
| 代码改造 | 低 | 读写分离需配置 | 较低，需验证重连 | 通常主要改连接和重试 | 检查 Key、DB、事务和脚本 |
| 运维成本 | 低 | 复制与备份 | 网络与切换编排 | 监控 quorum、延迟及切换 | 额外处理迁槽、热点和拓扑 |
| 适用场景 | 可重建缓存、开发 | 读多或能人工接管 | 固定 IP 的旧应用 | 单主容量足够且需自动恢复 | 单主容量或写吞吐不足 |

可重建的低流量缓存可以从单机起步。能接受人工恢复、主要缺读容量时，可先用主从。旧应用依赖固定 IP 且网络允许 VIP 时，可采用 Keepalived，并为隔离和晋升制定运行手册。业务需要自动恢复且单主有余量时，Sentinel 保留原有多 Key 和逻辑库用法。只有容量或写入需要分布到多机时才引入 Cluster，并先评估热点和脚本拆分成本。生产上按故障域放置节点，定期演练，监控应用恢复时间、复制延迟、持久化失败和客户端重定向错误。

## Java 客户端适配与常见异常

以下示例以 **Spring Boot 3.3.0** 为例，使用 `spring-boot-starter-data-redis` 和其默认 Lettuce。三个配置分别启用，地址对应后文实验。静态主从写入使用主地址，Keepalived 使用 VIP。读取副本需明确配置驱动读策略及读后写一致性要求。

```properties
# 单机 application-standalone.properties
spring.data.redis.host=127.0.0.1
spring.data.redis.port=6379
```

```properties
# Sentinel application-sentinel.properties
spring.data.redis.sentinel.master=shop
spring.data.redis.sentinel.nodes=127.0.0.1:26379,127.0.0.1:26380,127.0.0.1:26381
```

```properties
# Cluster application-cluster.properties
spring.data.redis.cluster.nodes=127.0.0.1:7000,127.0.0.1:7001,127.0.0.1:7002
spring.data.redis.cluster.max-redirects=5
spring.data.redis.lettuce.cluster.refresh.adaptive=true
spring.data.redis.lettuce.cluster.refresh.period=30s
```

| 驱动示例版本 | 直连、静态主从或 VIP | Sentinel | Cluster |
| --- | --- | --- | --- |
| Lettuce 6.3.x | `RedisClient` 直连写入口；可显式配置 `MasterReplica` 与 `ReadFrom` | 通过 `RedisURI.Builder.sentinel` 配置种子与组名 | `RedisClusterClient.create`，配置自适应及周期拓扑刷新 |
| Jedis 5.1.x | `JedisPool` 指向写入口，读副本另设连接池 | `JedisSentinelPool` 传入组名和 Sentinel 地址集合 | `JedisCluster` 传入种子节点集合 |
| Redisson 3.30.x | `useSingleServer()` 直连或接 VIP；`useMasterSlaveServers()` 配置静态地址 | `useSentinelServers().setMasterName("shop").addSentinelAddress(...)` | `useClusterServers().addNodeAddress(...)`，地址格式为 `redis://host:port` |

Spring Boot 选择 Jedis 时加入 Jedis 依赖并设置 `spring.data.redis.client-type=jedis`；Lettuce 刷新参数仅适用于 Lettuce。Redisson 建立独立客户端时使用它自己的配置 API。认证需区分 Redis 数据节点和 Sentinel endpoint，启用 TLS 时还要验证两类连接的证书和地址匹配。

Sentinel 驱动向哨兵询问组名对应的主地址，切换时应丢弃旧连接并重建池中的写连接。Cluster 驱动维护槽到节点的映射，处理 MOVED、ASK 和拓扑变化。仅替换单机连接地址会保留单节点客户端行为，无法正确处理这些重定向。迁移前检查 DB 0、同槽约束、热点、各节点通告地址可达性、SSL 证书、连接池容量、超时和重试，并在预发布演练切换及迁槽。

| 现象 | 成因及处理 |
| --- | --- |
| `SELECT` 失败 | 集群仅提供 DB 0。迁移前把库号隔离改成命名空间或独立实例。 |
| `MOVED` | 槽归属变化或客户端发错节点。启用集群客户端并检查拓扑地址。 |
| `ASK` | 正在迁槽。由集群驱动在目标连接发 `ASKING` 后重试当前请求。 |
| `READONLY` | 写入到了副本，常见于旧连接或晋升前的 VIP。确认角色与入口，刷新连接。 |
| `CROSSSLOT` | 一次操作涉及多个槽。重设 Key 标签或拆请求并重新设计一致性。 |
| `CLUSTERDOWN` | 检查主节点多数、槽覆盖、总线互通及通告地址。 |

分布式锁在异步切换中可能因未复制的锁 Key 丢失而出现两个持有者。对必须排他保护的下游操作，应由下游校验单调 fencing token 或使用满足一致性要求的协调机制。普通 Pub/Sub 在重连期间可能丢消息，应用需要重订阅，可靠消费需另外设计持久化与确认。Redis 7 的分片 Pub/Sub 应使用支持对应命令的客户端。Lua 脚本缓存可能在新主上缺失，客户端要按 `NOSCRIPT` 重新加载；脚本涉及多个 Key 时遵循同槽约束。写入超时可能发生在 Redis 已执行之后，应用对非幂等命令需要业务去重。

## 实验命令说明

### 创建、启动和停止实例

| 命令 | 作用与结果 |
| --- | --- |
| `make_node 6381 'replicaof 127.0.0.1 6380'` | 本文定义的 Bash 函数。创建 `6381/redis.conf` 并写入监听端口、数据目录、AOF 和复制配置。它只生成文件。重复执行会覆盖配置，所以只用于初始化空目录。 |
| `start_node 6381` | 进入 6381 的数据目录，调用 `redis-server redis.conf` 在后台启动。配置里的 `dir .` 指该实例的当前目录。启动失败时看同目录的 `redis.log`。 |
| `start_sentinel 26380` | 用该目录的 `sentinel.conf` 启动 Sentinel。底层的 `--sentinel` 让 `redis-server` 以哨兵模式运行。 |
| `redis-cli -p 6380`、`stop_node 6380` | `-p` 指定要连接的端口。后者是本文的辅助函数，向 6380 发送 `SHUTDOWN` 做正常关机。该步骤用于观察进程不可用和恢复。 |
| `kill -STOP PID`、`kill -CONT PID` | 暂停和继续指定副本进程，模拟复制连接长时间没有进展。PID 来自该副本的 `INFO server`，执行前核对端口与进程。暂停结束记得恢复进程。 |

### Docker Compose 命令

| 命令 | 作用与结果 |
| --- | --- |
| `docker compose up -d` | 读取当前实验目录的 `compose.yaml`，创建或启动服务。`-d` 让它在后台运行。随后用 `docker compose ps` 看容器状态，再用 Redis 命令验证应用层是否就绪。 |
| `docker compose exec -T replica redis-cli -p 6381 INFO replication` | 在运行中的 `replica` 容器内调用 `redis-cli`。前一个 `replica` 是 Compose 服务名，`6381` 是 Redis 端口。`-T` 关闭伪终端，适合脚本和捕获输出。集群建群与 reshard 需要交互确认，因此示例保留终端。 |
| `docker compose stop a s1`、`docker compose start a s1` | 停止或恢复两个已创建的服务。容器配置和宿主机的数据目录会继续用于恢复实验。 |
| `docker compose logs s2 s3` | 查看两个 Sentinel 服务的日志，通常从下线判定、选举和切换事件定位阻塞步骤。 |
| `docker compose --profile scaleout up -d n7006 n7007` | 启动扩容用的两个 Redis 容器。`scaleout` 是 Compose profile，容器启动后还要通过 `--cluster add-node` 加入集群。 |
| `docker compose down` | 清理当前实验项目的容器及 Compose 创建的网络。绑定到宿主机的配置和数据文件保留。Cluster 已启用扩容 profile 时，用 `docker compose --profile scaleout down` 一并清理扩容服务。 |

### 验证复制与故障切换

| 命令 | 作用与结果 |
| --- | --- |
| `SET order:{42}:detail pending`、`GET order:{42}:detail`、`PING` | 写入、读取测试键，以及检查实例能否响应。异步复制下，副本可能在写入后短暂读不到值。`PONG` 只能确认有响应，验证可写还需要检查角色并尝试写入。 |
| `INFO replication`、`ROLE` | 查看实例当前角色、复制上游、复制进度和链路状态。从副本看到 `master_link_status:up` 表示复制连接已建立。用 `ROLE` 快速核对晋升结果。 |
| `INFO stats \| rg 'sync_(full\|partial)'` | 从主节点统计中筛出全量与部分同步计数。对比断线前后，`sync_partial_ok` 增长表示发生了部分重同步。 |
| `REPLICAOF NO ONE`、`CONFIG REWRITE` | 第一条在副本执行，将它提升为主节点。第二条把当前配置写回可写的启动配置文件，防止重启后恢复成旧角色。实验先让旧主停止，再执行晋升。 |
| `printf '\nreplicaof 127.0.0.1 6381\n' >> 6380/redis.conf` | 将 6381 写成旧主 6380 的新复制上游。命令只编辑文件，在停止的旧主重新启动后生效。 |
| `SENTINEL CKQUORUM shop`、`SENTINEL SENTINELS shop`、`SENTINEL REPLICAS shop` | 在 Sentinel 端口执行，分别检查 quorum 与授权多数派是否可用、列出发现的其他 Sentinel、列出已知副本。`shop` 是监控组名。 |
| `SENTINEL GET-MASTER-ADDR-BY-NAME shop` | 查询 Sentinel 当前认定的主节点地址。切换期间可以重复查询，返回 6391 后再用 `ROLE` 和写入命令确认新主可用。 |

### 集群路由与扩容

| 命令 | 作用与结果 |
| --- | --- |
| `redis-cli --cluster create … --cluster-replicas 1` | 将空实例组成集群，分配 16384 个槽，并计划为每个主节点配一个副本。确认前先核对工具打印的主从配对和槽分布。 |
| `CLUSTER KEYSLOT 'order:{42}:detail'`、`redis-cli -c -p 7000 GET …` | 前者计算 Key 的槽号，示例为 8000。后者让 CLI 跟随集群重定向。省略 `-c` 可观察错误入口返回的 `MOVED`。 |
| `CLUSTER NODES`、`redis-cli --cluster check 127.0.0.1:7000` | 前者从一个节点查看成员 ID、主从关系、故障标记和槽归属。后者检查槽覆盖和集群一致性，可在扩容或故障恢复后执行。 |
| `CLUSTER MYID`、`target_id="$(…)"` | 从目标 Redis 读取节点 ID，并由 Bash 把命令输出存到变量。后续添加副本和迁槽使用的是节点 ID，重做实验时应重新查询。 |
| `--cluster add-node`、`--cluster-slave --cluster-master-id "$target_id"` | 把新实例加入现有集群。带后两个参数时，新实例作为指定主节点的副本加入。新增主节点加入时通常没有槽。 |
| `--cluster reshard`、`--cluster del-node` | 前者把指定数量的槽和其中的 Key 移到目标节点。后者用节点 ID 移除成员。缩容先迁走被移除主节点负责的槽并检查覆盖，再移除节点。 |

## 官方资料

- [Redis 持久化](https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/)
- [Redis 复制](https://redis.io/docs/latest/operate/oss_and_stack/management/replication/)
- [Redis Sentinel](https://redis.io/docs/latest/operate/oss_and_stack/management/sentinel/)
- [Sentinel 客户端发现规范](https://redis.io/docs/latest/develop/reference/sentinel-clients/)
- [Redis Cluster 规范](https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/)
- [Redis Cluster 部署与扩缩容](https://redis.io/docs/latest/operate/oss_and_stack/management/scaling/)
- [Keepalived 配置说明](https://keepalived.org/documentation/user-guide/configuration-synopsis/)
- [Docker Host 网络](https://docs.docker.com/engine/network/drivers/host/)
- [Spring Boot 3.3.0 Redis 配置属性源码](https://github.com/spring-projects/spring-boot/blob/v3.3.0/spring-boot-project/spring-boot-autoconfigure/src/main/java/org/springframework/boot/autoconfigure/data/redis/RedisProperties.java)
- [Lettuce 高可用与分片](https://redis.github.io/lettuce/ha-sharding/)
- [Jedis 5.1.5 API](https://javadoc.io/doc/redis.clients/jedis/5.1.5/index.html)
- [Redisson 配置](https://redisson.pro/docs/configuration/)
- [Redis 7.4 CLI 建群与迁槽交互实现](https://github.com/redis/redis/blob/7.4/src/redis-cli.c)
