
# 第一个版本的技术栈
Axum                HTTP API
Tokio               异步运行时
Serde               JSON 序列化
Tracing             日志
UUID                 executionId
ThisError            错误处理

```
cargo add axum
cargo add tokio --features full
cargo add serde --features derive
cargo add serde_json
cargo add tracing
cargo add tracing-subscriber
cargo add uuid --features v4,serde
cargo add thiserror
```