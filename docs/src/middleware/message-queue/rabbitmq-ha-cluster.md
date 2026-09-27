---
title: 高可用 RabbitMQ 集群
icon: network
---

# 高可用 RabbitMQ 集群

这里记录在 Linux 服务器上搭建 RabbitMQ 高可用集群的过程。示例采用 3 个节点：

| 节点 | IP | 主机名 | 角色 |
| --- | --- | --- | --- |
| 节点 1 | `192.168.44.101` | `mq1` | 集群种子节点 |
| 节点 2 | `192.168.44.102` | `mq2` | 加入集群 |
| 节点 3 | `192.168.44.103` | `mq3` | 加入集群 |

RabbitMQ 官方建议生产集群使用奇数个节点，常见起点就是 3 节点。需要注意的是：RabbitMQ 集群会复制用户、虚拟主机、交换机、绑定等元数据，但普通队列的消息并不会自动复制到所有节点。生产中的消息高可用，通常要使用 **Quorum Queue**。

## 一、准备 Linux 节点

三台机器都需要安装 RabbitMQ 和 Erlang。可以参考前面的单机安装文档：

[RabbitMQ Linux 安装指南](/ops/software-installation/rabbitmq-linux.html)

三台机器建议保持：

- RabbitMQ 版本一致
- Erlang 版本一致
- 系统时间同步
- 主机名固定
- 节点之间网络互通

先分别设置主机名：

```bash
# mq1
sudo hostnamectl set-hostname mq1

# mq2
sudo hostnamectl set-hostname mq2

# mq3
sudo hostnamectl set-hostname mq3
```

在三台机器的 `/etc/hosts` 中都加入：

```text
192.168.44.101 mq1
192.168.44.102 mq2
192.168.44.103 mq3
```

验证解析：

```bash
ping mq1
ping mq2
ping mq3
```

## 二、开放集群端口

RabbitMQ 集群节点之间需要互相通信。至少需要保证下面端口在三台机器之间互通：

| 端口 | 作用 |
| --- | --- |
| `4369` | epmd，Erlang 节点发现 |
| `5672` | AMQP 客户端连接 |
| `15672` | 管理后台 |
| `25672` | RabbitMQ 节点间通信 |

如果使用防火墙，可以按实际系统开放端口。例如使用 `firewalld`：

```bash
sudo firewall-cmd --add-port=4369/tcp --permanent
sudo firewall-cmd --add-port=5672/tcp --permanent
sudo firewall-cmd --add-port=15672/tcp --permanent
sudo firewall-cmd --add-port=25672/tcp --permanent
sudo firewall-cmd --reload
```

如果是云服务器，还需要在安全组中放通这些端口。生产环境不要把 `4369` 和 `25672` 暴露到公网，只允许集群内网访问。

## 三、统一 Erlang Cookie

RabbitMQ 节点之间通过 Erlang Cookie 判断彼此是否可信。要组成集群，所有节点的 Cookie 必须完全一致。

Cookie 文件通常在：

```bash
/var/lib/rabbitmq/.erlang.cookie
```

先在 `mq1` 查看 Cookie：

```bash
sudo cat /var/lib/rabbitmq/.erlang.cookie
```

把 `mq1` 的 Cookie 复制到 `mq2`、`mq3`：

```bash
# 在 mq2、mq3 上执行，把内容替换成 mq1 的 Cookie
sudo systemctl stop rabbitmq-server
echo '这里替换成mq1的cookie内容' | sudo tee /var/lib/rabbitmq/.erlang.cookie
sudo chown rabbitmq:rabbitmq /var/lib/rabbitmq/.erlang.cookie
sudo chmod 600 /var/lib/rabbitmq/.erlang.cookie
sudo systemctl start rabbitmq-server
```

也可以使用 `scp` 分发：

```bash
# 在 mq1 上执行
sudo scp /var/lib/rabbitmq/.erlang.cookie root@mq2:/var/lib/rabbitmq/.erlang.cookie
sudo scp /var/lib/rabbitmq/.erlang.cookie root@mq3:/var/lib/rabbitmq/.erlang.cookie
```

复制完成后，在 `mq2`、`mq3` 上修正权限：

```bash
sudo chown rabbitmq:rabbitmq /var/lib/rabbitmq/.erlang.cookie
sudo chmod 600 /var/lib/rabbitmq/.erlang.cookie
sudo systemctl restart rabbitmq-server
```

## 四、启动三台 RabbitMQ

三台机器都启动 RabbitMQ：

```bash
sudo systemctl enable rabbitmq-server
sudo systemctl start rabbitmq-server
sudo systemctl status rabbitmq-server
```

建议三台都开启管理插件：

```bash
sudo rabbitmq-plugins enable rabbitmq_management
sudo systemctl restart rabbitmq-server
```

## 五、把 mq2、mq3 加入 mq1 集群

在 `mq2` 上执行：

```bash
sudo rabbitmqctl stop_app
sudo rabbitmqctl reset
sudo rabbitmqctl join_cluster rabbit@mq1
sudo rabbitmqctl start_app
```

在 `mq3` 上执行：

```bash
sudo rabbitmqctl stop_app
sudo rabbitmqctl reset
sudo rabbitmqctl join_cluster rabbit@mq1
sudo rabbitmqctl start_app
```

解释一下这几个命令：

