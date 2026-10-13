---
title: Dify 源码
icon: bot
---

# Dify 源码

Dify 公司 **LangGenius, Inc.** 是一家注册于美国特拉华州的公司，Dify 是它提供的 AI 应用开发平台品牌。Dify 试图在流程编排能力之上整合 LLM、RAG、Agent、Tool 等 AI 能力，让开发者能够以更低的门槛构建复杂 AI 应用。

## Dify

Dify 的工作流执行机制本质上是一个基于图结构和事件驱动的执行引擎。

它能够把一个完整任务拆分为多个节点，并根据节点之间的连接关系决定后续执行路径，同时支持条件分支、并行执行、循环、异常处理、AI 节点等能力。

Dify 的 Workflow Engine 并不以传统 BPM 场景为主要目标。例如 Camunda、Activiti、Flowable。传统 BPM 引擎更多面向审批流、业务流程建模、人工任务、流程状态管理等场景，而 Dify 更偏向于：

1. AI 应用编排
2. 数据处理流程
3. 工具调用
4. 模型调用
5. 条件判断
5. 多节点协同执行

因此，如果从执行模型来看，Dify 更接近一个：面向 AI 应用的图执行引擎。学习**Dify**的源码是为了吸收流程引擎设计的思想，借鉴思想之后设计一套能过优化 dify 缺点的流程引擎。最后预留AI 扩展为后续支撑

## 什么是工作流引擎
工作流引擎是一类用于定义、执行、管理和监控业务流程的软件系统。它要解决的核心问题并不是“调用几个接口”，而是：如何让一组具有依赖关系的任务，按照预先定义的规则正确、有序、可靠地执行。

例如一个简单的业务流程：
```mermaid
flowchart LR
    A[提交订单] --> B[检查库存]
    B --> C[判断库存是否充足]
    C -- 是 --> D[扣减库存]
    D --> E[创建物流单]
    C -- 否 --> F[通知用户]
```

如果只是简单场景，我们完全可以直接通过代码写死：
```java

checkStock();
if (enough) {
    reduceStock();
    createDelivery();
} else {
    notifyUser();
}
```
伴随着业务越来越复杂，可能逐渐出现：
| 功能 | 描述 |
| ---- | ---- |
| 条件分支 | 根据条件决定后续执行路径 |
| 并行执行 | 多个节点同时执行以提高吞吐 |
| 任务重试 | 失败后自动重试策略 |
| 失败补偿 | 出错时执行补偿操作以恢复一致性 |
| 人工审批 | 支持人工干预与审批流 |
| 定时任务 | 支持按时间触发的节点 |
| 暂停 | 能够暂停流程执行 |
| 恢复 | 暂停后可恢复执行 |
| 节点跳转 | 支持流程中节点间跳转 |
| 循环 | 支持循环执行节点或子流程 |
| 子流程 | 支持将流程封装为子流程重用 |
| 任务状态记录 | 记录任务执行状态以便审计 |
| 运行历史 | 保存流程运行历史用于回溯与分析 |
| 现场恢复 | 在进程异常、服务重启或节点中断后，根据持久化状态恢复未完成流程 |

这时候如果所有逻辑都直接写在业务代码中，代码会变得非常复杂。维护非常的困难，因此，工作流引擎实际上是在帮助业务系统管理：任务之间的关系和任务执行过程中的状态。

## 流程引擎管理了什么

流程引擎是一个非常通用的系统。在设计流程引擎时，一个很重要的原则是：流程引擎负责管理流程本身，而不应该把具体业务逻辑耦合进引擎核心。 例如，流程引擎可以负责：

当前流程执行到哪个节点 某个节点是否已经执行完成 下一步应该执行哪个节点 某个分支是否满足条件 多个并行节点什么时候可以继续汇聚 流程失败后是否需要重试 流程暂停后应该从哪里恢复

但是它不应该关心：

订单金额是多少 用户是谁 商品库存是多少 AI 模型具体返回了什么业务结果

