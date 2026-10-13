---
title: Dify 读源码的第一步
icon: route
---

# Dify 读源码的第一步

读 Dify 源码的第一步，不是马上打开某个类、某个函数，也不是急着画完整架构图，而是先把项目跑起来。源码只有真正运行起来以后，才会从一堆静态文件变成一个可以观察、可以验证、可以追问的系统。

很多时候我们读不懂源码，并不是因为源码本身有多神秘，而是因为缺少一个能反复确认问题的环境。比如一个 Workflow 是怎么启动的，节点是什么时候进入执行状态的，变量池在哪里被读写，事件又是怎样一步步推动流程继续向前的，这些问题如果只靠阅读，很容易停留在猜测；如果能把项目跑起来，就可以一边看代码，一边用真实请求和真实页面去验证自己的理解。

把项目跑起来也意味着要具备一定基础。至少需要知道 Dify 的整体组成，包括前端、API 服务、Worker、数据库、Redis、向量库、模型配置等模块分别承担什么职责。还需要熟悉基本的开发环境、Docker、日志查看、接口调用和断点调试。基础不是为了背概念，而是为了遇到报错时能判断问题大概出在哪里，不至于刚开始就被环境卡住。

调试是吸收源码最好的工具之一。读源码时可以先选择一个很小的入口，比如创建一个简单应用、运行一次 Workflow、触发一个 LLM 节点或 HTTP 节点，然后顺着请求链路打断点、看调用栈、观察变量变化。这样读到的不是孤立的代码片段，而是一条正在发生的执行路径。

真正有效的源码阅读，往往不是一次性读完全部文件，而是围绕一个问题反复走通：这个功能从哪里进来，中间经过哪些对象，状态在哪里变化，结果又从哪里返回。每走通一条链路，就做一次总结，把关键类、关键方法、关键数据结构和自己的理解写下来。总结不是读完之后的装饰，而是把源码变成自己知识的一部分。

所以，Dify 源码阅读的第一步可以概括为：先跑起来，再带着问题调试，最后把执行链路总结成自己的语言。能运行，才能观察；能调试，才能验证；能总结，才算真正吸收。


## 拉取
从官方仓库拉取 Dify 源码：

```bash
git clone https://github.com/langgenius/graphon?utm_source=chatgpt.com
cd graphon
```

建议先直接阅读 main 分支：

```bash
git checkout main
```

为什么先看 main？

因为我们的目标不是维护某一个历史版本，而是理解 Dify 当前整体架构和 Workflow 的实现思路。

当然，main 分支变化会比较快，所以在真正深入源码以后，最好记录当前 commit：

```bash
git rev-parse HEAD
```

后面所有源码分析都基于同一个 commit，避免因为代码更新导致目录、类名发生变化。

## 读README.md 寻找启动方式
拉取源码以后，不要第一时间进入某个目录开始搜类。第一步应该先阅读：**README.md**,重点不是把 README 全部读完，而是寻找几个信息：

- 项目是做什么的
- 有哪些核心模块
- 推荐如何部署
- 本地开发如何启动
- 依赖哪些中间件
- 前后端分别在哪里

源码阅读和普通使用项目不一样。我们的目的不是：“照着文档把 Dify 安装起来。”而是通过启动过程建立对整个项目结构的第一印象。

## graphon 的 CLA.md
这个是 CLA，Contributor License Agreement，贡献者许可协议。

它不是在说“你用了 Dify 就必须签”，而是在说：
:::info
如果你准备给 LangGenius / Dify 提交代码、文档、PR 等贡献，那么你需要同意这份协议。
:::
它的核心目的，是把“你贡献进去的代码，LangGenius 到底有没有权利长期使用、修改、分发”这件事提前说清楚。


## graphon 的 CONTRIBUTING.md


文档描述:你想在本地开发 Graphon、改源码、跑测试、提交 PR，需要遵守什么工具链和流程。


## grahon 的 MIGRATION.md

文档描述：引擎底层方法的名称变更说明


## grahon 的 README.md

Graphon 是 Dify 抽离出来的通用图执行引擎：Graph 描述流程，Engine 负责调度，Queue 保存待执行任务，Worker 执行节点，RuntimeState 保存状态，VariablePool 传递数据，Event 驱动流程继续往下走。


## 如何启动


### 安装


### 启动

1. 启动完整示例
```python
just dev
source .venv/bin/activate

cd examples/slim_llm
cp credentials.example.json credentials.json

python3 code.py "Reply with only the word Graphon."
```

这个会跑完整示例：

start -> llm -> answer

前提是你已经配置好 credentials.json 和 Slim。

2. 启动测试调试

先初始化一次：
```python

just dev
source .venv/bin/activate

```
然后运行测试：
```python

uv run pytest
```

如果只想调某一个测试：

```python
uv run pytest tests/xxx/test_xxx.py -k xxx
```
如果目的是读引擎源码，优先用第二种，因为更容易在 Engine.run()、Worker、Event 这些地方打断点。

