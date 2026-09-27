---
title: Docker 部署 RabbitMQ 集群
icon: container
---

# Docker 部署 RabbitMQ 集群

这篇记录使用 Docker Compose 在一台 Linux 机器上快速搭建 3 节点 RabbitMQ 集群。这个方式很适合学习、测试和本地演练集群机制；如果是生产环境，更建议把 3 个节点部署到不同服务器或不同宿主机上。

示例节点规划：

| 节点 | 容器名 | RabbitMQ 节点名 | 管理后台端口 | AMQP 端口 |
| --- | --- | --- | --- | --- |
| 节点 1 | `rabbitmq1` | `rabbit@rabbitmq1` | `15672` | `5672` |
| 节点 2 | `rabbitmq2` | `rabbit@rabbitmq2` | `15673` | `5673` |
| 节点 3 | `rabbitmq3` | `rabbit@rabbitmq3` | `15674` | `5674` |

## 一、准备目录

```bash
mkdir -p /opt/app/rabbitmq-cluster
cd /opt/app/rabbitmq-cluster
```

创建数据目录：

```bash
mkdir -p data/rabbitmq1 data/rabbitmq2 data/rabbitmq3
```

## 二、准备 Erlang Cookie

RabbitMQ 集群中所有节点必须使用相同的 Erlang Cookie。这里用一个固定字符串演示，生产环境请换成更随机、更复杂的值。

```bash
echo "RABBITMQ_CLUSTER_COOKIE_DEMO_2026" > .erlang.cookie
chmod 600 .erlang.cookie
```

## 三、编写 docker-compose.yml

创建 `docker-compose.yml`：

```yaml
services:
  rabbitmq1:
    image: rabbitmq:management
    container_name: rabbitmq1
    hostname: rabbitmq1
    environment:
      RABBITMQ_ERLANG_COOKIE: RABBITMQ_CLUSTER_COOKIE_DEMO_2026
      RABBITMQ_DEFAULT_USER: admin
      RABBITMQ_DEFAULT_PASS: admin123
    ports:
      - "5672:5672"
      - "15672:15672"
    volumes:
      - ./data/rabbitmq1:/var/lib/rabbitmq
    networks:
      - rabbitmq-cluster

  rabbitmq2:
    image: rabbitmq:management
    container_name: rabbitmq2
    hostname: rabbitmq2
    environment:
      RABBITMQ_ERLANG_COOKIE: RABBITMQ_CLUSTER_COOKIE_DEMO_2026
      RABBITMQ_DEFAULT_USER: admin
      RABBITMQ_DEFAULT_PASS: admin123
    ports:
      - "5673:5672"
      - "15673:15672"
    volumes:
      - ./data/rabbitmq2:/var/lib/rabbitmq
    networks:
      - rabbitmq-cluster
    depends_on:
      - rabbitmq1

  rabbitmq3:
    image: rabbitmq:management
    container_name: rabbitmq3
    hostname: rabbitmq3
    environment:
      RABBITMQ_ERLANG_COOKIE: RABBITMQ_CLUSTER_COOKIE_DEMO_2026
      RABBITMQ_DEFAULT_USER: admin
      RABBITMQ_DEFAULT_PASS: admin123
    ports:
      - "5674:5672"
      - "15674:15672"
    volumes:
      - ./data/rabbitmq3:/var/lib/rabbitmq
    networks:
      - rabbitmq-cluster
    depends_on:
      - rabbitmq1

networks:
  rabbitmq-cluster:
    driver: bridge
```

这里使用 `rabbitmq:management` 镜像，是为了默认带上管理后台插件。学习阶段这样最方便。

## 四、启动容器

```bash
docker compose up -d
```

查看容器状态：

```bash
docker compose ps
```

查看日志：

```bash
docker logs -f rabbitmq1
```

管理后台地址：

```text
http://服务器IP:15672
http://服务器IP:15673
http://服务器IP:15674
```

登录账号：

```text
用户名：admin
密码：admin123
```

## 五、把 rabbitmq2、rabbitmq3 加入 rabbitmq1 集群