这些属于业务系统或者节点执行器本身的职责。

所以，从引擎核心来看，一般主要管理以下四个方向：

1. 流程定义
2. 流程实例
3. 流程状态
4. 流程流转

在现代图执行引擎中，这四个基础概念仍然存在，只是会进一步细化为 Graph、Runtime State、Queue、Worker、Event、VariablePool 等运行时对象。


### 流程定义
流程定义描述的是：这个流程应该如何执行。它本质上是一个模板。这里描述的不是某一次具体订单的执行情况，而是整个流程的结构和规则。

### 流程实例

流程定义只是模板，本身不会真正运行。当一个流程被启动时，就会创建一个对应的：流程实例，一个流程定义可以产生很多个流程实例。

### 流程状态
流程启动以后，引擎必须知道：现在执行到哪里了。这就是流程状态需要解决的问题。所以状态可以理解成：流程运行时的记忆。

### 流程流转
流程流转解决的是流程引擎最核心的问题之一：当前节点执行完成以后，下一步应该执行谁？

## Dify 现代化架构：图执行引擎

在正式阅读 Dify 流程引擎源码之前，需要先了解一个问题：

> 为什么要先了解流程引擎的架构？

因为“流程引擎”并不是只有一种实现方式。

不同流程引擎面对的业务场景不同，其内部对于流程状态、节点调度、并行执行、任务恢复以及分布式执行的处理方式也完全不同。

例如传统审批系统更加关注：

* 当前流程执行到哪个环节
* 当前是谁审批
* 审批通过以后进入什么状态
* 会签、驳回、转办如何处理

而 AI Workflow 更加关注：

* 哪些节点已经满足执行条件
* 哪些节点可以并行执行
* 节点输出如何成为下游节点输入
* 条件分支应该选择哪条 Edge
* Loop、Iteration 如何执行
* 节点失败以后如何重试或走异常分支
* 大量节点如何进行并发调度

因此，在研究 Dify 之前，需要先知道目前流程引擎大概存在哪些主要架构思想。

### 流程引擎中常见的架构思想

| 架构                 | 核心思想                            | 典型场景                   |
| ------------------ | ------------------------------- | ---------------------- |
| 状态机型流程引擎           | 通过 State Transition 推进流程        | 订单、工单、状态流转             |
| Token / BPMN 型流程引擎 | Token 在流程节点之间流转                 | 审批、企业 BPM              |
| DAG / 图调度型流程引擎     | 根据 Node 与 Edge 的依赖关系调度节点        | AI Workflow、数据处理、CI/CD |
| 事件驱动型流程引擎          | 节点执行产生 Event，由 Event 推动流程继续执行   | 异步、分布式 Workflow        |
| Queue + Worker 架构  | Engine 生成任务，Worker 并发消费任务       | 大规模任务执行                |
| Durable Execution  | 保存事件历史，通过 Replay 恢复 Workflow 状态 | 长流程、高可靠任务              |
| Actor 型流程架构        | 每个执行对象拥有独立状态，通过 Message 通信      | 大规模分布式状态系统             |

这些架构并不是互斥关系。

现代流程引擎通常不会只选择其中一种，而是根据自身场景，把多种架构思想组合起来。

例如一个现代流程引擎很可能同时具备 Graph、State、Event、Queue、Worker 和 Persistence。

也就是说：

```mermaid
flowchart TD
    A[Workflow Graph] --> B[Graph Engine]

    B --> C[Runtime State]
    B --> D[Ready Queue]

    D --> E[Worker]

    E --> F[Node Execution]

    F --> G[Event]

    G --> B

    C --> H[Persistence]
```

图负责描述流程结构，状态负责记录当前执行到了哪里，Queue 负责保存等待执行的任务，Worker 负责真正执行节点，Event 负责把执行结果重新反馈给流程引擎。

这些能力组合起来，才能支撑一个真正复杂的现代流程引擎。Dify 选择了组合的方式：Dify 的 Workflow Engine 本质上是一个以图结构为执行模型、以事件机制为推进方式的流程引擎、
Queue、Worker、Runtime State、VariablePool 等能力，则承担执行调度、并发、状态保存和数据传递等职责。
---

