---
title: 网站没有 HTTPS 怎么办
icon: lock
---

# 网站没有 HTTPS 怎么办

> 适用于 Ubuntu / Debian 服务器、Nginx 反向代理、Docker 应用和宝塔面板。本文以 `inspirex.top` 为示例域名，以 `127.0.0.1:8088` 为后端服务地址。

很多网站可以通过 `http://` 打开，但浏览器会提示“不安全”，登录密码、Cookie 或表单数据也可能在传输过程中被窃听。这类问题通常不是业务代码造成的，而是网站入口没有配置 **HTTPS、TLS 证书和 443 端口**。

解决 HTTPS 的核心只有两步：

```text
准备证书和私钥
        +
让 Nginx 监听 443 并加载证书
        ↓
HTTP 自动跳转 HTTPS
```

## 一、先理解 HTTPS、SSL 和 TLS

### HTTPS 是什么

HTTPS 可以理解为：

```text
HTTPS = HTTP + TLS 加密传输
```

HTTP 负责定义请求和响应，例如：

```text
GET /login
Host: inspirex.top
```

TLS 负责在客户端和服务器之间建立受保护的通信连接。现在实际使用的是 TLS 1.2 / TLS 1.3，大家口中的“SSL 证书”更多是历史叫法；SSL 早已废弃，现代网站应配置 TLS 证书。

### SSL 证书是什么

证书不是“加密网站的密码”，而是一份由证书机构签发的数字证明，主要用于证明：

- 当前证书对应哪个域名；
- 证书由谁签发；
- 证书是否在有效期内；
- 证书是否被篡改；
- 客户端应该使用哪一个公钥与服务器建立安全连接。

证书通常包含：

| 文件 | 作用 |
| --- | --- |
| `fullchain.pem` | 服务器证书和中间证书链，通常给 Nginx 使用 |
| `privkey.pem` | 私钥，只能保存在服务器上，不能公开 |
| `cert.pem` | 服务器本身的证书 |
| `chain.pem` | 中间证书链 |

> 实际部署时最常见的组合是：`fullchain.pem` + `privkey.pem`。不同证书平台生成的文件名可能不同，关键是确认哪个是完整证书链，哪个是私钥。

## 二、为什么网站需要 HTTPS

### 1. 防止传输内容被窃听

没有 HTTPS 时，用户和网站之间传输的是明文 HTTP。处在同一网络中的攻击者、恶意 Wi-Fi、被入侵的网关，都可能看到请求内容。

```mermaid
flowchart LR
    A["浏览器<br/>用户名: alice<br/>密码: 123456"] -->|"明文 HTTP"| B["公共 Wi-Fi / 中间网络"]
    B --> C["网站服务器"]
    B -.-> D["攻击者可以尝试读取"]
```

启用 HTTPS 后，请求内容会在客户端和 Nginx 之间加密：

```mermaid
flowchart LR
    A["浏览器<br/>原始请求"] -->|"TLS 加密"| B["公共网络"]
    B --> C["Nginx<br/>验证证书并解密"]
    C --> D["后端应用"]
    B -.-> E["即使被监听，也难以直接读取明文"]
```

### 2. 防止内容被篡改

如果网站使用 HTTP，攻击者可能修改响应内容，例如插入恶意 JavaScript、跳转页面或替换下载文件。TLS 会对通信内容进行完整性校验，篡改后的数据不能正常通过验证。

### 3. 验证网站身份

HTTPS 不只是“加密”，还会让浏览器校验证书中的域名。例如访问 `https://inspirex.top` 时，证书应该包含 `inspirex.top` 或匹配它的通配符域名。

如果证书签发给其他域名、已经过期、签发机构不受信任，浏览器就会显示证书警告。

### 4. 保护登录态和 Cookie

登录密码、Session Cookie、JWT、支付信息和后台操作都不应该通过明文 HTTP 传输。HTTPS 还可以配合 Cookie 的 `Secure`、`HttpOnly`、`SameSite` 属性，降低会话被窃取和跨站攻击的风险。

### 5. 满足浏览器和现代 Web 能力要求

现代浏览器会逐渐把 HTTP 网站标记为“不安全”。部分浏览器 API、Service Worker、HTTP/2、HTTP/3、地理位置和推送能力，也通常要求安全上下文（HTTPS）。

> HTTPS 不是万能的：它不能修复 SQL 注入、弱密码、越权、XSS 或服务器漏洞。它主要保护“浏览器到 HTTPS 终点”这一段链路。

## 三、HTTPS 的完整访问链路

```mermaid
flowchart LR
    U["用户浏览器<br/>https://inspirex.top"] -->|"TCP 443 + TLS"| N["Nginx<br/>证书 / 私钥 / TLS 终止"]
    N -->|"HTTP 127.0.0.1:8088"| A["应用服务"]
    A --> D["Docker 容器"]
    CA["Let's Encrypt<br/>证书机构"] -.->|"签发证书"| N
```