| 命令 | 作用 |
| --- | --- |
| `stop_app` | 停止 RabbitMQ 应用，但 Erlang 节点仍在 |
| `reset` | 清空当前节点的本地 RabbitMQ 状态 |
| `join_cluster rabbit@mq1` | 加入 `mq1` 所在集群 |
| `start_app` | 重新启动 RabbitMQ 应用 |

:::warning

`reset` 会清理当前节点已有的 RabbitMQ 数据。生产环境已有数据时不要随便执行，应该先备份并确认迁移方案。

:::

## 六、验证集群状态

在任意节点执行：

```bash
sudo rabbitmqctl cluster_status
```

正常情况下可以看到类似：

```text
Cluster status of node rabbit@mq1 ...

Running Nodes

rabbit@mq1
rabbit@mq2
rabbit@mq3
```

也可以访问管理后台：

```text
http://192.168.44.101:15672
http://192.168.44.102:15672
http://192.168.44.103:15672
```

登录后在 `Overview` 页面可以看到集群节点列表。

## 七、创建管理用户

如果还没有管理用户，可以在任意节点创建：

```bash
sudo rabbitmqctl add_user admin 'your_password'
sudo rabbitmqctl set_user_tags admin administrator
sudo rabbitmqctl set_permissions -p / admin ".*" ".*" ".*"
```

生产环境建议删除或禁用默认 `guest` 用户：

```bash
sudo rabbitmqctl delete_user guest
```

## 八、配置高可用队列

RabbitMQ 集群本身不等于消息高可用。集群只是让多个节点组成一个整体，普通队列默认仍然有自己的主节点。要让队列消息具备副本能力，推荐使用 **Quorum Queue**。

创建 Quorum Queue 的方式有两种。

方式一：客户端声明队列时指定类型：

```text
x-queue-type = quorum
```

方式二：通过策略把某类队列设置为 Quorum Queue：

```bash
sudo rabbitmqctl set_policy qq "^ha\\." \
  '{"queue-type":"quorum"}' \
  --apply-to queues
```

上面这个策略表示：所有名称以 `ha.` 开头的队列，都使用 Quorum Queue。

例如业务可以创建：

```text
ha.order.created
ha.payment.success
ha.stock.deduct
```

Quorum Queue 的特点是：

- 队列数据会在多个节点之间复制
- 使用 Raft 协议维护一致性
- 更适合生产环境的高可用消息队列
- 通常建议至少 3 个 RabbitMQ 节点

## 九、客户端连接方式

业务应用不要只连接单个 RabbitMQ 节点，否则这个节点故障时，客户端仍然会中断。常见做法有两种：

### 方式一：客户端配置多个地址

很多客户端支持配置多个 RabbitMQ 地址，例如：

```text
amqp://admin:your_password@mq1:5672
amqp://admin:your_password@mq2:5672
amqp://admin:your_password@mq3:5672
```

客户端会在连接失败时尝试其他节点。

### 方式二：前面加负载均衡

可以在 RabbitMQ 前面放一个四层负载均衡，例如 HAProxy、LVS、云负载均衡：

```text
应用服务
  ↓
负载均衡 VIP:5672
  ↓
mq1 / mq2 / mq3
```

管理后台 `15672` 也可以放在负载均衡后面，但生产中更常见的是只给运维内网访问。

## 十、故障验证

可以在 `mq2` 上停止 RabbitMQ：

```bash
sudo systemctl stop rabbitmq-server
```

然后在 `mq1` 查看集群状态：

```bash
sudo rabbitmqctl cluster_status
```

如果使用 Quorum Queue，可以继续观察队列 Leader 是否切换、业务是否还能继续发送和消费消息。

恢复节点：

```bash
sudo systemctl start rabbitmq-server
```

节点恢复后会重新加入集群。

## 十一、常见问题

### 节点无法加入集群

优先检查：

- 三台机器主机名是否能互相解析
- `/var/lib/rabbitmq/.erlang.cookie` 是否一致
- Cookie 权限是否为 `600`
- `4369`、`25672` 端口是否互通
- RabbitMQ / Erlang 版本是否一致

### `rabbit@mq1` 找不到

通常是主机名解析问题。检查：

```bash
hostname
cat /etc/hosts
ping mq1
```

RabbitMQ 节点名由 `rabbit@主机名` 组成，所以主机名必须稳定且可解析。

### 集群搭好了，但消息没有高可用

这是正常现象。RabbitMQ 集群会复制元数据，但普通队列的消息不会自动复制到所有节点。生产环境需要使用 Quorum Queue，或者明确理解普通队列在节点故障时的行为。

## 十二、最终结构

完成后，一个典型的 RabbitMQ 高可用集群结构如下：

```text
              应用服务
                 │
          AMQP 连接 / 负载均衡
                 │
 ┌───────────────┼───────────────┐
 │               │               │
mq1             mq2             mq3
rabbit@mq1      rabbit@mq2      rabbit@mq3
 │               │               │
 └────── Quorum Queue 副本同步 ────┘
```

这个结构适合中小型生产环境入门。后续如果规模继续扩大，还需要进一步考虑磁盘、内存水位、连接数、网络分区、监控告警、备份恢复和跨机房灾备。

## 参考资料

- [RabbitMQ Clustering Guide](https://www.rabbitmq.com/docs/clustering)
- [RabbitMQ Quorum Queues](https://www.rabbitmq.com/docs/quorum-queues)