## 为什么 Dify 采用图执行引擎

Dify 面对的不是只有 A → B → C → D 这样的线性流程。

一个真正的 Dify Workflow 可能是：

```mermaid
flowchart LR
    A[Start] --> B[LLM]

    B --> C{If / Else}

    C -->|A| D[HTTP]
    C -->|B| E[Knowledge Retrieval]

    D --> F[LLM]
    E --> F

    F --> G[End]
```

甚至还可能存在并行、条件、Loop、Iteration、Tool、Human Input、LLM、HTTP、知识库、变量聚合、变量赋值等能力。

因此它需要解决的核心问题不再只是“下一步执行谁”，而是当前哪些节点满足执行条件、哪些节点可以并行、某一条 Edge 是否应该被执行、节点失败以后应该怎么办、Loop 和 Iteration 当前执行到哪里，以及节点执行完成以后哪些下游节点可以进入 Ready 状态。

这种问题使用 Graph 来描述会更加自然。

---

## Dify 并不是只有 Node + Edge

这是理解 Dify 非常重要的一点。

Dify 虽然采用图执行引擎，但并不意味着它内部只有 Node + Edge。当前 Dify 使用的 Graphon 本身就是一个组合式执行架构。

Graphon 官方将其描述为面向 Agentic AI Workflow 的 Python 图执行引擎，并明确包含：

* Queue-based GraphEngine orchestration
* Event-driven execution
* Graph parsing 与 validation
* GraphRuntimeState
* VariablePool
* Worker / orchestration
* Command Channel
* 可扩展 Engine Layer

也就是说，Dify 当前的流程执行体系本质上已经融合了：

```mermaid
flowchart TD
    A[Graph Architecture]

    A --> B[Graph / Node / Edge]
    A --> C[Runtime State]
    A --> D[Queue]
    A --> E[Worker]
    A --> F[Event]
    A --> G[Command Channel]
    A --> H[Variable Pool]
```

Graph 负责描述流程关系，Runtime State 负责保存本次 Workflow 的执行状态，VariablePool 负责节点之间的数据传递，Queue 负责保存等待执行的节点任务，Worker 负责并发执行节点，Event 负责将节点执行结果反馈给 GraphEngine，Command Channel 则负责 Stop、Pause、Resume、Human Input 等外部控制能力。

Graphon 官方目前明确说明其 GraphEngine 采用 Queue-based orchestration 和 Event-driven execution，同时具有共享 Runtime State、VariablePool 以及外部 Command Channel 等机制。

Dify 当前源码也已经直接使用 Graphon 提供的 `GraphEngineManager`、`GraphRuntimeState`、`VariablePool` 和 Graph Events 来驱动 Workflow 执行。

---

## Dify 可以理解成哪几种架构的组合

如果把前面的流程引擎架构分类重新拿回来，可以发现 Dify 并不能简单归类成 DAG 流程引擎。更加准确的理解应该是：

| 架构思想           | Dify 中的体现                          |
| -------------- | ---------------------------------- |
| 图执行            | Node、Edge、Graph                    |
| 状态管理           | GraphRuntimeState                  |
| 变量运行时          | VariablePool                       |
| Queue + Worker | Queue-based GraphEngine            |
| 事件驱动           | Graph Event / Node Event           |
| Command 模型     | Command Channel                    |
| 插件式架构          | GraphEngine Layer / Node Extension |

因此可以把 Dify 的流程引擎概括成：

> **以 Graph 为流程表达模型，以 RuntimeState 保存执行状态，以 Queue + Worker 完成节点调度，以 Event 驱动图继续向前推进，并通过 VariablePool 完成节点之间数据传递的组合式图执行引擎。**

---

## 为什么现代流程引擎越来越倾向组合式架构

如果只使用单一架构，很容易出现能力边界。

