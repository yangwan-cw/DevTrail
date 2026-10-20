---
title: Docker 部署 RabbitMQ 集群
icon: container
---

# Docker 部署 RabbitMQ 集群

这篇文章介绍 RabbitMQ 的三种 Docker 安装方式：**单容器单实例、单机三容器三实例、三台机器各一个容器实例**。先根据用途选择部署方式，再完成安装、队列声明、消息验证与故障演练。

对于后两种集群部署，完成后需要验证三件事：三个节点属于同一集群；业务队列确实有三个副本；任意一个副本故障后，剩余多数派能继续提供服务。仅看到三个容器处于 `running` 状态，不能说明消息已经实现高可用。

:::tip 示例范围

本文面向 RabbitMQ 4.x，新建演练环境使用 `rabbitmq:4.3.6-management`，不使用已经移除的经典镜像队列。版本标签核对日期：2026-10-19。实际项目应选择经过兼容性验证的补丁版本，严格复现时进一步固定镜像 digest。

所有部署命令针对一套**全新的实验环境**。一台宿主机上的三个容器可以演练节点故障，不能抵御整台宿主机宕机。生产环境需要把副本分布到独立服务器或故障域。

:::

## 三种部署方式怎样选择

| 方式 | 宿主机与实例数 | 是否组成集群 | 能验证或解决的问题 | 主要限制 |
| --- | --- | --- | --- | --- |
| 单容器单实例 | 一台机器，一个容器、一个 RabbitMQ 节点 | 否 | 开发收发、交换机路由、持久化重启恢复 | 节点停机即停止服务，没有跨节点副本 |
| 单机三容器 | 一台机器，三个容器、三个 RabbitMQ 节点 | 是 | 集群管理、三副本队列、单节点故障与选主 | 三个副本共用宿主机，不能抵御宿主机故障 |
| 三机各一实例 | 三台机器，每台一个容器、一个 RabbitMQ 节点 | 是 | 在三副本健康且分布合理时，容忍一台机器故障 | 需要稳定内网、节点互相解析、独立存储及运维保障 |

这里的“实例”指 RabbitMQ 节点。本文不在一个容器中启动三个 RabbitMQ 进程；三个实例使用三个独立容器，更容易分别管理网络、数据和生命周期。

**三套安装方案是可选择的路径，不需要依次执行。** 单容器与单机三容器示例都占用宿主机 `5672`、`15672`，不要在同一机器上不改端口就同时启动。不同方案使用不同目录和 Compose 项目名，数据卷互相独立。

- 只想快速体验收发，使用“单容器单实例”。
- 想学习 HA 和模拟节点故障，使用“单机三个容器”。
- 要把节点分散到独立 Linux 服务器，使用“三台机器各一个实例”。

## 先分清集群、复制和客户端恢复

RabbitMQ 的高可用包含不同层次，不能只靠一个“集群开关”完成：

| 层次 | 需要解决的问题 | 本文采用的方式 |
| --- | --- | --- |
| 节点与元数据 | 多个节点如何组成同一个逻辑系统 | RabbitMQ Cluster |
| 队列消息 | 节点宕机后，其他节点是否还有可用消息副本 | Quorum Queue，多数派复制 |
| 客户端连接 | 已连接的节点宕机后，应用如何重新接入 | 多地址连接、连接恢复、重新订阅 |
| 业务处理 | 重试和重复投递是否造成重复扣款等问题 | Publisher Confirm、手动 ACK、业务幂等 |
| 基础设施 | 整台宿主机或机房失效怎么办 | 分散故障域，按需求设计跨集群灾备 |

从故障恢复的角度看，这套设计重点解决两层问题：

**第一层：连接高可用。** 当 RabbitMQ-1 宕机，客户端原来的 TCP 连接不能直接迁移到其他节点，而是需要检测断连并重新建立连接。本文使用客户端多地址列表选择可用节点；如果另行部署 TCP 负载均衡器，则由负载均衡器根据健康检查把新连接导向可用节点。连接建立后，再由客户端或应用框架按其恢复机制重建通道、恢复必要的拓扑与消费者。负载均衡器本身不会恢复 AMQP 通道，也不会补发未确认消息。

**第二层：队列高可用。** 当某个 Quorum Queue 的 Leader 宕机，只要该队列仍有多数派成员在线且能够互相通信，Raft 就可以选举新的 Leader，使队列恢复服务。客户端连接节点与队列 Leader 可能不是同一个节点，因此连接恢复与队列选主是两个独立过程，需要分别验证。

自动重连、拓扑恢复、消息重试、生产者确认和消费者 ACK 都需要按客户端与业务要求正确配置。集群不会自动保证所有业务操作恰好执行一次；确认状态不明时的重发，以及业务处理成功但 ACK 尚未送达时的再次投递，都可能产生重复，仍需业务幂等与对账。