对应的请求路径是：

```text
https://inspirex.top
        ↓
Nginx :443
        ↓
TLS 握手与证书校验
        ↓
Nginx 解密 HTTPS 请求
        ↓
http://127.0.0.1:8088
        ↓
Docker 容器中的应用
```

这里的 `http://127.0.0.1:8088` 是服务器内部回环地址，外部用户无法直接访问。Nginx 负责把公网 HTTPS 请求代理给内部应用。

## 四、上线 HTTPS 前要准备什么

### 1. 域名解析到服务器

在 DNS 服务商处添加记录：

| 类型 | 主机记录 | 记录值 |
| --- | --- | --- |
| A | `@` | 服务器公网 IPv4 |
| A | `www` | 服务器公网 IPv4 |
| AAAA | `@` | 服务器公网 IPv6，可选 |

检查解析结果：

```bash
dig +short inspirex.top
dig +short www.inspirex.top
```

### 2. 放行 80 和 443 端口

证书申请通常需要通过 80 端口完成 HTTP-01 验证；网站正式访问需要 443 端口。

```text
80  → HTTP，通常只用于跳转和证书验证
443 → HTTPS，正式安全访问入口
```

Ubuntu 使用 UFW 时：

```bash
sudo ufw allow 'Nginx Full'
sudo ufw status
```

云服务器还要在安全组中放行 TCP `80` 和 `443`。只在服务器防火墙放行，而忘记云平台安全组，是常见问题。

### 3. 确认后端服务可用

在配置 HTTPS 前，先确认应用本身能访问：

```bash
curl -I http://127.0.0.1:8088
```

如果这里已经失败，应先解决 Docker 容器、端口映射、应用监听地址或应用自身的问题。

## 五、方案一：宝塔面板配置 HTTPS

如果服务器已经安装宝塔并由宝塔管理 Nginx，推荐继续使用宝塔现有的 Nginx，不要再额外安装第二套 Nginx。

### 操作步骤

1. 登录宝塔面板。
2. 进入“网站”。
3. 找到目标域名，例如 `inspirex.top`。
4. 打开“设置” → “SSL”。
5. 选择“Let's Encrypt”。
6. 勾选要签发的域名，例如：
   - `inspirex.top`
   - `www.inspirex.top`
7. 点击申请。
8. 开启“强制 HTTPS”。
9. 保存配置并访问 `https://inspirex.top`。

宝塔通常会把证书放在类似目录：

```text
/www/server/panel/vhost/cert/inspirex.top/
```

站点配置中可能会出现：

```nginx
ssl_certificate     /www/server/panel/vhost/cert/inspirex.top/fullchain.pem;
ssl_certificate_key /www/server/panel/vhost/cert/inspirex.top/privkey.pem;
```

不同宝塔版本、证书插件或站点类型的路径可能不同，以面板生成的实际配置为准。

### 宝塔方式的优点

- 自动申请和部署证书；
- 自动配置 HTTPS；
- 通常会自动设置续期任务；
- 适合不想手动维护 Nginx 配置的场景。

### 宝塔方式的注意事项

- 证书申请前必须确认域名已经解析；
- 80 端口不能被其他服务占用或拦截；
- 云服务器安全组必须放行 80 / 443；
- 不要同时让宝塔 Nginx 和手工安装的 Nginx 争抢 80 / 443；
- 修改配置后仍然要检查站点是否能正常反向代理到后端。

## 六、方案二：Nginx + Let's Encrypt + Certbot

如果使用系统 Nginx，可以通过 Certbot 自动申请和配置证书。

### 1. 安装 Certbot

Ubuntu / Debian：

```bash
sudo apt update
sudo apt install certbot python3-certbot-nginx
```

### 2. 申请并配置证书

单域名：

```bash
sudo certbot --nginx -d inspirex.top
```

同时申请根域名和 `www`：

```bash
sudo certbot --nginx \
  -d inspirex.top \
  -d www.inspirex.top
```

Certbot 通常会完成：

```text
申请证书
    ↓
验证域名控制权
    ↓
修改 Nginx 配置
    ↓
开启 HTTPS
    ↓
配置自动续期
```

### 3. 测试自动续期

```bash
sudo certbot renew --dry-run
```

`--dry-run` 只模拟续期流程，不会真正替换线上证书。测试成功后，再检查系统定时任务或 systemd timer：

```bash
systemctl list-timers | grep -i certbot
```

### 4. 不让 Certbot 自动改配置

如果你希望自己维护 Nginx 配置，也可以只申请证书：

```bash
sudo certbot certonly --nginx \
  -d inspirex.top \
  -d www.inspirex.top
```

证书通常在：