先进入 `rabbitmq2`：

```bash
docker exec -it rabbitmq2 bash
```

在容器内执行：

```bash
rabbitmqctl stop_app
rabbitmqctl reset
rabbitmqctl join_cluster rabbit@rabbitmq1
rabbitmqctl start_app
exit
```

再进入 `rabbitmq3`：

```bash
docker exec -it rabbitmq3 bash
```

在容器内执行：

```bash
rabbitmqctl stop_app
rabbitmqctl reset
rabbitmqctl join_cluster rabbit@rabbitmq1
rabbitmqctl start_app
exit
```

:::warning

`rabbitmqctl reset` 会清空当前节点上的 RabbitMQ 本地数据。这里是新建测试集群，所以可以执行；已有数据的环境不要随便执行。

:::

## 六、验证集群

在任意节点执行：

```bash
docker exec -it rabbitmq1 rabbitmqctl cluster_status
```

正常情况下会看到：

```text
rabbit@rabbitmq1
rabbit@rabbitmq2
rabbit@rabbitmq3
```

也可以进入管理后台，在 `Overview` 页面查看集群节点。

## 七、创建 Quorum Queue 策略

RabbitMQ 集群本身只表示多个节点组成一个集群。要让队列消息具备高可用副本能力，推荐使用 Quorum Queue。

可以创建一个策略，让所有以 `ha.` 开头的队列都使用 Quorum Queue：

```bash
docker exec -it rabbitmq1 rabbitmqctl set_policy qq "^ha\\." \
  '{"queue-type":"quorum"}' \
  --apply-to queues
```

之后创建这些队列时就会使用 Quorum Queue：

```text
ha.order.created
ha.payment.success
ha.stock.deduct
```

查看策略：

```bash
docker exec -it rabbitmq1 rabbitmqctl list_policies
```

## 八、测试发送和消费

进入管理后台：

```text
http://服务器IP:15672
```

创建一个队列：

```text
ha.order.created
```

然后在页面中发布消息、获取消息，验证基本功能是否正常。

也可以用命令查看队列：

```bash
docker exec -it rabbitmq1 rabbitmqctl list_queues name type state messages
```

## 九、故障测试

停止一个节点：

```bash
docker stop rabbitmq2
```

查看集群状态：

```bash
docker exec -it rabbitmq1 rabbitmqctl cluster_status
```

恢复节点：

```bash
docker start rabbitmq2
```

再查看：

```bash
docker exec -it rabbitmq1 rabbitmqctl cluster_status
```

如果使用的是 Quorum Queue，可以进一步观察队列 Leader 和副本状态。

## 十、常用管理命令

```bash
# 查看集群状态
docker exec -it rabbitmq1 rabbitmqctl cluster_status

# 查看节点状态
docker exec -it rabbitmq1 rabbitmqctl status

# 查看用户
docker exec -it rabbitmq1 rabbitmqctl list_users

# 查看虚拟主机
docker exec -it rabbitmq1 rabbitmqctl list_vhosts

# 查看队列
docker exec -it rabbitmq1 rabbitmqctl list_queues

# 查看连接
docker exec -it rabbitmq1 rabbitmqctl list_connections
```

## 十一、清理环境

停止并删除容器：

```bash
docker compose down
```

如果要连数据一起清理：

```bash
docker compose down
sudo rm -rf data
```

## 十二、注意事项

- 单机 Docker Compose 三节点适合学习，不等于真正生产高可用。
- 生产环境应该把节点分散到不同服务器、不同磁盘、不同故障域。
- 三个节点必须使用相同的 Erlang Cookie。
- RabbitMQ 节点名和 hostname 强相关，容器 hostname 不要随便改。
- 高可用消息队列推荐使用 Quorum Queue。
- 客户端不要只连接一个节点，应该配置多个地址或前置负载均衡。

最终结构可以理解为：

```text
应用服务
  │
  ├── rabbitmq1:5672
  ├── rabbitmq2:5672
  └── rabbitmq3:5672
        │
        └── Quorum Queue 副本同步
```