例如单纯状态机的状态管理很清晰，但是复杂并行 Graph 会越来越难维护。单纯 DAG 的依赖关系很好处理，但是暂停、恢复、Human Input、长时间等待、外部事件又需要额外状态机制。单纯 Queue + Worker 的并发执行很强，但是 Queue 并不知道下一步应该执行哪个节点。单纯 Event Driven 的系统解耦很好，但是仍然需要 Graph、State 和 Scheduler 来决定 Event 发生以后应该做什么。

因此现代流程引擎最终通常会演变成：

```mermaid
flowchart LR
    A[Graph] --> B[State]

    B --> C[Scheduler]

    C --> D[Queue]

    D --> E[Worker]

    E --> F[Event]

    F --> B
```

不同架构分别解决不同问题：Graph 解决流程结构问题，State 解决运行状态问题，Scheduler 解决下一步执行什么的问题，Queue 解决任务等待和解耦问题，Worker 解决并发执行问题，Event 解决执行结果反馈问题。

最终它们组合形成一个完整的流程执行闭环。

---

## 为什么学习 Dify 要先理解这些架构

阅读 Dify 源码时会不断遇到 Graph、GraphEngine、GraphRuntimeState、VariablePool、GraphEvent、NodeEvent、Queue、Worker、Command Channel、Layer 等概念。如果只从类、函数、方法层面阅读，会感觉“为什么需要这么多对象”；但从流程引擎架构角度理解以后就会发现，它们其实分别在解决流程引擎中的不同问题。

最终阅读 Dify 的思路也应该从“这个类是干什么的”，提升到“它在整个流程执行模型里面承担什么职责”。

这也是研究 Dify 图引擎最重要的意义。

因为真正值得学习的并不是 Dify 某一个 Python 类怎么写，而是 Dify 如何把 Graph、State、Queue、Worker、Event、Variable 等不同架构思想组合起来，最终形成一个可以支持条件、并行、循环、AI 节点和复杂 Workflow 的现代流程执行引擎。

## Dify 源码地址

Dify 主项目源码：

[Dify GitHub 源码](https://github.com/langgenius/dify?utm_source=chatgpt.com)

主要包含：

* Web 前端
* API 服务
* Workflow 业务层
* 节点实现与 Dify 适配
* 模型、知识库、插件等完整平台能力

---

## Dify 流程引擎源码地址

Dify 当前底层图执行引擎已经独立为 **Graphon**：

[Graphon GitHub 源码](https://github.com/langgenius/graphon?utm_source=chatgpt.com)

Graphon 是 Dify 使用的 Python 图执行引擎，主要包含：

* GraphEngine
* GraphRuntimeState
* VariablePool
* Node
* Edge
* Queue
* Event
* Command Channel
* 图解析与校验
* 节点调度与执行

如果要研究 **Dify 流程引擎真正是怎么执行 DAG 的**，建议优先阅读 Graphon。

---

## Dify Workflow 业务层源码

Dify 自己仍然保留 Workflow 业务适配层：

[Dify Workflow 源码目录](https://github.com/langgenius/dify/tree/main/api/core/workflow?utm_source=chatgpt.com)

这里主要负责：

* Dify 节点实现与适配
* NodeFactory
* Workflow Runtime
* System Variables
* Human Input
* Dify 与 Graphon 的桥接
* 模型、工具、知识库等 Dify 特有能力接入

因此现在可以简单理解为：Dify 的 `api/core/workflow` 负责 Workflow 业务适配，Graphon 负责通用 Graph Execution Engine。

如果目的是学习 **流程引擎架构本身**，建议优先看 Graphon；如果目的是学习 Dify 如何把 AI、LLM、工具、变量、知识库节点接入流程引擎，则重点看 `dify/api/core/workflow`。



## 目标
目标阅读的是 [Graphon GitHub 源码](https://github.com/langgenius/graphon?utm_source=chatgpt.com)，新版本的dify，单独将引擎抽离到了一个新的仓库，我们只需要重点研究它底层的流程执行机制。