```text
/etc/letsencrypt/live/inspirex.top/fullchain.pem
/etc/letsencrypt/live/inspirex.top/privkey.pem
```

## 七、Nginx 最典型配置

下面是“80 跳转到 443，443 反向代理到 Docker 应用”的完整示例：

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name inspirex.top www.inspirex.top;

    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    listen [::]:443 ssl;
    server_name inspirex.top www.inspirex.top;

    ssl_certificate     /etc/letsencrypt/live/inspirex.top/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/inspirex.top/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:8088;

        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### 配置中最关键的部分

| 配置 | 作用 |
| --- | --- |
| `listen 80` | 接收普通 HTTP 请求 |
| `return 301 https://$host$request_uri` | 将 HTTP 永久跳转到 HTTPS，并保留原路径和查询参数 |
| `listen 443 ssl` | 在 443 端口启用 TLS |
| `ssl_certificate` | 指定完整证书链 |
| `ssl_certificate_key` | 指定私钥 |
| `proxy_pass` | 把请求转发到后端应用 |
| `X-Forwarded-Proto` | 告诉后端原始请求使用的是 HTTP 还是 HTTPS |

### 为什么要设置 `X-Forwarded-Proto`

Nginx 解密 HTTPS 后，Nginx 到本机应用可能使用普通 HTTP。后端如果不知道用户原始访问协议，可能会：

- 生成 `http://` 的回调地址；
- 误判请求不是 HTTPS；
- 反复跳转，形成重定向循环；
- 无法正确设置安全 Cookie。

因此反向代理场景中通常要保留：

```nginx
proxy_set_header X-Forwarded-Proto $scheme;
```

后端框架还需要开启对应的“信任代理”配置，否则它可能不采信这个请求头。

## 八、Nginx 配置生效流程

修改配置后不要直接重启，先测试语法：

```bash
sudo nginx -t
```

看到类似结果才可以继续：

```text
syntax is ok
test is successful
```

然后平滑加载：

```bash
sudo systemctl reload nginx
```

如果 Nginx 是 Docker 容器：

```bash
docker exec nginx nginx -t
docker exec nginx nginx -s reload
```

如果配置测试失败，先查看错误日志：

```bash
sudo journalctl -u nginx -n 100 --no-pager
sudo tail -n 100 /var/log/nginx/error.log
```

## 九、如何验证 HTTPS 已经生效

### 1. 浏览器检查

访问：

```text
https://inspirex.top
```

检查：

- 地址栏是否出现锁形图标；
- 证书域名是否匹配；
- 证书是否在有效期内；
- 页面是否存在 Mixed Content（混合内容）；
- 登录、Cookie、回调地址是否正常。

### 2. 检查 HTTP 是否跳转

```bash
curl -I http://inspirex.top
```

预期结果类似：

```http
HTTP/1.1 301 Moved Permanently
Location: https://inspirex.top/
```

### 3. 检查 HTTPS 响应

```bash
curl -I https://inspirex.top
```

### 4. 检查证书内容

```bash
openssl s_client \
  -connect inspirex.top:443 \
  -servername inspirex.top \
  -showcerts
```

只查看证书有效期和域名：

```bash
echo | openssl s_client \
  -connect inspirex.top:443 \
  -servername inspirex.top 2>/dev/null \
  | openssl x509 -noout -dates -subject -issuer -ext subjectAltName
```

## 十、常见问题排查

### 浏览器仍然显示“不安全”

按以下顺序检查：

1. 地址是否确实是 `https://`；
2. 证书是否包含当前访问域名；
3. 证书是否过期；
4. 页面是否引用了 `http://` 的图片、CSS、JavaScript 或接口；
5. 是否存在 CDN、负载均衡或其他代理层；
6. 是否访问了错误的 Nginx 虚拟主机。

### `502 Bad Gateway`

通常表示 HTTPS 已经到达 Nginx，但 Nginx 无法访问后端：

```bash
curl -I http://127.0.0.1:8088
docker ps
docker logs <container-name>
```

重点检查：

- 容器是否正在运行；
- 端口是否映射正确；
- 应用是否监听 `0.0.0.0`；
- `proxy_pass` 端口是否写错；
- Nginx 是否运行在容器中，`127.0.0.1` 是否指向了错误的容器。

> 如果 Nginx 和业务应用在不同 Docker 容器中，通常应该使用 Docker 网络中的服务名，例如 `proxy_pass http://app:8088;`，而不是 `127.0.0.1:8088`。

### `nginx -t` 提示证书文件不存在

检查文件：

```bash
sudo ls -l /etc/letsencrypt/live/inspirex.top/
sudo ls -l /etc/nginx/ssl/
```

如果证书放在宝塔目录，就把配置中的路径改成宝塔实际路径，不要混用：

