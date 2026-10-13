---
title: FlowX 产品文档
---


# FlowX 产品文档

FlowX 是一个面向业务能力组合的可视化流程编排引擎。用户通过拖拽节点、配置参数和连接流程，将已有系统能力组合成新的业务流程。


## 前言



## 外层系统
1. 前端流程设计器
2. 外部接口

## 中层
1. 转阶层（将前端或者外部接口的参数丢给流程引擎）

## 流程引擎子系统
├── 流程定义系统
├── 流程实例系统
├── 节点系统
├── 流转系统
├── 状态系统
├── 调度系统
├── 执行系统
├── 队列系统
├── 参数系统
├── 上下文系统
├── 文件管理系统
├── 校验系统
├── 事件系统
├── 异常与恢复系统
└── 历史与审计系统



## 业务架构

### 用户角度
1. 用户
2. 用户设计流程引擎
3. 流程校验
4. 流程发布
5. 流程启动
6. 流程运行
7. 流程迭代或流转
8. 流程结束

### 管理员角度


## 技术架构
1. 


## 

## 触发器
流程启动来源

├── 用户触发
│    └── 用户在页面点击「运行」
│
├── API 触发
│    └── 外部系统调用 FlowX API
│
├── 消息触发
│    └── RabbitMQ / Kafka / Redis Stream 消息
│
├── 定时触发
│    └── Cron / Scheduler
│
└── 事件触发
     └── 某个业务事件发生



## 变量系统
GraphRuntimeState = 一次流程运行时的大状态
VariablePool      = 变量池，负责存取变量
Segment           = 值的包装器，统一 text/markdown/log/to_object 行为
Variable          = Segment + name/id/selector 等元信息
Selector          = 变量地址，例如 [node_id, variable_name]

#### 为什么需要 Segment
带类型、带展示规则、带来源位置的值

#### 变量API
根据节点id获取值
根据id + 变量 + 值 + 元数据


## 队列系统


## 工人系统
哪些节点真正去执行，以及同时能执行多少节点。
1. Workpool：管理这些 Worker 的容器/调度层。扩缩容，并发限制，空闲 / 忙碌管理，Worker 数量控制
2. Worker

w

## Node生成器
用于生成Node用于 woker 执行任务，如果没有 NodeFactory，Graph 就得知道每种节点怎么创建，整个图引擎会和业务节点强耦合。

## Node
执行逻辑

## 重点的LLMNode
LLMNode 做的是：从变量池取变量 -> 渲染 prompt -> 调模型 -> 流式吐 chunk -> 最终把模型结果变成节点 outputs。


## Dispatch
Dispatcher 是 事件消费者 + 调度推进器。

## EventHandler

Dispatcher 从 event_queue 拿事件，但 Dispatcher 自己不细看事件内容，它只是转交：self._event_handler.dispatch(event)
然后 EventHandler 根据事件类型做不同处理。

1. 标记这个节点执行成功
2. 统计 token 用量
3. 把 outputs 写入 VariablePool
4. 通知 response_coordinator 处理流式输出顺序
5. 调用 EdgeProcessor 处理出边
6. 得到 ready 的下游节点
7. 把下游节点放入 ready_queue
8. 收集这个事件，给外层响应/日志/持久化使用

## event_queue （事件队列） 和 ready_queue（待执行队列）
### 进程内内存队列
使用轻量队列

### 为什么不用 RabbitMQ 这种传统队列？
1. 因为这两个队列是 单次 workflow run 内部的微调度队列，不是系统级任务队列。


### 大量流程中如何隔离？
每次 workflow run 都有自己的一套 GraphEngine 实例和队列实例。

### 如果我有一个耗时任务怎么办
比如主程序不想自己等一个耗时任务完成，
用户点击“运行一个很耗时的 workflow”
  -> API 收到请求
  -> API 把任务发给 Celery
  -> Redis/RabbitMQ 保存这个任务
  -> Celery worker 取走任务并执行
  -> 执行完写数据库

  主要负责 workflow run 级别的异步调度。