本文 Compose 文件没有部署负载均衡器，多地址客户端接入见[地址列表与连接恢复](#地址列表与连接恢复)。生产环境若选择统一负载均衡入口，还需保证入口自身的高可用，避免引入新的单点。

### 常见方案怎样选择

| 方案 | 高可用能力 | 消息副本 | 适用范围 |
| --- | --- | --- | --- |
| 单节点 + 持久化 | 重启后可恢复持久化数据，但没有节点级容灾 | 无跨节点副本 | 本地开发、可接受停机的场景 |
| 普通集群 + Classic Queue | 节点共享逻辑集群，但该队列宿主节点故障时可能不可用 | Classic Queue 不自动复制消息 | 不需要队列复制的业务 |
| Classic Mirrored Queue | 旧版主从镜像机制 | 有 | 仅用于理解历史架构，4.0 起已移除 |
| Quorum Queue | 通过 Raft 实现队列复制与 Leader 选举 | 有 | 订单、任务等需要可靠投递的持久队列 |
| Stream | 复制型、追加式消息日志，支持按偏移量重复读取 | 有 | 事件流、回放、多个独立消费进度 |
| Federation / Shovel | 在集群之间异步转发消息 | 取决于两端队列和转发配置 | 跨网络分发、跨集群集成与灾备链路 |

Quorum Queue 是需要复制型高可用队列时的默认选择；Stream 的消费和保留模型不同，不能当成普通工作队列的无差别替代品。Federation / Shovel 不会把两个集群变成同一个 Raft 复制组，跨机房设计还要明确消息积压、重复、延迟和切换流程。[Quorum Queue 官方说明](https://www.rabbitmq.com/docs/quorum-queues)、[Stream](https://www.rabbitmq.com/docs/4.1/streams)、[Federation](https://www.rabbitmq.com/docs/4.1/federation)、[Shovel](https://www.rabbitmq.com/docs/4.1/shovel)。

### 普通集群为什么不等于消息高可用

交换机、队列定义、用户、虚拟主机和绑定等属于集群元数据；队列中的消息是否复制，由队列类型及其副本配置决定。

假设 `orders.classic` 是位于节点 1 的 Classic Queue：客户端即使连接节点 2，也不代表消息会在节点 2 保存一份。节点 2 可以把相关操作转交给实际队列所在节点；节点 1 故障时，仅切换连接地址不能让该队列恢复服务。

还要分清两种 Leader：**每个 Quorum Queue 各有自己的 Leader**，不是整个 RabbitMQ 集群只有一个“总主节点”。`rabbitmq1` 在本文中只是初始组集群的种子节点，正常组建完成后，它的故障不会让其余节点自动失去集群身份。[集群机制](https://www.rabbitmq.com/docs/clustering)。

### 三副本为什么只能容忍一个副本故障

以 `ha.order.created` 为例：

```text
生产者 → 任意可连接的集群节点 → 该队列的 Leader
                                  │
                                  ├── Follower：副本 2
                                  └── Follower：副本 3

消费者通过集群节点访问队列；Leader 故障后，由剩余多数派选举新 Leader。
```

队列需要的多数派数量为 `floor(N / 2) + 1`，其中 `N` 是**该队列的副本数**，不是集群总节点数。

| 队列副本数 | 需要在线的多数派 | 最多可同时容忍的副本故障数 |
| --- | --- | --- |
| 1 | 1 | 0 |
| 2 | 2 | 0 |
| 3 | 2 | 1 |
| 4 | 3 | 1 |
| 5 | 3 | 2 |

三副本队列在一个副本故障后仍有两个在线成员，具备继续选主和处理操作的条件；两个副本故障后只剩一个，失去多数派，不能继续正常工作。故障检测与选举存在时间窗口，所以这里的高可用不是“所有请求都零延迟、零失败”。

即使集群有五个节点，某队列只有三个副本，也只能按该复制组的成员计算容错能力。创建和扩容后都要查看实际成员，不要根据容器数量推断副本数。

## 单容器单实例：快速安装与收发入门

### 准备目录和账号

本方案适用于 Linux Docker Engine 或 Docker Desktop。确认 `docker version` 与 `docker compose version` 正常后，在独立目录执行：

```bash
mkdir -p rabbitmq-single
cd rabbitmq-single
umask 077
cat > .env <<EOF_SINGLE
RABBITMQ_IMAGE=rabbitmq:4.3.6-management
RABBITMQ_USER=admin
RABBITMQ_PASSWORD=$(openssl rand -hex 24)
EOF_SINGLE
```

### 创建单实例 Compose 文件

创建 `compose.yaml`：

```yaml
name: devtrail-rabbitmq-single

services:
  rabbitmq:
    image: ${RABBITMQ_IMAGE:?set image in .env}
    hostname: rabbitmq-single
    restart: unless-stopped
    stop_grace_period: 60s
    environment:
      RABBITMQ_NODENAME: rabbit@rabbitmq-single
      RABBITMQ_DEFAULT_USER: ${RABBITMQ_USER:?set user in .env}
      RABBITMQ_DEFAULT_PASS: ${RABBITMQ_PASSWORD:?set password in .env}
    ports:
      - "127.0.0.1:5672:5672"
      - "127.0.0.1:15672:15672"
    volumes:
      - rabbitmq-single-data:/var/lib/rabbitmq
    healthcheck:
      test: ["CMD", "rabbitmq-diagnostics", "-q", "check_running"]
      interval: 10s
      timeout: 10s
      retries: 20
      start_period: 30s

volumes:
  rabbitmq-single-data:
```

单实例不需要集群节点发现配置，也不需要人为分发集群 Cookie。镜像会初始化本地 Cookie，供节点和容器内 CLI 使用；以后若要加入集群，应制定单独的节点与数据迁移方案。

### 启动、登录与验证

```bash
docker compose config --quiet
docker compose pull
docker compose up -d --wait --wait-timeout 300
docker compose ps
docker compose exec rabbitmq rabbitmqctl status
docker compose exec rabbitmq rabbitmqctl cluster_status
```

打开 `http://127.0.0.1:15672`，用 `.env` 中的账号密码登录。此时 `Running Nodes` 只有 `rabbit@rabbitmq-single`，这是正常结果。

学习普通队列时，可在管理界面创建 `demo.single`，类型选 `Classic`、`Durable` 选 `true`，然后发布和获取测试消息。若要验证重启恢复，应发布持久化消息、暂时不消费，再执行：

```bash
docker compose restart rabbitmq
docker compose ps
docker compose exec rabbitmq rabbitmqctl list_queues -p / name type messages
```

等节点恢复后检查消息是否仍在。这个实验验证的是持久化与重启恢复，不是故障切换；节点重启期间仍然不可用。即使在单节点上创建 Quorum Queue，也只有一个可用副本，不能凭队列类型获得跨机器容错能力。

单实例的服务名是 `rabbitmq`，其余管理命令应使用 `docker compose exec rabbitmq ...`。需要远程访问时，参照后文“远程服务器如何访问”，优先使用 SSH 转发。

## 单机三个容器：搭建三实例集群

这套方案在一台宿主机上运行三个独立 RabbitMQ 容器，每个容器一个节点、一份独立数据。它可以演练组集群、复制和选主，但宿主机故障会同时影响三个节点。

### 部署规划与前置条件

#### 环境要求

- Docker Engine 和支持 `docker compose` 的 Compose 插件。
- 可拉取 RabbitMQ 官方镜像，宿主机有足够的内存和磁盘空间。
- 本例三个容器使用同一 Docker 网络，节点之间可以解析彼此的 hostname。
- 宿主机的 `5672`～`5674`、`15672`～`15674` 端口未被其他服务占用。

```bash
docker version
docker compose version
```

#### 节点与端口

| Compose 服务 | 容器 hostname | RabbitMQ 节点名 | 宿主机 AMQP 端口 | 宿主机管理端口 |
| --- | --- | --- | --- | --- |
| `rabbitmq1` | `rabbitmq1` | `rabbit@rabbitmq1` | `5672` | `15672` |
| `rabbitmq2` | `rabbitmq2` | `rabbit@rabbitmq2` | `5673` | `15673` |
| `rabbitmq3` | `rabbitmq3` | `rabbit@rabbitmq3` | `5674` | `15674` |

**容器内部的 AMQP 端口都是 `5672`。** 宿主机应用访问 `127.0.0.1:5673`，Docker 将请求转发到 `rabbitmq2:5672`；同一 Docker 网络中的应用应直接访问 `rabbitmq2:5672`，而不是 `rabbitmq2:5673`。

节点间还会用到 EPMD 的 `4369` 和 Erlang 分布式通信的 `25672`。本例在 Docker 网络内部通信，不需要把这些端口发布到宿主机。多宿主机部署则需要按网络规划放通节点互访，并保持节点名可解析，不能直接照搬单机 bridge 网络。[网络与端口说明](https://www.rabbitmq.com/docs/networking)。

### 准备配置文件

使用下面的目录结构；数据由 Docker named volume 保存，不需要手工猜测容器内用户的 UID：

```text
rabbitmq-cluster/
├── .env
├── rabbitmq.conf
└── compose.yaml
```

```bash
mkdir -p rabbitmq-cluster
cd rabbitmq-cluster
```

#### 生成环境变量

下面的命令生成实验环境的密码与 Erlang Cookie。需要本机有 `openssl`，Linux 和 macOS 都可使用：

```bash
umask 077
cat > .env <<EOF_ENV
RABBITMQ_IMAGE=rabbitmq:4.3.6-management
RABBITMQ_USER=admin
RABBITMQ_PASSWORD=$(openssl rand -hex 24)
RABBITMQ_ERLANG_COOKIE=$(openssl rand -hex 32)
RABBITMQ_BIND_IP=127.0.0.1
EOF_ENV
```

这些值的用途不同：

| 变量 | 用途 |
| --- | --- |
| `RABBITMQ_USER` / `RABBITMQ_PASSWORD` | 管理界面与应用认证，本例仅为实验共用账号 |
| `RABBITMQ_ERLANG_COOKIE` | RabbitMQ 节点与 CLI 的 Erlang 通信认证，所有节点必须一致 |
| `RABBITMQ_BIND_IP` | 宿主机发布端口绑定的地址，默认只允许本机访问 |
| `RABBITMQ_IMAGE` | 三个节点使用相同的镜像版本 |

不要把 `.env` 提交到代码仓库。生产环境应使用独立业务用户和密钥管理机制。**不要把 Erlang Cookie 当成 AMQP 登录密码。**

本例没有额外创建 `.erlang.cookie` 文件，因为 Cookie 已通过容器环境变量提供；创建一个没有挂载进容器的同名文件不会改变节点配置。

#### 配置静态节点发现

创建 `rabbitmq.conf`：

```ini
cluster_formation.peer_discovery_backend = classic_config
cluster_formation.classic_config.nodes.1 = rabbit@rabbitmq1
cluster_formation.classic_config.nodes.2 = rabbit@rabbitmq2
cluster_formation.classic_config.nodes.3 = rabbit@rabbitmq3
```

`classic_config` 是节点发现后端的名字，**与 Classic Queue 无关**；使用它组建的集群仍然可以创建 Quorum Queue。

静态节点发现适合本例固定的三节点。本文让节点 1 先就绪，节点 2、3 再启动并发现它，从而在空数据目录下形成同一集群。发现机制主要用于首次启动，已经保存的集群身份不会因为修改这份文件就自动重置。现有集群迁移应另行制定方案，不要通过 `reset` 或删卷强行套用本例。[节点发现配置](https://www.rabbitmq.com/docs/4.1/cluster-formation)。

#### 编写 Compose 文件

创建 `compose.yaml`：

```yaml
name: devtrail-rabbitmq-ha

x-rabbitmq-env: &rabbitmq-env
  RABBITMQ_ERLANG_COOKIE: ${RABBITMQ_ERLANG_COOKIE:?set cookie in .env}
  RABBITMQ_DEFAULT_USER: ${RABBITMQ_USER:?set user in .env}
  RABBITMQ_DEFAULT_PASS: ${RABBITMQ_PASSWORD:?set password in .env}

x-rabbitmq-common: &rabbitmq-common
  image: ${RABBITMQ_IMAGE:?set image in .env}
  restart: unless-stopped
  stop_grace_period: 60s
  networks:
    - rabbitmq-net
  healthcheck:
    test: ["CMD", "rabbitmq-diagnostics", "-q", "check_running"]
    interval: 10s
    timeout: 10s
    retries: 20
    start_period: 30s

services:
  rabbitmq1:
    <<: *rabbitmq-common
    hostname: rabbitmq1
    environment:
      <<: *rabbitmq-env
      RABBITMQ_NODENAME: rabbit@rabbitmq1
    ports:
      - "${RABBITMQ_BIND_IP:-127.0.0.1}:5672:5672"
      - "${RABBITMQ_BIND_IP:-127.0.0.1}:15672:15672"
    volumes:
      - rabbitmq1-data:/var/lib/rabbitmq
      - ./rabbitmq.conf:/etc/rabbitmq/rabbitmq.conf:ro

  rabbitmq2:
    <<: *rabbitmq-common
    hostname: rabbitmq2
    environment:
      <<: *rabbitmq-env
      RABBITMQ_NODENAME: rabbit@rabbitmq2
    depends_on:
      rabbitmq1:
        condition: service_healthy
    ports:
      - "${RABBITMQ_BIND_IP:-127.0.0.1}:5673:5672"
      - "${RABBITMQ_BIND_IP:-127.0.0.1}:15673:15672"
    volumes:
      - rabbitmq2-data:/var/lib/rabbitmq
      - ./rabbitmq.conf:/etc/rabbitmq/rabbitmq.conf:ro

  rabbitmq3:
    <<: *rabbitmq-common
    hostname: rabbitmq3
    environment:
      <<: *rabbitmq-env
      RABBITMQ_NODENAME: rabbit@rabbitmq3
    depends_on:
      rabbitmq1:
        condition: service_healthy
    ports:
      - "${RABBITMQ_BIND_IP:-127.0.0.1}:5674:5672"
      - "${RABBITMQ_BIND_IP:-127.0.0.1}:15674:15672"
    volumes:
      - rabbitmq3-data:/var/lib/rabbitmq
      - ./rabbitmq.conf:/etc/rabbitmq/rabbitmq.conf:ro

networks:
  rabbitmq-net:
    driver: bridge

volumes:
  rabbitmq1-data:
  rabbitmq2-data:
  rabbitmq3-data:
```

关键配置可以这样理解：

- `hostname` 和 `RABBITMQ_NODENAME` 固定节点身份，保留数据卷重启时不要随意改名。
- 每个节点使用独立数据卷；不要让多个节点共享同一个 `/var/lib/rabbitmq`。
- `management` 镜像提供管理插件，但不会自动创建业务交换机、绑定或复制队列。
- `depends_on: service_healthy` 控制本例的首次启动顺序；它不是运行期间的故障切换控制器。
- `check_running` 只检查本节点 RabbitMQ 应用状态；集群成员、副本和端到端收发仍需单独验证。
- `RABBITMQ_DEFAULT_USER/PASS` 用于空数据库初始化；保留旧数据卷时，修改 `.env` 不会自动修改已有用户密码。

官方镜像及标签参考：[RabbitMQ Docker Official Image](https://hub.docker.com/_/rabbitmq)。

### 启动并验证集群成员

先检查 Compose 配置，然后启动：

```bash
docker compose config --quiet
docker compose pull
docker compose up -d --wait --wait-timeout 300
docker compose ps
```

不要为了查看配置而随意把完整的 `docker compose config` 输出粘贴到日志或群聊，它可能包含已展开的密码与 Cookie。`--quiet` 只做校验。

查看启动日志与集群状态：

```bash
docker compose logs --tail=100 rabbitmq1 rabbitmq2 rabbitmq3
docker compose exec rabbitmq1 rabbitmqctl cluster_status
```

重点检查 `Running Nodes`，应该包含：

```text
rabbit@rabbitmq1
rabbit@rabbitmq2
rabbit@rabbitmq3
```

仅在成员列表中看到三个名字还不够：如果其中两个节点不在 `Running Nodes` 中，不能据此认为三个节点都健康。还应检查是否存在网络分区和资源告警。

本机管理界面：

```text
http://127.0.0.1:15672
http://127.0.0.1:15673
http://127.0.0.1:15674
```

使用 `.env` 中的 `admin` 与生成的密码登录。三个地址对应同一集群的不同管理节点，不是三套独立管理数据。

#### 远程服务器如何访问

默认绑定 `127.0.0.1`，你在笔记本上访问“服务器 IP:15672”会失败，这是绑定地址的预期行为。可以通过 SSH 转发访问：

```bash
ssh -L 15672:127.0.0.1:15672 user@服务器IP
```

然后在笔记本打开 `http://127.0.0.1:15672`。如果需要局域网应用直接连接，将 `.env` 的 `RABBITMQ_BIND_IP` 改为宿主机对应的内网 IP，再执行 `docker compose up -d` 应用端口配置；同时按需配置防火墙。生产网络应使用 TLS 和访问控制，管理端口与 Erlang 节点通信端口不应直接暴露到公网。

## 三台机器各一个实例：跨宿主机部署

### 网络规划与前置条件

本方案在**三台独立 Linux 服务器**上各运行一个 RabbitMQ 容器，使用 Docker Engine 的 `host` 网络。容器直接使用宿主机网络栈，不再依赖只存在于一台宿主机上的 Docker bridge 网络，也不设置 `ports` 映射。[Docker host 网络说明](https://docs.docker.com/engine/network/drivers/host/)。

本节按 Linux 服务器编写，不直接套用到未配置 host 网络支持的 Docker Desktop。下面 IP 是示例地址，部署前替换为真实、稳定且互通的内网 IP：

| 机器 | 内网 IP | 容器节点身份 | AMQP 地址 | 管理地址 |
| --- | --- | --- | --- | --- |
| 机器 A | `192.168.3.61` | `rabbit@rabbitmq1` | `192.168.3.61:5672` | `192.168.3.61:15672` |
| 机器 B | `192.168.3.62` | `rabbit@rabbitmq2` | `192.168.3.62:5672` | `192.168.3.62:15672` |
| 机器 C | `192.168.3.63` | `rabbit@rabbitmq3` | `192.168.3.63:5672` | `192.168.3.63:15672` |

每台机器的端口都可以相同，因为 IP 不同。三台机器均需安装 Docker Engine、Compose 插件，并确认以下条件：

- 三台机器使用相同 RabbitMQ 镜像版本和 Erlang Cookie，节点名各不相同。
- 三台机器之间双向放通 TCP `4369`、`25672`；`5672` 只向业务来源开放，`15672` 只向管理来源开放。
- 本例在各容器内部执行 CLI；如果要从其他机器远程运行 RabbitMQ CLI，还需按官方网络文档核对额外的 CLI 通信端口。
- 机器 A、B、C 的磁盘和数据卷独立；按实际部署条件确认故障域，三台虚拟机共用同一物理宿主机仍然存在共同故障点。
- 操作系统时间同步，主机 IP 和节点身份稳定。

`host` 网络不通过 Docker 发布端口来隔离监听。RabbitMQ 默认可能监听多个宿主机接口，务必先配置主机防火墙或云安全组，只允许计划内的网络来源访问。[RabbitMQ 端口与节点通信](https://www.rabbitmq.com/docs/networking)。

### 在三台机器上准备目录和共享配置

分别在每台机器创建独立目录：

```bash
mkdir -p rabbitmq-multihost
cd rabbitmq-multihost
```

只在机器 A 生成一次 `.env`：

```bash
umask 077
cat > .env <<EOF_MULTI
RABBITMQ_IMAGE=rabbitmq:4.3.6-management
RABBITMQ_USER=admin
RABBITMQ_PASSWORD=$(openssl rand -hex 24)
RABBITMQ_ERLANG_COOKIE=$(openssl rand -hex 32)
RABBITMQ_HOSTNAME=rabbitmq1
EOF_MULTI
```

通过受控的文件分发或密钥管理方式，把相同账号密码和 Cookie 配置提供给机器 B、C；**不要在三台机器上分别运行随机生成命令**，否则会得到不同 Cookie。各机只修改自己的 `RABBITMQ_HOSTNAME`：

| 机器 | `.env` 中需要使用的值 |
| --- | --- |
| A | `RABBITMQ_HOSTNAME=rabbitmq1` |
| B | `RABBITMQ_HOSTNAME=rabbitmq2` |
| C | `RABBITMQ_HOSTNAME=rabbitmq3` |

在每台机器上创建内容一致的 `rabbitmq.conf`：

```ini
cluster_formation.peer_discovery_backend = classic_config
cluster_formation.classic_config.nodes.1 = rabbit@rabbitmq1
cluster_formation.classic_config.nodes.2 = rabbit@rabbitmq2
cluster_formation.classic_config.nodes.3 = rabbit@rabbitmq3
```

### 在每台机器部署一个容器

三台机器使用同一份 `compose.yaml`，节点身份从各自 `.env` 读取：

```yaml
name: devtrail-rabbitmq-multihost

services:
  rabbitmq:
    image: ${RABBITMQ_IMAGE:?set image in .env}
    hostname: ${RABBITMQ_HOSTNAME:?set a unique hostname in .env}
    network_mode: host
    restart: unless-stopped
    stop_grace_period: 60s
    environment:
      RABBITMQ_NODENAME: rabbit@${RABBITMQ_HOSTNAME:?set hostname in .env}
      RABBITMQ_ERLANG_COOKIE: ${RABBITMQ_ERLANG_COOKIE:?set shared cookie in .env}
      RABBITMQ_DEFAULT_USER: ${RABBITMQ_USER:?set user in .env}
      RABBITMQ_DEFAULT_PASS: ${RABBITMQ_PASSWORD:?set password in .env}
    extra_hosts:
      - "rabbitmq1:192.168.3.61"
      - "rabbitmq2:192.168.3.62"
      - "rabbitmq3:192.168.3.63"
    volumes:
      - rabbitmq-data:/var/lib/rabbitmq
      - ./rabbitmq.conf:/etc/rabbitmq/rabbitmq.conf:ro
    healthcheck:
      test: ["CMD", "rabbitmq-diagnostics", "-q", "check_running"]
      interval: 10s
      timeout: 10s
      retries: 20
      start_period: 30s

volumes:
  rabbitmq-data:
```

三台机器的 Compose 服务名都叫 `rabbitmq`，但它们属于不同 Docker Engine，各自管理本地容器。`extra_hosts` 把节点名映射到三台宿主机的内网 IP；如果公司已有可靠内网 DNS，可用一致的 DNS 解析替代。每台机器上的映射必须一致。

**这份 Compose 文件只在当前机器创建一个实例，不会远程创建另外两台机器的容器。** 三台机器都需要分别放置文件、设置本机 hostname 变量并执行启动命令。

### 按顺序启动并检查成员

先在机器 A 执行，等待节点就绪：

```bash
docker compose config --quiet
docker compose pull
docker compose up -d --wait --wait-timeout 300
```

然后在机器 B、C 各执行相同的三条命令。跨机器不能使用一份本地 Compose 的 `depends_on` 管理远程启动顺序，因此首次组集群需要按这个步骤启动。

在任意一台机器自己的目录执行：

```bash
docker compose ps
docker compose logs --tail=100 rabbitmq
docker compose exec rabbitmq rabbitmqctl cluster_status
```

预期 `Running Nodes` 同时包含 `rabbit@rabbitmq1`、`rabbit@rabbitmq2`、`rabbit@rabbitmq3`。如果只看到本机一个节点，先排查端口、Cookie、节点名和发现日志，不要继续创建业务队列来掩盖组集群失败。

### 创建队列、接入应用并验证宿主机故障

三节点都在线后，继续阅读后面的“显式创建三副本 Quorum Queue”和“验证消息收发”。这些队列原理与声明参数相同，但要调整访问方式：

| 单机三容器示例 | 三台机器部署时的对应方式 |
| --- | --- |
| `docker compose exec rabbitmq1 ...` | 在机器 A 上执行 `docker compose exec rabbitmq ...` |
| `docker compose exec rabbitmq2 ...` | 在机器 B 上执行 `docker compose exec rabbitmq ...` |
| `http://127.0.0.1:15672` | 在机器 A 本地仍可使用；从其他机器访问时使用 `http://192.168.3.61:15672`，或 SSH 转发 |
| 节点 2、3 管理端口 `15673`、`15674` | 改为各自 IP 上的 `15672` |
| 客户端 `127.0.0.1:5672/5673/5674` | 改为 `192.168.3.61:5672`、`192.168.3.62:5672`、`192.168.3.63:5672` |

例如在机器 A 检查三副本队列：

```bash
docker compose exec rabbitmq rabbitmq-queues quorum_status \
  --vhost / ha.order.created
```

需要测试节点 2 故障时，在**机器 B** 执行 `docker compose stop rabbitmq`；恢复时也在机器 B 执行 `docker compose start rabbitmq`。机器 A 的 Compose 命令不能直接停止机器 B 的容器。

容器停止演练通过后，可以在隔离的测试环境中再演练一台宿主机离线。对于分布在三台机器上的健康三副本队列，失去一台机器后仍应有多数派；恢复时检查原节点重新加入、消息副本追赶和客户端重连。三个节点全部正常且副本健康之前，不要继续停止第二台机器。

## 集群部署完成后的共用验证

下面以“单机三个容器”方案的服务名和端口给出完整命令；三机部署请按上一节的对应表替换。单容器方案可以学习声明与消息收发，但不能执行三副本和集群故障切换验证。

## 显式创建三副本 Quorum Queue

### 先纠正一个常见错误

下面这种“按名字匹配后自动变成仲裁队列”的写法不成立：

```bash
# 错误示例：不要执行，queue-type 不是可通过普通 policy 设置的队列类型项
rabbitmqctl set_policy qq '^ha\.' '{"queue-type":"quorum"}' --apply-to queues
```

`ha.` 只是命名约定，没有特殊复制能力。队列类型应在**声明队列时**使用 `x-queue-type=quorum` 指定，或由支持的默认队列类型配置决定。本文选择显式声明，便于核对。

已有同名 Classic Queue 不能通过重复声明就地变成 Quorum Queue，通常会收到 `PRECONDITION_FAILED`。存在业务数据时应创建新队列，迁移路由与消费者并验证，再按计划退役旧队列，不能直接删掉重建。

### 通过管理界面声明

先确保三个节点都已经在线，然后在管理界面的 `Queues and Streams` 中添加：

| 参数 | 示例值 |
| --- | --- |
| Virtual host | `/` |
| Name | `ha.order.created` |
| Type | `Quorum` |
| Durable | `true` |
| Auto delete | `false` |
| 参数 `x-quorum-initial-group-size` | 数字 `3`，不是字符串 `"3"` |

Quorum Queue 是持久队列，不支持临时的 exclusive 队列模型。对于有单活消费需求的业务，要单独研究 Single Active Consumer，而不是把队列声明为 exclusive。[声明与类型约束](https://www.rabbitmq.com/docs/4.1/quorum-queues)。

### 等价的 HTTP API 声明方式

如果更习惯命令行，下面是另一种声明方式，不需要和管理界面操作重复执行。先在保存 `.env` 的目录把变量加载到当前 shell：

```bash
set -a
. ./.env
set +a
```

以下请求在宿主机执行；如果改变了访问方式，相应修改 URL：

```bash
curl --fail-with-body --silent --show-error \
  --user "$RABBITMQ_USER:$RABBITMQ_PASSWORD" \
  --header 'content-type: application/json' \
  --request PUT \
  --data '{"durable":true,"auto_delete":false,"arguments":{"x-queue-type":"quorum","x-quorum-initial-group-size":3}}' \
  http://127.0.0.1:15672/api/queues/%2F/ha.order.created
```

`%2F` 表示默认虚拟主机 `/`。HTTP API 用于声明和运维验证，正式业务收发建议使用相应语言的 AMQP 客户端。[管理 HTTP API](https://www.rabbitmq.com/docs/management)。

### 验证类型和实际副本

```bash
docker compose exec rabbitmq1 rabbitmqctl list_queues -p / \
  name type state messages_ready messages_unacknowledged

docker compose exec rabbitmq1 rabbitmq-queues quorum_status \
  --vhost / ha.order.created
```

第一条检查队列 `type` 是否为 `quorum`；第二条检查复制组的实际状态。预期应看到 `rabbit@rabbitmq1`、`rabbit@rabbitmq2`、`rabbit@rabbitmq3` 三个成员，其中一个为 Leader，其余为 Follower。具体字段随版本变化，以命令输出为准。

`x-quorum-initial-group-size=3` 是初始副本目标，不代表节点数量不足时能凭空创建三个副本。一定要先把三个节点加入集群再创建队列，并以实际成员为准。后续新增集群节点，也不能直接推断所有已有队列都自动增加了副本；要检查成员，并按版本能力配置成员协调或显式管理副本。[队列管理 CLI](https://www.rabbitmq.com/docs/man/rabbitmq-queues.8)。

## 验证消息收发

### 发布一条可辨识的测试消息

仍使用前面的环境变量，在宿主机执行：

```bash
curl --fail-with-body --silent --show-error \
  --user "$RABBITMQ_USER:$RABBITMQ_PASSWORD" \
  --header 'content-type: application/json' \
  --request POST \
  --data '{"properties":{"delivery_mode":2,"message_id":"ha-demo-001"},"routing_key":"ha.order.created","payload":"order-created:ha-demo-001","payload_encoding":"string"}' \
  http://127.0.0.1:15672/api/exchanges/%2F/amq.default/publish
```

这里通过默认交换机按队列名称路由，预期响应含 `"routed":true`。如果为 `false`，先检查虚拟主机和队列名称；HTTP 返回成功并不等于路由一定成功。

这个请求适合功能演练，**不能代替 AMQP Publisher Confirm 的可靠性测试**。后者需要业务客户端启用确认并记录确认结果。

### 获取并重新入队

```bash
curl --fail-with-body --silent --show-error \
  --user "$RABBITMQ_USER:$RABBITMQ_PASSWORD" \
  --header 'content-type: application/json' \
  --request POST \
  --data '{"count":1,"ackmode":"ack_requeue_true","encoding":"auto","truncate":50000}' \
  http://127.0.0.1:15672/api/queues/%2F/ha.order.created/get
```

响应应包含 `ha-demo-001`。`ack_requeue_true` 会把取出的消息重新放回队列，方便后续故障演练；它不是正式消费者的手动 ACK 实现，也不适合持续拉取业务消息。

故障恢复验证完成后，可以将实验请求中的 `ackmode` 改为 `ack_requeue_false` 取走测试消息。这个操作会移除本次取出的消息，仅用于实验队列。

## 应用怎样接入才算高可用

### 地址列表与连接恢复

| 应用所在位置 | 应配置的节点地址 |
| --- | --- |
| 同一台宿主机 | `127.0.0.1:5672`、`127.0.0.1:5673`、`127.0.0.1:5674` |
| 同一 Docker 网络 | `rabbitmq1:5672`、`rabbitmq2:5672`、`rabbitmq3:5672` |
| 其他服务器 | 宿主机可达内网 IP + 映射端口，并调整绑定地址与防火墙 |

Java RabbitMQ 客户端的连接配置示例：

```java
ConnectionFactory factory = new ConnectionFactory();
factory.setUsername(System.getenv("RABBITMQ_USER"));
factory.setPassword(System.getenv("RABBITMQ_PASSWORD"));
factory.setVirtualHost("/");
factory.setAutomaticRecoveryEnabled(true);
factory.setTopologyRecoveryEnabled(true);
factory.setNetworkRecoveryInterval(5000);
factory.setRequestedHeartbeat(30);

Address[] addresses = {
    new Address("127.0.0.1", 5672),
    new Address("127.0.0.1", 5673),
    new Address("127.0.0.1", 5674)
};
Connection connection = factory.newConnection(addresses);
```

这段代码假设应用运行在宿主机，且所需环境变量已传给应用进程。它展示连接配置，不包含完整的生产者和消费者实现；需要项目已引入 RabbitMQ Java 客户端及对应 imports。

自动恢复针对已建立连接后的故障；**首次建立连接失败仍需要应用自己的有限重试、退避和告警**。恢复连接也不会自动补发所有状态不明的发布请求。使用 Spring AMQP 时，应按它自己的连接工厂和监听容器机制配置恢复，不能机械照搬原生客户端配置。[Java 客户端连接与恢复](https://www.rabbitmq.com/client-libraries/java-api-guide)。

### Publisher Confirm 与消费者 ACK 是两回事

| 机制 | 确认方向 | 能说明什么 | 不能说明什么 |
| --- | --- | --- | --- |
| Publisher Confirm | Broker → 生产者 | Broker 已按对应队列的确认语义接管消息；Quorum Queue 会等待多数派复制 | 消费者已经成功处理业务 |
| 手动 Consumer ACK | 消费者 → Broker | 消费者声明该次投递已经处理完成 | 生产者发送到 Broker 的过程一定可靠 |

生产端需要启用 Confirm，处理 nack、超时和连接中断。对不可路由消息，还要结合 `mandatory` 与 Return 回调处理；只看 Confirm 的 ack 不能替代路由检查。生产端对确认状态不明的消息重试时，要允许消息可能已入队，因此消费者必须能处理重复。

消费端应在业务事务成功后 ACK。若先 ACK 再写数据库，后续写库失败时，该消息可能已经从队列移除；若写库成功后、ACK 发出前连接中断，消息可能再次投递。两者说明 **ACK 顺序与业务幂等必须一起设计**。[Confirm 与 ACK](https://www.rabbitmq.com/docs/confirms)。

### 实际业务还要补齐什么

- 使用稳定的 `message_id` 或业务唯一键，并用数据库唯一约束、幂等记录等避免重复执行。
- 数据库变更和发送消息涉及两个系统时，可采用事务 Outbox 与后台投递，不把二者误认为一个原子事务。
- 配置合理的 prefetch 与消费并发，避免大量消息都处于 unacked 状态；数值应根据处理时间和资源压测确定。
- 对失败消息实行有间隔、有上限的重试，并建立死信处理流程，不要无限立即 requeue。

RabbitMQ 4.x 的仲裁队列默认投递次数限制是需要关注的行为变化；达到限制后的消息会进入配置的死信路径，未配置时可能被移除。不同小版本对重投递计数的细节存在差异，不能把“默认上限”当成精确的应用重试调度器。部署前应核对目标版本的 [Poison Message Handling](https://www.rabbitmq.com/docs/quorum-queues#poison-message-handling)。

死信转发也不天然具有与主队列相同的保证；若要求至少一次死信转发，需要核对仲裁队列的 `dead-letter-strategy=at-least-once`、`overflow=reject-publish` 等前提，并确保死信交换机、绑定和目标队列均存在。[死信机制](https://www.rabbitmq.com/docs/dlx)。

## 故障演练：分别验证副本、Leader 和客户端

:::warning 演练对象

下面只操作本文新建的实验集群。先停止其他实验消费者，避免测试消息被正常消费后误判成丢失。生产环境演练需要单独安排窗口和恢复方案。

:::

### 停一个 Follower

先执行 `quorum_status` 确认角色。**假设 `rabbitmq2` 当前是 Follower**，执行：

```bash
docker compose stop rabbitmq2
docker compose exec rabbitmq1 rabbitmqctl cluster_status
docker compose exec rabbitmq1 rabbitmq-queues quorum_status \
  --vhost / ha.order.created
```

预期：节点 2 不再是运行节点，但剩余两个队列副本仍构成多数派。通过节点 1 的管理 API 再发布一条新消息，并读取验证，不能只检查节点列表。

恢复节点：

```bash
docker compose start rabbitmq2
docker compose ps
docker compose exec rabbitmq1 rabbitmq-queues quorum_status \
  --vhost / ha.order.created
```

等待节点恢复与副本追赶完成，再进行下一项，不要只看到容器启动就继续停其他节点。

### 停当前 Leader

重新查看 `quorum_status`，Leader 不保证始终位于同一个节点。**假设此时 Leader 是 `rabbit@rabbitmq2`**：

```bash
docker compose stop rabbitmq2
docker compose exec rabbitmq1 rabbitmq-queues quorum_status \
  --vhost / ha.order.created
```

等待剩余成员选出新 Leader，再发布新测试消息并获取。应同时确认：

1. 新 Leader 已产生，剩余副本可以处理操作。
2. 先前保留的测试消息仍可读取，新消息也能进入队列。
3. 应用在故障窗口内是否报告了超时、连接恢复和重试，这些情况是否被正确处理。

如果实际 Leader 是节点 1，改为停节点 1，并通过节点 2 的 CLI 和 `15673` 管理 API 验证。不能停掉节点 1 后，仍把访问 `15672` 失败当成整个队列不可用。

完成后启动刚才停止的节点并等待副本追赶。`docker compose stop` 是有序停止；如需测试进程骤停，可在单独一轮演练中对已确认的目标节点使用 `docker compose kill -s SIGKILL rabbitmq2`，随后显式启动并核对状态。这两种故障方式的切换耗时可能不同，不能把有序停止结果代表所有故障。

### 验证客户端连接节点故障

队列 Leader 和客户端当前连接节点可能不同。用真实客户端持续发送并记录 Confirm，同时记录 `message_id`；消费者记录处理成功与 ACK。查看管理界面 `Connections`，确定连接实际落在哪个节点，再停该节点。

验证应关注“连接是否恢复、消费者是否重新订阅、未确认消息如何处置、重复消息是否被幂等处理”。生产者和消费者最好分别测试，因为两者可能连在不同节点上。仅在管理界面点一次 Publish，验证不了这条恢复链路。

### 验证失去多数派

先恢复三节点并确认三个副本都健康，再执行：

```bash
docker compose stop rabbitmq2 rabbitmq3
```

节点 1 的进程、管理界面甚至连接端口可能仍可访问，但该三副本队列已经失去多数派，不能继续正常处理操作；发布可能超时或无法得到成功确认。

这不是“有一个节点活着却没切换成功”的异常，而是共识复制在此故障条件下的预期行为。恢复原成员：

```bash
docker compose start rabbitmq2 rabbitmq3
docker compose ps
docker compose exec rabbitmq1 rabbitmq-queues quorum_status \
  --vhost / ha.order.created
```

恢复足够原成员并完成选主后，再验证消息读写。如果多数派磁盘永久损坏，不能承诺从单个幸存副本无损恢复；`reset`、删卷、强制启动不是无损修复的通用办法。

### 记录演练结果

| 场景 | 预期结果 | 需要留存的证据 |
| --- | --- | --- |
| 单个 Follower 停止 | 多数派仍在，队列可继续工作 | 副本状态、新消息的发送和接收结果 |
| 当前 Leader 停止 | 发生选举，随后恢复处理 | 新 Leader、恢复耗时、Confirm 结果 |
| 客户端连接节点停止 | 客户端重连，恢复订阅 | 连接地址变化、失败与重试记录 |
| 两个副本停止 | 失去多数派，队列不可正常工作 | 超时或确认失败、在线成员情况 |
| 恢复原成员 | 达到多数派后恢复服务，副本继续追赶 | 副本状态与消息 ID 对账 |

涉及数据可靠性时，按“已确认发送的消息 ID、已成功处理的业务 ID、重复处理记录”对账，不能只比较某一瞬间的队列长度。TTL、消费、死信、溢出策略都会影响长度。

## 常见故障排查

| 现象 | 优先检查 | 处理方向 |
| --- | --- | --- |
| 三个容器都在，但各自只看到一个节点 | 新旧数据卷、节点发现配置、hostname、Cookie | 查看首次启动日志，确认节点身份和发现流程；不要直接 reset |
| `Authentication failed`、节点连接被拒绝 | Cookie 是否一致、解析是否正确 | 核对各节点配置来源和通信端口，避免输出 Cookie 内容 |
| 队列还是 `classic` | 是否同名旧队列、声明参数是否真的发送 | 显式声明 Quorum 类型；旧队列按迁移方案处理 |
| 类型为 `quorum`，却没有三个副本 | 建队列时是否三节点在线、实际成员列表 | 恢复节点或在多数派健康时按计划添加成员 |
| 改 `.env` 后登录密码没有变 | 是否继续使用旧数据卷 | 通过用户管理流程修改密码，初始化变量不是密码更新机制 |
| 宿主机能连接，远程电脑连不上 | 绑定地址是否为 `127.0.0.1`、防火墙 | 使用 SSH 转发或配置正确的内网发布地址 |
| 同网容器访问 `rabbitmq2:5673` 失败 | 混淆宿主机端口与容器端口 | 同 Docker 网络使用 `rabbitmq2:5672` |
| 能连接端口，但发布长期卡住 | 多数派、磁盘和内存告警、Confirm 超时 | 结合队列副本状态和资源告警定位，端口可达不代表队列健康 |
| 故障后出现重复消费 | ACK 时机、确认状态不明时的重发 | 核查业务幂等与重试记录，不直接认定复制出错 |

常用命令：

```bash
docker compose logs --tail=100 rabbitmq1
docker compose exec rabbitmq1 rabbitmq-diagnostics status
docker compose exec rabbitmq1 rabbitmq-diagnostics alarms
docker compose exec rabbitmq1 rabbitmqctl cluster_status
docker compose exec rabbitmq1 rabbitmqctl list_connections
docker compose exec rabbitmq1 rabbitmqctl list_users
docker compose exec rabbitmq1 rabbitmqctl list_vhosts
docker compose exec rabbitmq1 rabbitmqctl list_queues -p / \
  name type state messages_ready messages_unacknowledged consumers
```

运维排查要同时看连接、队列和资源，尤其是磁盘告警触发的生产端阻塞。应持续监控节点可用性、网络分区、磁盘剩余空间、内存告警、ready/unacked 消息数、消费速率、Confirm 延迟与错误率。[CLI](https://www.rabbitmq.com/docs/cli)、[监控指南](https://www.rabbitmq.com/docs/4.1/monitoring)。

## 从单机演练走向生产

单机 Compose 示例不能原样视为生产架构。上线前至少要落实以下设计：

| 方面 | 需要落实的内容 |
| --- | --- |
| 故障域 | 副本分散到独立宿主机，按目标评估机架、可用区故障 |
| 网络 | 稳定节点名、DNS、低延迟互联；不要把高延迟广域网当作普通集群内网 |
| 数据盘 | 每节点独立持久存储，验证 I/O、容量和故障后的追赶时间 |
| 入口 | 多地址客户端或具备自身高可用能力的 TCP 入口，避免新增单点 |
| 安全 | 独立业务账号、最小权限、TLS、受限管理入口和密钥管理 |
| 容量 | 副本会增加存储、网络和写入成本，以峰值、积压及故障降级状态压测 |
| 维护 | 一次维护一个节点；先恢复副本健康，再处理下一个节点 |
| 备份与灾备 | 定义导出用于拓扑恢复，不包含队列消息；消息恢复需另行设计并演练 |

持久化、多副本和备份解决的问题不同。误删队列、错误消费或错误的 TTL/溢出策略可能影响整个复制组，因此“已有三个副本”不能代替备份与业务补偿。[生产部署指南](https://www.rabbitmq.com/docs/production-checklist)、[可靠性指南](https://www.rabbitmq.com/docs/4.1/reliability)。

维护前可在目标节点执行以下检查，避免关闭一个对现有队列多数派至关重要的节点：

```bash
docker compose exec rabbitmq1 rabbitmq-queues check_if_node_is_quorum_critical
```

这个检查针对队列多数派风险，不代表所有维护前置条件都已经满足。集群状态、复制追赶、业务负载和目标版本升级路径仍需一起核对。

如果计划部署到三台 Linux 服务器，可继续阅读：[高可用 RabbitMQ 集群](./rabbitmq-ha-cluster.md)。

## 停止与清理实验环境

先进入要操作的那套 Compose 目录。单容器和单机三容器方案的命令作用于当前机器上的该项目；三机方案需要在目标机器上分别执行，不能在一台机器上停止整个跨机集群。集群维护要一次处理一个节点并确认副本健康后再继续。

暂时停止，保留容器和数据：

```bash
docker compose stop
```

移除容器和 Compose 网络，保留 named volumes：

```bash
docker compose down
```

彻底重建实验环境时，才使用：

```bash
# 不可恢复地删除本文 Compose 项目的数据卷及其中的消息，仅用于可丢弃的实验环境。
docker compose down --volumes
```

后者会删除 RabbitMQ 数据、队列、消息和本地用户配置。不要把删卷当作一般排障步骤；保留 `.env` 也不能恢复已删除的消息。再次启动空数据卷时，才会重新应用默认用户和密码初始化配置。

## 参考文档

- [Quorum Queues：复制、确认、成员管理与限制](https://www.rabbitmq.com/docs/quorum-queues)
- [Clustering Guide：集群与节点通信](https://www.rabbitmq.com/docs/clustering)
- [Cluster Formation：静态节点发现](https://www.rabbitmq.com/docs/4.1/cluster-formation)
- [Publisher Confirms 与 Consumer ACK](https://www.rabbitmq.com/docs/confirms)
- [RabbitMQ Docker 官方镜像](https://hub.docker.com/_/rabbitmq)
- [Java Client API Guide](https://www.rabbitmq.com/client-libraries/java-api-guide)
- [rabbitmq-queues 命令手册](https://www.rabbitmq.com/docs/man/rabbitmq-queues.8)
