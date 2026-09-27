---
title: FlowX 研发设计文档
---

# 技术架构

FlowX 整体采用客户端、Web 端、Server 端、Engine 核心和 Sandbox 组合的架构设计。

其中，客户端和 Web 端共同提供完整的流程设计与运行能力，包括流程编排、节点配置、流程调试、流程运行、实例查看、运行监控以及扩展节点使用等功能。

客户端并不是 Web 端能力的补充，也不是必须安装的组件，而是 FlowX 提供的一种可选使用方式。用户可以根据自己的使用场景选择直接通过浏览器使用 Web 端，或者安装桌面客户端进行流程设计和运行。

客户端和 Web 端共享统一的流程 DSL、节点定义、扩展体系、API 以及服务端流程引擎，因此同一个流程可以在两端打开、编辑、运行和管理，保证流程定义和执行模型完全一致。

## 客户端

FlowX 客户端定位为一个面向流程开发和调试的桌面工作台。客户端主要负责流程的可视化设计、本地文件管理、流程校验、调试以及本地或远程运行。

| 技术栈 | 作用 |
| --- | --- |
| Tauri 2 | 桌面客户端框架，负责窗口、菜单栏、本地文件访问、系统能力和自动更新 |
| React | 构建客户端界面和复杂交互 |
| TypeScript | 提供前端类型约束，提高复杂流程编辑器的可维护性 |
| React Flow | 实现流程画布、节点、连线、拖拽、缩放、框选等能力 |
| ELK.js | 提供 DAG 和复杂流程的自动布局能力 |
| Rust | 负责本地文件访问、DSL 解析、本地运行环境以及性能敏感能力 |
| Monaco Editor | 用于 YAML、JSON、DSL、脚本等内容的编辑 |
| Zustand | 管理流程画布、节点选择、编辑状态等客户端状态 |

## Web 端

FlowX Web 端是 FlowX 的浏览器使用形态，无需安装客户端即可完成完整的流程设计、运行和管理。

| 技术栈 | 作用 |
| --- | --- |
| React | Web 端核心 UI 框架 |
| TypeScript | 提供类型约束和工程可维护性 |
| Vite | Web 项目构建和开发工具 |
| React Router | Web 页面路由管理 |
| React Flow | 实现在线流程设计画布 |
| ELK.js | 提供流程图自动布局能力 |
| Zustand | 管理流程编辑器和页面本地状态 |
| TanStack Query | 管理服务端请求、缓存、刷新和请求状态 |
| Ant Design | 提供表格、表单、弹窗、抽屉等基础管理组件 |
| Monaco Editor | 提供 DSL、脚本和表达式编辑能力 |
| ECharts | 用于流程运行、调度、Worker 等监控数据展示 |
| Tailwind CSS | 构建 FlowX 自定义视觉样式和流程设计器 UI |

## Server 端

FlowX Server 是整个流程平台的服务层，负责流程定义管理、实例创建、状态持久化、用户请求处理、Worker 管理、扩展管理以及运行数据查询。

| 技术栈 | 作用 |
| --- | --- |
| Go | Server 端主要开发语言 |
| Gin | 提供 HTTP API 服务 |
| GORM / sqlc | 数据访问和数据库操作 |
| MySQL / PostgreSQL | 持久化流程定义、实例、节点执行记录等核心数据 |
| Redis | 缓存、分布式协调、Worker 心跳、短期运行状态等 |
| RocketMq | 用于任务分发、异步事件以及 Worker 队列 |
| MinIO / S3 | 存储流程中的文件和大文件数据 |
| WebSocket / SSE | 向客户端和 Web 端实时推送流程运行状态和事件 |
| OpenTelemetry | 提供分布式链路追踪和可观测性能力 |
| Prometheus | 收集 FlowX 运行指标 |
| Zap | 提供高性能结构化日志 |

## Engine 核心

FlowX Engine 是服务端流程执行的核心模块，主要负责流程解析、运行状态管理、节点调度、任务分发、事件驱动以及流程恢复。

| 核心组件 | 作用 |
| --- | --- |
| Go | Engine 核心开发语言，负责流程调度、状态推进和并发控制 |
| DAG / Graph Model | 描述流程节点、连接关系以及节点之间的依赖关系 |
| Scheduler | 根据当前流程状态计算下一批可以执行的节点 |
| RuntimeState | 保存流程实例、节点状态以及当前运行进度 |
| VariablePool | 管理流程输入、节点输入输出、流程变量和运行上下文 |
| ReadyQueue | 保存已经满足执行条件、等待 Worker 执行的任务 |
| WorkerPool | 管理并发执行节点任务的 Worker |
| Event Bus | 负责节点开始、完成、失败、重试以及流程状态变化等事件传递 |
| Command Bus | 负责暂停、继续、停止、重试、跳过节点等运行控制命令 |
| Timer / Wait | 支持定时等待、人工等待、Webhook 回调和长时间流程挂起恢复 |
| Extension Registry | 管理节点定义、节点版本和 Runtime，实现节点动态扩展 |
| Persistence | 持久化流程实例、节点执行记录、变量和运行状态，支持故障恢复 |

Engine 本身只负责 **流程编排、状态推进和调度**，具体节点如何执行由 Worker 或对应 Runtime 完成。

## Sandbox

FlowX Sandbox 主要负责运行用户自定义代码和不受信任的脚本，为 Code Node、Script Node 以及用户扩展节点提供隔离的执行环境。

| 技术栈 | 作用 |
| --- | --- |
| Rust | 实现 Sandbox 核心服务，负责进程管理、资源限制和安全控制 |
| Docker / Container Runtime | 为不同任务创建独立的执行环境 |
| Linux Namespace | 隔离进程、网络、文件系统等系统资源 |
| cgroups | 限制 CPU、内存等资源使用 |
| Seccomp | 限制 Sandbox 中允许调用的系统调用 |
| OverlayFS / 临时目录 | 为每次任务提供独立的文件运行环境 |
| gRPC / HTTP | 用于 FlowX Worker 与 Sandbox 之间的任务调用和结果返回 |

Sandbox 不负责流程调度，只负责接收代码、创建隔离环境、执行代码并返回结果。