这个是很头痛的

## 通用外部接口触发
为了解决调用三方平台，三方平台如何触发继续执行


## 高级功能 

### IF / 条件分支
1. IfElseNode 负责“判断”
2. ConditionProcessor 负责“比较”
3. VariablePool 负责“提供变量”
4. EdgeProcessor 负责“走哪条边”
5. EventHandler 负责“把这些串起来”

IfElseNode.run()
  -> 返回 edge_source_handle = selected_case_id

EventHandler 收到 NodeRunSucceededEvent
  -> 发现这个节点是 BRANCH
  -> 调用 EdgeProcessor.handle_branch_completion(...)

EdgeProcessor
  -> 找出 source_handle == selected_case_id 的出边
  -> 选中边标记 TAKEN
  -> 未选中边标记 SKIPPED
  -> 选中分支的下游节点进入 ready_queue


### 并行 / 汇聚

#### 并行
EdgeProcessor
GraphStateManager
ready_queue
WorkerPool
Dispatcher/EventHandler

多个节点同时 ready + WorkerPool 多线程执行

#### 汇聚
A 完成后：
A -> D = TAKEN
B -> D = UNKNOWN
D 不 ready

B 完成后：
A -> D = TAKEN
B -> D = TAKEN
D ready


#### IfElse 分支汇聚时怎么处理？

汇聚节点不要求所有入边 TAKEN
只要求所有入边有结果，并且至少一条 TAKEN

并行：
一个节点成功后，多条出边都 TAKEN，下游多个节点进入 ready_queue。

汇聚（扩展）：
一个节点的所有入边都不再 UNKNOWN，且至少一条 TAKEN，它就 ready。


#### 单节点调试

单节点调试 = 构造最小图 + 注入变量池 + 只执行目标节点。


### Iteration / Loop
这两者都是“重复执行”的控制节点。
Iteration：遍历一个数组，每个 item 跑一次子流程
Loop：按条件反复跑，直到满足退出条件
区别很简单：
Iteration = for each item
Loop      = while condition

### Human Input / Pause-Resume
这是“流程中途停下来等人”的机制。
比如某个节点需要人工确认：
节点执行到一半
  -> 产出 pause reason
  -> workflow 暂停
  -> 保存当前运行状态
  -> 等用户补输入
  -> 再恢复继续跑
它不是重新开始跑，而是从保存的状态接着往下跑。

### 并行
并行不是单独一个节点类型，而是图结构决定的。
Start
  ├─> A
  ├─> B
  └─> C
如果 A/B/C 都 ready，WorkerPool 就可能同时执行它们。
### 子图
子图就是“一个节点里又跑了一张小流程图”。
典型就是：
主图
  -> Iteration
       -> 子图
  -> Loop
       -> 子图
也就是图里套图。
Dify 里这靠 child_engine_builder 和 GraphRuntimeState.create_child_engine() 做。
简单说：
父图负责调度
子图负责局部执行


### 内部状态
这指的是流程运行过程中，不只是“变量值”，还会保存很多状态：
node state        = UNKNOWN / TAKEN / SKIPPED
edge state        = UNKNOWN / TAKEN / SKIPPED
graph execution   = running / paused / failed / completed
paused nodes      = 哪些节点等着恢复
deferred nodes    = 暂停时已 ready、但先别跑的节点
variable pool     = 当前变量值
outputs           = 最终输出
所以 Dify 不是只记“结果”，它记的是整个流程跑到哪一步了。
### 循环执行
循环执行本质上就是：
执行一轮
  -> 判断还要不要继续
  -> 继续就把某些节点重新入队
  -> 再执行下一轮
Iteration 和 Loop 都是这个思想，只是退出条件不同。


### 从中间节点开始




### 人工介入


### 用户任务


### 暂停


### 跳过


### 重试

### 回退

### 重跑