```nginx
ssl_certificate     /www/server/panel/vhost/cert/inspirex.top/fullchain.pem;
ssl_certificate_key /www/server/panel/vhost/cert/inspirex.top/privkey.pem;
```

### 证书申请失败

常见原因：

| 现象 | 可能原因 |
| --- | --- |
| 域名验证失败 | DNS 尚未生效或解析到了错误服务器 |
| 连接超时 | 云安全组、防火墙或 80 端口未放行 |
| 端口被占用 | 其他服务占用了 80 端口 |
| 域名不匹配 | 申请的域名和访问的域名不是同一个 |
| 频繁申请失败 | 触发证书机构的频率限制 |

检查端口：

```bash
sudo ss -lntp | grep -E ':80|:443'
```

检查 DNS：

```bash
dig +short inspirex.top
dig +short www.inspirex.top
```

### 出现重定向循环

如果架构是：

```text
浏览器 HTTPS → CDN / 负载均衡 → HTTP → Nginx → 应用
```

而 CDN 没有正确传递原始协议，后端可能认为用户使用 HTTP，于是不断跳转到 HTTPS。此时需要：

- 确认 CDN 的 SSL 模式；
- 确认 CDN 到源站是否使用 HTTP 或 HTTPS；
- 确认 Nginx 设置了 `X-Forwarded-Proto`；
- 确认后端框架信任代理请求头。

### 页面出现混合内容

页面本身通过 HTTPS 打开，但图片、脚本、字体或接口仍然使用 `http://`，浏览器会阻止部分资源加载。

处理方式：

```text
http://inspirex.top/static/app.js
        ↓
https://inspirex.top/static/app.js
```

同时检查前端环境变量、数据库中保存的绝对地址、Markdown 内容和第三方资源地址。

## 十一、HTTPS 安全加固

基础 HTTPS 能用之后，可以逐步增加以下配置：

```nginx
server {
    listen 443 ssl;
    server_name inspirex.top;

    ssl_certificate     /etc/letsencrypt/live/inspirex.top/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/inspirex.top/privkey.pem;

    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_session_timeout 1d;
    ssl_session_cache shared:SSL:10m;
    ssl_session_tickets off;

    add_header Strict-Transport-Security "max-age=31536000" always;

    location / {
        proxy_pass http://127.0.0.1:8088;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### HSTS 注意事项

`Strict-Transport-Security` 会让浏览器在一段时间内强制使用 HTTPS。确认以下条件都满足后再开启：

- 所有页面都支持 HTTPS；
- 所有子域名都已经支持 HTTPS，或者不要使用 `includeSubDomains`；
- 不再需要通过 HTTP 访问站点；
- 证书续期和故障恢复流程可靠。

不要一开始就盲目加入 `preload`。HSTS 配置失误后，浏览器可能在一段时间内拒绝使用 HTTP 访问。

## 十二、应该选择哪条路线

| 场景 | 推荐方案 |
| --- | --- |
| 已经使用宝塔 | 宝塔申请 Let's Encrypt，并开启强制 HTTPS |
| Ubuntu / Debian 系统 Nginx | Certbot + Nginx 插件 |
| 已有 CDN 或云负载均衡 | 在 CDN / 负载均衡层配置证书，同时确认源站链路 |
| 多个服务统一入口 | Nginx 统一终止 TLS，再反向代理到内部服务 |
| 只在内网测试 | 可使用自签名证书，但浏览器会提示不受信任 |

对于已经运行宝塔 Nginx 的服务器，建议使用：

```text
宝塔现有 Nginx + Let's Encrypt
```

不建议在同一台服务器上再安装第二套 Nginx，避免 80 / 443 端口冲突、配置入口分散和证书续期混乱。

## 十三、最终检查清单

- [ ] 域名 A / AAAA 记录已经指向正确服务器
- [ ] 云安全组放行 TCP 80 和 443
- [ ] 服务器防火墙放行 80 和 443
- [ ] 后端应用可以通过本机端口访问
- [ ] 已申请包含当前域名的证书
- [ ] Nginx 加载了 `fullchain.pem`
- [ ] Nginx 加载了正确的私钥
- [ ] `sudo nginx -t` 通过
- [ ] HTTP 能够 301 跳转到 HTTPS
- [ ] HTTPS 页面没有混合内容
- [ ] 证书自动续期已经测试
- [ ] 后端正确识别 `X-Forwarded-Proto`
- [ ] 没有重复安装或重复管理 Nginx

## 参考资料

- [NGINX：Configuring HTTPS servers](https://nginx.org/en/docs/http/configuring_https_servers.html)
- [Certbot 官方文档](https://eff-certbot.readthedocs.io/en/stable/)
- [Let's Encrypt：Why HTTPS?](https://letsencrypt.org/docs/why-https/)
- [Let's Encrypt：证书生命周期](https://letsencrypt.org/docs/certificates/)
