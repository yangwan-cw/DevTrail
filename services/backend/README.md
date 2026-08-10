## 
```mermaid
sequenceDiagram
    autonumber

    participant U as 用户
    participant F as DevTrail 前端
    participant G as Go Backend
    participant R as Redis
    participant W as 微信公众号
    participant DB as Database

    U->>F: 打开微信登录
    F->>G: GET /auth/wechat/qrcode

    G->>G: 创建 login_session
    G->>R: SET login:abc123 = WAITING

    G->>W: 创建带参数二维码<br/>scene=abc123
    W-->>G: 返回 QR Ticket
    G-->>F: 返回 session_id + 二维码
    F-->>U: 展示二维码

    U->>W: 微信扫描二维码

    alt 首次关注公众号
        W-->>U: 显示关注公众号
        U->>W: 点击关注
        W->>G: subscribe 事件<br/>openid + qrscene_abc123
        G->>G: 识别用户 + 登录会话
        G->>DB: 创建用户 / 绑定 OpenID
        G->>R: login:abc123 = SUCCESS
        G-->>W: 可选：返回欢迎消息
        W-->>U: 欢迎关注 DevTrail
    else 已经关注公众号
        W->>G: SCAN 事件<br/>openid + abc123
        G->>G: 识别用户 + 登录会话
        G->>DB: 根据 OpenID 查询用户
        G->>R: login:abc123 = SUCCESS
    end

    loop 前端检查登录状态
        F->>G: GET /auth/wechat/status/abc123
        G->>R: GET login:abc123
        R-->>G: SUCCESS + user_id
        G-->>F: 登录成功
    end

    F-->>U: ✓ 已关注 / 登录成功
```