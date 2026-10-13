---
title: ELK Linux 部署与接入指南
icon: chart-no-axes-combined
---

# ELK Stack 完整部署与 Spring Boot 接入指南

> 环境：Ubuntu 22.04 + Docker 24.0.9 + Springboot 2.6.13 + logstash-logback-encoder 6.6

## 目录

- [1. ELK Stack 简介](#1-elk-stack-简介)
- [2. Docker 部署 ELK](#2-docker-部署-elk)
- [3. Spring Boot 接入 ELK](#3-spring-boot-接入-elk)
- [4. 日志查询与分析](#4-日志查询与分析)
- [5. 常见问题](#5-常见问题)

---

## 1. ELK Stack 简介

### 什么是 ELK

ELK 是三个开源项目的首字母缩写：

- **Elasticsearch**：分布式搜索和分析引擎，负责存储和检索日志
- **Logstash**：数据处理管道，负责收集、解析和转发日志
- **Kibana**：可视化平台，负责展示和分析日志数据

### 工作流程

```mermaid
graph LR
 A[Spring Boot 应用] --> B[Logstash]
 B --> C[Elasticsearch]
 C --> D[Kibana]

 style A fill:#e8f5e9
 style B fill:#fff4e1
 style C fill:#e1f5ff
 style D fill:#f3e5f5
```

1. Spring Boot 应用生成日志
2. Logstash 收集并解析日志
3. Elasticsearch 存储日志
4. Kibana 展示和分析日志

### 为什么要用 ELK

**传统日志问题**：
- 分布在多台服务器上，查询困难
- 日志文件过大，打开速度慢
- 无法快速定位问题
- 缺少可视化分析

**ELK 的优势**：
- 集中式日志管理
- 强大的全文搜索
- 实时日志分析
- 丰富的可视化图表
- 支持大规模日志存储

---

## 2. Docker 部署 ELK

### 2.1 环境准备

**系统要求**：
- Ubuntu 22.04
- Docker 24.0.9
- Docker Compose
- 至少 4GB 内存（建议 8GB）

**检查 Docker 版本**：

```bash
docker --version
# Docker version 24.0.9, build ...

docker-compose --version
# docker-compose version 1.29.2, build ...
```

**配置系统参数**（Elasticsearch 需要）：

```bash
# 增加虚拟内存
sudo sysctl -w vm.max_map_count=262144

# 永久生效
echo "vm.max_map_count=262144" | sudo tee -a /etc/sysctl.conf
sudo sysctl -p
```

### 2.2 创建项目目录

```bash
mkdir -p ~/elk-stack
cd ~/elk-stack

# 创建必要的目录
mkdir -p elasticsearch/data
mkdir -p logstash/config
mkdir -p logstash/pipeline
mkdir -p kibana/config

# 设置权限（Elasticsearch 需要）
sudo chmod -R 777 elasticsearch/data
```

### 2.3 创建 Docker Compose 配置

创建 `docker-compose.yml` 文件：

```yaml
version: '3.8'

services:
 # Elasticsearch 服务
 elasticsearch:
 image: docker.elastic.co/elasticsearch/elasticsearch:8.11.0
 container_name: elasticsearch
 environment:
 - node.name=elasticsearch
 - cluster.name=elk-cluster
 - discovery.type=single-node
 - bootstrap.memory_lock=true
 - "ES_JAVA_OPTS=-Xms512m -Xmx512m"
 - xpack.security.enabled=false
 - xpack.security.http.ssl.enabled=false
 ulimits:
 memlock:
 soft: -1
 hard: -1
 volumes:
 - ./elasticsearch/data:/usr/share/elasticsearch/data
 ports:
 - "9200:9200"
 - "9300:9300"
 networks:
 - elk
 restart: unless-stopped

 # Logstash 服务
 logstash:
 image: docker.elastic.co/logstash/logstash:8.11.0
 container_name: logstash
 volumes:
 - ./logstash/config/logstash.yml:/usr/share/logstash/config/logstash.yml
 - ./logstash/pipeline:/usr/share/logstash/pipeline
 ports:
 - "5000:5000/tcp"
 - "5000:5000/udp"
 - "9600:9600"
 environment:
 - "LS_JAVA_OPTS=-Xms256m -Xmx256m"
 networks:
 - elk
 depends_on:
 - elasticsearch
 restart: unless-stopped

 # Kibana 服务
 kibana:
 image: docker.elastic.co/kibana/kibana:8.11.0
 container_name: kibana
 ports:
 - "5601:5601"
 environment:
 - ELASTICSEARCH_HOSTS=http://elasticsearch:9200
 networks:
 - elk
 depends_on:
 - elasticsearch
 restart: unless-stopped

networks:
 elk:
 driver: bridge

volumes:
 elasticsearch-data:
```

### 2.4 配置 Logstash

**创建 `logstash/config/logstash.yml`**：

```yaml
http.host: "0.0.0.0"
xpack.monitoring.elasticsearch.hosts: ["http://elasticsearch:9200"]
```

**创建 `logstash/pipeline/logstash.conf`**：

```text
input {
 tcp {
 port => 5000
 codec => json_lines
 }
}

filter {
 # 解析 JSON 日志
 if [message] =~ /^\{.*\}$/ {
 json {
 source => "message"
 }
 }

 # 添加时间戳
 date {
 match => ["timestamp", "ISO8601"]
 target => "@timestamp"
 }

 # 解析日志级别
 mutate {
 uppercase => ["level"]
 }
}

output {
 elasticsearch {
 hosts => ["elasticsearch:9200"]
 index => "springboot-logs-%{+YYYY.MM.dd}"
 }

 # 调试时可以输出到控制台
 stdout {
 codec => rubydebug
 }
}
```

### 2.5 启动 ELK Stack

```bash
# 启动所有服务
docker-compose up -d

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f

# 单独查看某个服务的日志
docker-compose logs -f elasticsearch
docker-compose logs -f logstash
docker-compose logs -f kibana
```

### 2.6 验证服务

**检查 Elasticsearch**：

```bash
curl http://localhost:9200

# 期望输出类似：
{
 "name" : "elasticsearch",
 "cluster_name" : "elk-cluster",
 "version" : {
 "number" : "8.11.0",
 ...
 }
}
```

**检查 Kibana**：

浏览器访问：`http://localhost:5601`

如果能看到 Kibana 界面，说明部署成功。

**检查 Logstash**：

```bash
# 测试 Logstash 是否能接收数据
echo '{"message":"test log","level":"INFO"}' | nc localhost 5000
```

---

## 3. Spring Boot 接入 ELK

### 3.1 添加依赖

在 `pom.xml` 中添加 Logstash 依赖：

```xml
<dependencies>
 <!-- Spring Boot Starter -->
 <dependency>
 <groupId>org.springframework.boot</groupId>
 <artifactId>spring-boot-starter-web</artifactId>
 </dependency>

 <!-- Logback Logstash Encoder -->
 <dependency>
 <groupId>net.logstash.logback</groupId>
 <artifactId>logstash-logback-encoder</artifactId>
 <version>7.4</version>
 </dependency>
</dependencies>
```

### 3.2 配置 Logback

创建 `src/main/resources/logback-spring.xml`：

```xml
<?xml version="1.0" encoding="UTF-8"?>
<configuration>
 <!-- 引入 Spring Boot 默认配置 -->
 <include resource="org/springframework/boot/logging/logback/defaults.xml"/>

 <!-- 定义日志输出格式 -->
 <property name="LOG_PATTERN" value="%d{yyyy-MM-dd HH:mm:ss.SSS} [%thread] %-5level %logger{36} - %msg%n"/>

 <!-- 控制台输出 -->
 <appender name="CONSOLE" class="ch.qos.logback.core.ConsoleAppender">
 <encoder>
 <pattern>${LOG_PATTERN}</pattern>
 <charset>UTF-8</charset>
 </encoder>
 </appender>

 <!-- 文件输出 -->
 <appender name="FILE" class="ch.qos.logback.core.rolling.RollingFileAppender">
 <file>logs/application.log</file>
 <rollingPolicy class="ch.qos.logback.core.rolling.TimeBasedRollingPolicy">
 <fileNamePattern>logs/application.%d{yyyy-MM-dd}.log</fileNamePattern>
 <maxHistory>30</maxHistory>
 </rollingPolicy>
 <encoder>
 <pattern>${LOG_PATTERN}</pattern>
 <charset>UTF-8</charset>
 </encoder>
 </appender>

 <!-- Logstash 输出 -->
 <appender name="LOGSTASH" class="net.logstash.logback.appender.LogstashTcpSocketAppender">
 <!-- Logstash 地址 -->
 <destination>localhost:5000</destination>

 <!-- 编码器 -->
 <encoder class="net.logstash.logback.encoder.LogstashEncoder">
 <!-- 自定义字段 -->
 <customFields>{"app_name":"my-springboot-app"}</customFields>
 </encoder>

 <!-- 连接超时 -->
 <connectionTimeout>5000</connectionTimeout>
 </appender>

 <!-- 异步输出到 Logstash（推荐，提高性能） -->
 <appender name="ASYNC_LOGSTASH" class="ch.qos.logback.classic.AsyncAppender">
 <appender-ref ref="LOGSTASH"/>
 <queueSize>512</queueSize>
 <discardingThreshold>0</discardingThreshold>
 </appender>

 <!-- Root Logger -->
 <root level="INFO">
 <appender-ref ref="CONSOLE"/>
 <appender-ref ref="FILE"/>
 <appender-ref ref="ASYNC_LOGSTASH"/>
 </root>

 <!-- 指定包的日志级别 -->
 <logger name="com.example.myapp" level="DEBUG"/>
 <logger name="org.springframework.web" level="INFO"/>
 <logger name="org.hibernate" level="INFO"/>
</configuration>
```

### 3.3 application.yml 配置

```yaml
spring:
 application:
 name: my-springboot-app

logging:
 level:
 root: INFO
 com.example.myapp: DEBUG
 file:
 name: logs/application.log
```

### 3.4 使用示例

**Controller 示例**：

```java
package com.example.myapp.controller;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class UserController {

 private static final Logger logger = LoggerFactory.getLogger(UserController.class);

 @GetMapping("/users/{id}")
 public String getUser(@PathVariable Long id) {
 logger.info("查询用户信息, userId: {}", id);

 try {
 // 业务逻辑
 String user = "User-" + id;
 logger.debug("查询结果: {}", user);
 return user;
 } catch (Exception e) {
 logger.error("查询用户失败, userId: {}", id, e);
 throw e;
 }
 }

 @PostMapping("/users")
 public String createUser(@RequestBody String username) {
 logger.info("创建用户, username: {}", username);

 // 模拟业务逻辑
 logger.debug("用户创建成功");

 return "Created: " + username;
 }
}
```

**Service 示例（带链路追踪）**：

```java
package com.example.myapp.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class OrderService {

 private static final Logger logger = LoggerFactory.getLogger(OrderService.class);

 public void createOrder(String userId, String productId) {
 // 添加追踪 ID
 String traceId = UUID.randomUUID().toString();
 MDC.put("traceId", traceId);

 try {
 logger.info("开始创建订单, userId: {}, productId: {}", userId, productId);

 // 模拟业务逻辑
 checkInventory(productId);
 calculatePrice(productId);
 saveOrder(userId, productId);

 logger.info("订单创建成功");
 } catch (Exception e) {
 logger.error("订单创建失败", e);
 throw e;
 } finally {
 MDC.clear();
 }
 }

 private void checkInventory(String productId) {
 logger.debug("检查库存, productId: {}", productId);
 // 业务逻辑
 }

 private void calculatePrice(String productId) {
 logger.debug("计算价格, productId: {}", productId);
 // 业务逻辑
 }

 private void saveOrder(String userId, String productId) {
 logger.debug("保存订单, userId: {}, productId: {}", userId, productId);
 // 业务逻辑
 }
}
```

### 3.5 启动应用

```bash
# 打包
mvn clean package

# 运行
java -jar target/my-springboot-app.jar

# 或者直接运行
mvn spring-boot:run
```

**测试日志输出**：

```bash
# 发送请求
curl http://localhost:8080/api/users/123

# 查看 Logstash 日志，确认接收到日志
docker-compose logs -f logstash
```

---

## 4. 日志查询与分析

### 4.1 配置 Kibana

**访问 Kibana**：

浏览器打开：`http://localhost:5601`

**创建索引模式**：

1. 点击左侧菜单 `Management` → `Stack Management`
2. 点击 `Index Patterns` → `Create index pattern`
3. 输入索引模式：`springboot-logs-*`
4. 选择时间字段：`@timestamp`
5. 点击 `Create index pattern`

### 4.2 查看日志

**进入 Discover 页面**：

1. 点击左侧菜单 `Discover`
2. 选择刚才创建的索引模式：`springboot-logs-*`
3. 可以看到实时日志流

**常用搜索**：

```
# 搜索特定日志级别
level: "ERROR"

# 搜索特定关键字
message: "用户"

# 组合搜索
level: "ERROR" AND message: "订单"

# 搜索特定应用
app_name: "my-springboot-app"

# 时间范围搜索
@timestamp: [2024-01-01 TO 2024-01-31]
```

### 4.3 创建可视化图表

**错误统计图**：

1. 点击左侧菜单 `Visualize` → `Create visualization`
2. 选择 `Vertical bar`（柱状图）
3. 选择索引：`springboot-logs-*`
4. Y 轴：Count
5. X 轴：Date Histogram → `@timestamp`
6. 添加过滤器：`level: "ERROR"`
7. 保存

**日志级别分布饼图**：

1. 创建 `Pie chart`（饼图）
2. Slice by：`level.keyword`
3. 保存

### 4.4 创建 Dashboard

1. 点击左侧菜单 `Dashboard` → `Create dashboard`
2. 点击 `Add` 添加刚才创建的图表
3. 排列布局
4. 保存 Dashboard

---

## 5. 常见问题

### 5.1 Elasticsearch 启动失败

**问题**：容器启动后立即退出

**原因**：虚拟内存不足

**解决**：

```bash
sudo sysctl -w vm.max_map_count=262144
echo "vm.max_map_count=262144" | sudo tee -a /etc/sysctl.conf
```

### 5.2 Logstash 无法连接 Elasticsearch

**问题**：Logstash 日志显示连接失败

**原因**：Elasticsearch 还未完全启动

**解决**：

```bash
# 等待 Elasticsearch 完全启动后再启动 Logstash
docker-compose up -d elasticsearch
sleep 30
docker-compose up -d logstash kibana
```

### 5.3 Spring Boot 无法连接 Logstash

**问题**：应用日志显示连接超时

**检查步骤**：

```bash
# 1. 检查 Logstash 是否在监听 5000 端口
docker exec logstash netstat -tlnp | grep 5000

# 2. 检查防火墙
sudo ufw status
sudo ufw allow 5000/tcp

# 3. 测试连接
telnet localhost 5000

# 4. 查看 Logstash 日志
docker-compose logs -f logstash
```

**解决方案**：

在 `logback-spring.xml` 中增加重连配置：

```xml
<appender name="LOGSTASH" class="net.logstash.logback.appender.LogstashTcpSocketAppender">
 <destination>localhost:5000</destination>
 <reconnectionDelay>5 second</reconnectionDelay>
 <secondaryConnectionTTL>5 minute</secondaryConnectionTTL>
 <encoder class="net.logstash.logback.encoder.LogstashEncoder">
 <customFields>{"app_name":"my-springboot-app"}</customFields>
 </encoder>
</appender>
```

### 5.4 日志在 Kibana 中看不到

**检查步骤**：

```bash
# 1. 检查 Elasticsearch 中是否有数据
curl http://localhost:9200/_cat/indices?v

# 2. 查询索引数据
curl http://localhost:9200/springboot-logs-*/_search?pretty

# 3. 检查 Logstash pipeline
docker exec logstash cat /usr/share/logstash/pipeline/logstash.conf
```

**常见原因**：

1. 索引模式配置错误
2. 时间范围选择不对
3. 日志还未到达 Elasticsearch

### 5.5 日志丢失问题

**问题**：部分日志没有记录

**原因**：异步队列满了

**解决**：调整异步队列大小

```xml
<appender name="ASYNC_LOGSTASH" class="ch.qos.logback.classic.AsyncAppender">
 <appender-ref ref="LOGSTASH"/>
 <queueSize>1024</queueSize> <!-- 增加队列大小 -->
 <discardingThreshold>0</discardingThreshold> <!-- 不丢弃任何日志 -->
 <includeCallerData>false</includeCallerData> <!-- 提高性能 -->
</appender>
```

### 5.6 磁盘空间不足

**问题**：Elasticsearch 磁盘占用过大

**解决方案 1 - 设置索引生命周期**：

```bash
# 创建 ILM 策略（保留 7 天）
curl -X PUT "localhost:9200/_ilm/policy/springboot-logs-policy" -H 'Content-Type: application/json' -d'
{
 "policy": {
 "phases": {
 "hot": {
 "actions": {
 "rollover": {
 "max_age": "1d",
 "max_size": "50gb"
 }
 }
 },
 "delete": {
 "min_age": "7d",
 "actions": {
 "delete": {}
 }
 }
 }
 }
}'
```

**解决方案 2 - 手动删除旧索引**：

```bash
# 查看所有索引
curl http://localhost:9200/_cat/indices?v

# 删除指定日期的索引
curl -X DELETE http://localhost:9200/springboot-logs-2024.01.01
```

---

## 6. 生产环境优化

### 6.1 性能优化

**Elasticsearch 内存调整**：

```yaml
elasticsearch:
 environment:
 - "ES_JAVA_OPTS=-Xms2g -Xmx2g" # 根据服务器内存调整
```

**Logstash 性能优化**：

```text
input {
 tcp {
 port => 5000
 codec => json_lines
 threads => 4 # 增加处理线程
 }
}

filter {
 # 减少不必要的处理
}

output {
 elasticsearch {
 hosts => ["elasticsearch:9200"]
 index => "springboot-logs-%{+YYYY.MM.dd}"
 workers => 2 # 增加输出线程
 flush_size => 500
 idle_flush_time => 5
 }
}
```

### 6.2 安全配置

**启用 Elasticsearch 认证**：

```yaml
elasticsearch:
 environment:
 - xpack.security.enabled=true
 - ELASTIC_PASSWORD=your_password
```

**Kibana 配置认证**：

```yaml
kibana:
 environment:
 - ELASTICSEARCH_USERNAME=elastic
 - ELASTICSEARCH_PASSWORD=your_password
```

### 6.3 高可用部署

**Elasticsearch 集群**：

```yaml
services:
 es01:
 image: docker.elastic.co/elasticsearch/elasticsearch:8.11.0
 environment:
 - node.name=es01
 - cluster.name=elk-cluster
 - discovery.seed_hosts=es02,es03
 - cluster.initial_master_nodes=es01,es02,es03

 es02:
 image: docker.elastic.co/elasticsearch/elasticsearch:8.11.0
 environment:
 - node.name=es02
 - cluster.name=elk-cluster
 - discovery.seed_hosts=es01,es03
 - cluster.initial_master_nodes=es01,es02,es03

 es03:
 image: docker.elastic.co/elasticsearch/elasticsearch:8.11.0
 environment:
 - node.name=es03
 - cluster.name=elk-cluster
 - discovery.seed_hosts=es01,es02
 - cluster.initial_master_nodes=es01,es02,es03
```

---

## 7. 常用命令汇总

### Docker 相关

```bash
# 启动所有服务
docker-compose up -d

# 停止所有服务
docker-compose down

# 重启服务
docker-compose restart

# 查看日志
docker-compose logs -f

# 查看服务状态
docker-compose ps

# 进入容器
docker exec -it elasticsearch bash
docker exec -it logstash bash
docker exec -it kibana bash
```

### Elasticsearch 相关

```bash
# 查看集群健康状态
curl http://localhost:9200/_cluster/health?pretty

# 查看所有索引
curl http://localhost:9200/_cat/indices?v

# 查看索引数据
curl http://localhost:9200/springboot-logs-*/_search?pretty

# 删除索引
curl -X DELETE http://localhost:9200/springboot-logs-2024.01.01

# 查看节点信息
curl http://localhost:9200/_cat/nodes?v
```

---

## 8. 总结

通过本文档，你应该能够：

1. 使用 Docker 快速部署 ELK Stack
2. 配置 Spring Boot 应用接入 ELK
3. 在 Kibana 中查询和分析日志
4. 解决常见问题
5. 进行生产环境优化

**最佳实践**：

1. 使用异步 Appender 避免日志影响性能
2. 合理设置日志级别（生产环境用 INFO）
3. 定期清理旧索引，避免磁盘占满
4. 使用 MDC 添加链路追踪 ID
5. 在关键业务节点记录日志
6. 日志中包含必要的上下文信息（用户 ID、订单 ID 等）

**参考资源**：

- [Elasticsearch 官方文档](https://www.elastic.co/guide/en/elasticsearch/reference/current/index.html)
- [Logstash 官方文档](https://www.elastic.co/guide/en/logstash/current/index.html)
- [Kibana 官方文档](https://www.elastic.co/guide/en/kibana/current/index.html)
- [Logstash Logback Encoder](https://github.com/logfellow/logstash-logback-encoder)

---
