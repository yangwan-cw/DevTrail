# DevTrail
![VuePress](https://img.shields.io/badge/VuePress-2-3EAF7C?logo=vuedotjs&logoColor=white)
![VuePress Theme Hope](https://img.shields.io/badge/vuepress--theme--hope-2-3EAF7C?logo=vuedotjs&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white)
![Go](https://img.shields.io/badge/Go-00ADD8?logo=go&logoColor=white)
![Rust](https://img.shields.io/badge/Rust-000000?logo=rust&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-blue)

基于 VuePress、vuepress-theme-hope、Tailwind CSS、Go 与 Rust 构建，记录我在全栈开发、算法、AI、DevOps 与项目实践中的学习过程、技术思考与成长足迹。

## 前言
在开发 DevTrail 之前，我曾使用 `vuepress-home-theme` 搭建过一个个人技术网站，用来记录学习过程中积累的文章、笔记与实践经验。

随着内容不断增加，我逐渐发现原有网站在页面设计、内容组织、学习路线、交互体验和功能扩展等方面存在一些限制，最终呈现出来的效果也没有达到我的预期。

因此，我决定重新设计并开发 DevTrail。

DevTrail 不只是一个用于存放技术文章的网站，更是我个人开发生涯的长期记录。这里会涵盖全栈开发、算法、AI、DevOps、系统架构、项目实践、学习路线以及在线代码执行等内容，用来记录我在学习、探索和实践过程中走过的每一步。

“Dev”代表开发，“Trail”代表道路、足迹与探索。

DevTrail 的含义，就是将贯穿整个开发生涯的学习轨迹、技术思考、实践经历与成长过程记录下来。它不仅记录我掌握了什么，也记录我是如何一步一步走到这里的。


## 快速开始

### 文档站

在 DevTrail 根目录运行：

```bash
pnpm install --frozen-lockfile
pnpm docs:dev
```

生产构建使用 `pnpm docs:build`，输出目录为 `src/.vuepress/dist/`。

### 后端服务

```bash
cd services/backend
go run ./cmd/server
```

启动后可以访问健康检查接口：

```bash
curl http://localhost:8080/api/health
```

如果本机 `8080` 端口已被占用，可以指定其它端口：

```bash
PORT=18080 go run ./cmd/server
```

### SandBox 服务

```bash
cd services/sandbox
cargo run
```

启动后可以访问健康检查接口：

```bash
curl http://localhost:8090/apis/health
```

提交一段代码执行：

```bash
curl -X POST http://localhost:8090/apis/execute \
  -H "Content-Type: application/json" \
  -d '{"language":"python","code":"print(\"hello sandbox\")"}'
```

## 项目结构

```text
DevTrail/
  src/                   # VuePress 文档内容与 .vuepress 配置
  package.json           # 文档站依赖和构建命令
  pnpm-lock.yaml         # 依赖锁文件
  pnpm-workspace.yaml    # pnpm 构建依赖配置
  tsconfig.json          # TypeScript 配置
  services/
    backend/             # Go 后端服务
      cmd/server/        # 后端启动入口
      internal/          # 后端私有业务代码
      pkg/               # 后端可复用基础包
    sandbox/             # 代码执行沙箱相关服务
  deploy/                # 部署配置
```

## 部署方案


## 贡献指南
欢迎提交 Issue 和 Pull Request！

提交 Issue
描述问题或建议
提供复现步骤
附上截图（如果适用）
### 提交 Pull Request
1. Fork 本仓库
2. 创建特性分支：git checkout -b feature/amazing-feature
3. 提交更改：git commit -m 'Add amazing feature'
4. 推送分支：git push origin feature/amazing-feature
5. 提交 Pull Request


## 许可证


## 联系方式
1. GitHub: @yangwan-cw
2. 掘金: yangwan
## 致谢
