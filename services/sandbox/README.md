# DevTrail SandBox

DevTrail SandBox 是 CodeBox 在线代码执行能力的独立执行服务，提供受限的本地代码运行接口。

## 技术栈

- Axum: HTTP API
- Tokio: 异步运行时
- Serde: JSON 序列化
- Tracing: 日志
- UUID: executionId
- ThisError: 错误处理

## 启动服务

```bash
cd services/sandbox
cargo run
```

默认监听 `127.0.0.1:8090`：

```bash
curl http://localhost:8090/apis/health
```

如果本机 `8090` 端口已被占用，可以指定其它端口：

```bash
PORT=18090 cargo run
```

部署时如果需要监听所有网卡，可以显式指定：

```bash
HOST=0.0.0.0 PORT=8090 cargo run
```

## 执行代码

```bash
curl -X POST http://localhost:8090/apis/execute \
  -H "Content-Type: application/json" \
  -d '{
    "language": "python",
    "code": "name = input()\nprint(f\"hello {name}\")",
    "stdin": "DevTrail\n",
    "timeoutMs": 3000
  }'
```

响应示例：

```json
{
  "executionId": "00000000-0000-0000-0000-000000000000",
  "status": "success",
  "exitCode": 0,
  "stdout": "hello DevTrail\n",
  "stderr": "",
  "durationMs": 32
}
```

## 当前限制

- 支持语言：`python`、`javascript`、`bash`
- 代码大小上限：64 KiB
- 标准输入上限：16 KiB
- 标准输出和标准错误分别最多返回 64 KiB
- 默认超时：3 秒
- 最大超时：10 秒

## 安全说明

当前版本是本地开发版执行器，只做了语言白名单、输入大小限制、输出大小限制、超时和临时工作目录清理。生产环境需要继续接入容器、seccomp、cgroup、只读文件系统、网络隔离和资源配额后再开放给不可信用户。
