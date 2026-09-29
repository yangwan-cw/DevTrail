---
title: Nginx
icon: route
---

# Nginx 背景起源

![Nginx](https://dev-trail-1321525377.cos.ap-guangzhou.myqcloud.com/images-nginx-nginx-logo.svg)

Nginx 的诞生，与著名的 **C10K 问题（Concurrent 10,000 Connections）** 密切相关。
C10K 问题由工程师 Dan Kegel 在 1999 年提出，核心问题是：

:::info

一台服务器如何高效处理 1 万个并发连接？ https://en.wikipedia.org/wiki/C10k_problem

:::

在当时，服务器硬件性能已经能够支撑大量网络连接，但传统 Web 服务器的软件架构并不能很好地利用这些硬件资源。
早期服务器通常采用“一个连接对应一个线程或一个进程”的处理模型：

```text
Client 1 → Thread / Process 1
Client 2 → Thread / Process 2
Client 3 → Thread / Process 3
...
Client N → Thread / Process N
```

![传统一连接一线程或进程模型](https://dev-trail-1321525377.cos.ap-guangzhou.myqcloud.com/images-nginx-traditional-thread-process.drawio.png)

当连接数量不断增加时，会带来几个明显问题：

- 每个线程或进程都需要占用一定内存
- 大量线程之间会产生频繁的上下文切换
- CPU 会消耗在调度和切换上，而不是实际业务处理
- 大量连接长期保持时，资源占用会快速增加

因此，当并发连接达到几千甚至上万时，传统模型的性能和资源利用率会明显下降。Nginx 则是在这个背景下诞生的。Nginx 在设计中，采用了事件驱动、异步非阻塞的处理模型，通过少量 Worker 进程配合事件通知机制，同时管理大量网络连接，从而显著降低线程数量、内存占用和上下文切换成本。

![事件驱动、异步非阻塞模型](https://dev-trail-1321525377.cos.ap-guangzhou.myqcloud.com/images-nginx-event-driven-nonblocking.drawio.png)

其中，事件通知机制负责告诉 Worker 哪些连接已经准备好读写；Worker 不需要为每个连接创建独立线程，当某个连接暂时没有数据时，就可以立即处理其他就绪连接。因此，理解 Nginx 的诞生背景后，可以先形成一个基本认识：Nginx 的核心优势，并不只是“性能高”，而是它从设计之初就围绕高并发连接、低资源占用和高效网络处理进行了架构设计。

不过，在继续深入 Master、Worker、事件循环、epoll 等内部原理之前，还需要先把 Nginx 本身建立起来：了解不同版本之间的区别、选择合适的安装方式，并熟悉安装完成后的目录结构和源码组织方式。

接下来先从 Nginx 的版本开始。

## Nginx 的版本

Nginx 官方下载页通常会把版本分为三类：**Mainline version（主线版）**、**Stable version（稳定版）**、**Legacy versions（历史版）**。

![Nginx 版本类型](https://dev-trail-1321525377.cos.ap-guangzhou.myqcloud.com/images-nginx-nginx-versions.png)

这三个版本可以这样理解：

- **Mainline version（主线版）**：功能更新最快，新特性和普通问题修复通常会先进入这个分支。它不是“测试版”的意思，而是当前持续开发的主线版本。
- **Stable version（稳定版）**：从某个 Mainline 分支稳定下来之后形成，更新节奏更保守，通常只接收重要 Bug 修复和安全修复。生产环境如果不需要最新特性，通常优先选择 Stable。
- **Legacy versions（历史版）**：旧的稳定分支，主要用于还在使用老版本的系统做兼容维护。新部署一般不建议优先选择 Legacy，除非受操作系统、业务兼容性或升级路径限制。

版本号一般写成 `主版本号.次版本号.修订号`，例如 `1.30.4`：

- `1`：主版本号，表示大的产品代际。
- `30`：次版本号，表示所属版本分支。Nginx 常见规律是偶数次版本号对应 Stable 分支，例如 `1.30.x`；奇数次版本号对应 Mainline 分支，例如 `1.31.x`。
- `4`：修订号，通常表示这个分支上的 Bug 修复、安全修复或小范围维护更新。

所以看到 `1.30.4`，可以读成：`1.30` 这个稳定分支上的第 4 个维护版本；看到 `1.31.5`，可以读成：`1.31` 这个主线分支上的第 5 个维护版本。

实际选择时可以记住一句话：**新环境优先 Stable，想跟进新特性再考虑 Mainline，Legacy 主要用于旧系统维护。**





## Nginx 安装

Nginx 的安装方式有很多种，常见方式如下：

| 安装方式          | 典型场景         | 优点          | 缺点              |
| ------------- | ------------ | ----------- | --------------- |
| 系统包管理器安装      | 普通服务器、快速部署   | 简单、稳定、方便升级  | 版本可能偏旧          |
| Nginx 官方仓库安装  | 生产环境         | 版本较新、仍然方便管理 | 需要额外配置仓库        |
| 源码编译安装        | 需要特殊模块/自定义路径 | 控制最细、可选模块   | 安装维护复杂          |
| Docker 安装     | 容器化部署        | 环境隔离、迁移方便   | 要理解容器和挂载        |
| Kubernetes 部署 | K8s 环境       | 易扩缩容、标准化部署  | 不适合单纯学 Nginx 入门 |

这里选择**源码编译安装**的方式，理由很简单：控制度最细。




### 源码编译安装流程

下面以 Linux 服务器为例，演示从源码编译安装 Nginx。示例版本使用当前 Stable 分支的 `1.30.4`，实际安装时可以到 [Nginx 官方下载页](https://nginx.org/en/download.html) 确认最新版本。

#### 1. 准备编译依赖

源码编译不是直接下载一个二进制文件运行，而是需要本机先具备编译工具链和相关开发库。

如果是 Ubuntu / Debian 系统，可以执行：

```bash
sudo apt update
sudo apt install -y build-essential libpcre3 libpcre3-dev zlib1g zlib1g-dev openssl libssl-dev wget
```

如果是 CentOS / Rocky Linux / AlmaLinux 系统，可以执行：

```bash
sudo dnf install -y gcc gcc-c++ make pcre pcre-devel zlib zlib-devel openssl openssl-devel wget
```

这些依赖大致对应：

- `gcc`、`make`：用于编译源码
- `pcre`：用于支持 `rewrite`、正则匹配等能力
- `zlib`：用于支持 gzip 压缩
- `openssl`：用于支持 HTTPS / TLS
- `wget`：用于下载源码包

#### 2. 下载并解压 Nginx 源码

```bash
cd /usr/local/src
sudo wget https://nginx.org/download/nginx-1.30.4.tar.gz
sudo tar -zxvf nginx-1.30.4.tar.gz
cd nginx-1.30.4
```

如果没有 `/usr/local/src` 目录，可以先创建：

```bash
sudo mkdir -p /usr/local/src
```

#### 3. 配置编译参数

进入源码目录后，先执行 `./configure`。这一步不是编译，而是检查系统环境，并生成后续编译需要的 `Makefile`。

```bash
sudo ./configure \
  --prefix=/usr/local/nginx \
  --sbin-path=/usr/local/nginx/sbin/nginx \
  --conf-path=/usr/local/nginx/conf/nginx.conf \
  --pid-path=/usr/local/nginx/logs/nginx.pid \
  --error-log-path=/usr/local/nginx/logs/error.log \
  --http-log-path=/usr/local/nginx/logs/access.log \
  --with-http_ssl_module \
  --with-http_gzip_static_module \
  --with-http_stub_status_module
```

这里几个常见参数的含义：

| 参数 | 作用 |
| --- | --- |
| `--prefix=/usr/local/nginx` | 指定 Nginx 安装目录 |
| `--sbin-path` | 指定 `nginx` 可执行文件位置 |
| `--conf-path` | 指定主配置文件位置 |
| `--pid-path` | 指定 PID 文件位置 |
| `--error-log-path` | 指定错误日志位置 |
| `--http-log-path` | 指定访问日志位置 |
| `--with-http_ssl_module` | 启用 HTTPS / TLS 支持 |
| `--with-http_gzip_static_module` | 启用 gzip 静态压缩文件支持 |
| `--with-http_stub_status_module` | 启用基础状态监控页面 |

如果 `./configure` 报错，通常是缺少依赖。根据错误信息补装对应的 `-dev` 或 `-devel` 包后，再重新执行 `./configure`。

#### 4. 编译并安装

```bash
sudo make
sudo make install
```

其中：

- `make`：根据 `Makefile` 编译源码
- `make install`：把编译产物安装到 `--prefix` 指定的目录

安装完成后，可以查看 Nginx 版本和编译参数：

```bash
/usr/local/nginx/sbin/nginx -v
/usr/local/nginx/sbin/nginx -V
```

`-v` 只显示版本号，`-V` 会显示版本号、编译器信息和完整的 `configure arguments`。

#### 5. 启动 Nginx

启动：

```bash
sudo /usr/local/nginx/sbin/nginx
```

检查进程：

```bash
ps -ef | grep nginx
```

如果服务器本机可以访问，可以用：

```bash
curl http://127.0.0.1
```

正常情况下会看到 Nginx 默认欢迎页面的 HTML 内容。

#### 6. 常用管理命令

源码安装后，默认不会自动注册为系统服务，因此可以先直接使用 Nginx 自带命令管理：

```bash
# 检查配置文件语法
sudo /usr/local/nginx/sbin/nginx -t

# 重新加载配置
sudo /usr/local/nginx/sbin/nginx -s reload

# 快速停止
sudo /usr/local/nginx/sbin/nginx -s stop

# 优雅退出
sudo /usr/local/nginx/sbin/nginx -s quit
```

`stop` 是快速停止，`quit` 是优雅退出。生产环境更推荐 `quit`，因为它会尽量等待已有请求处理完成。

#### 7. 配置 systemd 服务

为了让 Nginx 可以使用 `systemctl` 管理，可以创建一个 systemd 服务文件：

```bash
sudo vi /etc/systemd/system/nginx.service
```

写入：

```ini
[Unit]
Description=The NGINX HTTP and reverse proxy server
After=network.target

[Service]
Type=forking
PIDFile=/usr/local/nginx/logs/nginx.pid
ExecStartPre=/usr/local/nginx/sbin/nginx -t
ExecStart=/usr/local/nginx/sbin/nginx
ExecReload=/usr/local/nginx/sbin/nginx -s reload
ExecStop=/usr/local/nginx/sbin/nginx -s quit
PrivateTmp=true

[Install]
WantedBy=multi-user.target
```

然后重新加载 systemd 配置并启动：

```bash
sudo systemctl daemon-reload
sudo systemctl start nginx
sudo systemctl enable nginx
sudo systemctl status nginx
```

后续就可以用下面这些命令管理：

```bash
sudo systemctl start nginx
sudo systemctl stop nginx
sudo systemctl restart nginx
sudo systemctl reload nginx
sudo systemctl status nginx
```

#### 8. 安装后的目录结构

按照上面的 `--prefix=/usr/local/nginx` 安装后，常见目录如下：

```text
/usr/local/nginx/
├── conf/        # 配置文件目录
├── html/        # 默认静态页面目录
├── logs/        # 日志和 pid 文件目录
└── sbin/        # nginx 可执行文件目录
```

其中最常用的是：

- `/usr/local/nginx/conf/nginx.conf`：主配置文件
- `/usr/local/nginx/sbin/nginx`：Nginx 启动命令
- `/usr/local/nginx/logs/access.log`：访问日志
- `/usr/local/nginx/logs/error.log`：错误日志

到这里，源码编译安装就完成了。后面再学习配置文件结构、虚拟主机、反向代理、负载均衡和 HTTPS 时，主要就是围绕 `nginx.conf` 展开。

## 源码目录

解压 Nginx 源码包后，进入 `nginx-1.30.4` 目录，大致可以看到下面这些文件和目录：

```text
nginx-1.30.4/
├── auto/                 # configure 阶段使用的自动检测脚本
├── CHANGES               # 英文变更记录
├── CHANGES.ru            # 俄文变更记录
├── CODE_OF_CONDUCT.md    # 社区行为准则
├── conf/                 # 默认配置文件模板
├── configure             # 编译配置入口脚本
├── contrib/              # 辅助工具、编辑器语法高亮等贡献内容
├── CONTRIBUTING.md       # 贡献说明
├── html/                 # 默认欢迎页和错误页
├── LICENSE               # 开源许可证
├── man/                  # man 手册文件
├── README.md             # 项目说明
├── SECURITY.md           # 安全策略
├── SUPPORT.md            # 支持说明
└── src/                  # Nginx 核心源码
```

这些目录里，学习和编译 Nginx 时最需要关注的是：

| 路径 | 作用 |
| --- | --- |
| `configure` | 源码编译前的配置脚本，用来检查系统环境、选择模块、生成 `Makefile` |
| `auto/` | `configure` 背后调用的检测脚本，例如检查操作系统、编译器、依赖库和模块配置 |
| `conf/` | 默认配置文件模板，安装后会生成到 `/usr/local/nginx/conf/` |
| `html/` | 默认静态页面，例如访问 Nginx 时看到的欢迎页 |
| `src/` | 真正的 Nginx 源码目录，后面分析 Master、Worker、事件循环、HTTP 模块时主要看这里 |
| `man/` | Nginx 命令行手册，可以用来查看启动参数和信号控制方式 |

如果只是学习源码结构，可以优先记住三条线：

- **编译入口**：`configure` + `auto/`
- **默认配置**：`conf/`
- **核心源码**：`src/`

其中 `src/` 是最重要的源码目录，内部还会继续分成 `core`、`event`、`http`、`os` 等模块目录。理解这些目录后，再看 Nginx 的启动流程和请求处理流程会清晰很多。

## Nginx 的应用场景

Nginx 在实际项目中最常见的应用场景，主要集中在 **Web 服务、反向代理、负载均衡、静态资源服务、HTTPS、网关入口** 这几个方向。

### 静态资源

生产中常见做法是：用户先访问 CDN，如果缓存未命中，再回源到 Nginx 静态资源集群。Nginx 负责读取服务器本地目录、对象存储挂载目录或构建产物目录，并返回图片、CSS、JavaScript、字体等静态文件。

![Nginx 静态资源服务生产场景](https://dev-trail-1321525377.cos.ap-guangzhou.myqcloud.com/images-nginx-nginx-scenario-static-resources.drawio.png)

这个场景适合电商活动页、官网、下载站、前端构建产物发布等业务。核心关注点是缓存策略、文件目录规划、压缩、日志和热点资源承载能力。

### Web 服务

Nginx 也可以直接作为 Web Server 使用，负责承载前端页面。比如企业后台系统里，前端项目构建后生成 `index.html`、`assets/` 等静态文件，由 Nginx 提供访问；涉及后端数据的 `/api` 请求，再反向代理到内部 API 服务。

![Nginx Web 服务生产场景](https://dev-trail-1321525377.cos.ap-guangzhou.myqcloud.com/images-nginx-nginx-scenario-web-service.drawio.png)

这个场景非常常见：前端页面由 Nginx 返回，后端接口由 Java、Go、Node.js 等应用处理。这样可以把“页面入口”和“业务 API”分开管理。

### 反向代理

反向代理是 Nginx 最典型的使用方式之一。公网只暴露 Nginx，真实业务服务部署在内网。用户访问域名时，请求先到 Nginx，再由 Nginx 根据域名、路径或规则转发到后端服务。

![Nginx 反向代理生产场景](https://dev-trail-1321525377.cos.ap-guangzhou.myqcloud.com/images-nginx-nginx-scenario-reverse-proxy.drawio.png)

这样做的好处是后端服务不需要直接暴露在公网，业务服务地址也可以隐藏起来。后续做灰度发布、路径转发、统一日志、访问控制也会更方便。

### 负载均衡

当一个服务部署多个实例时，可以让 Nginx 作为七层负载均衡入口。Nginx 通过 `upstream` 把请求分发到多个后端实例，例如订单服务、商品服务、用户服务等。

![Nginx 负载均衡生产场景](https://dev-trail-1321525377.cos.ap-guangzhou.myqcloud.com/images-nginx-nginx-scenario-load-balancing.drawio.png)

生产中常见策略包括轮询、权重、`ip_hash` 等。负载均衡的目标不是只把请求“分出去”，还要让后端实例扩容、缩容、故障摘除和流量分配更容易管理。

### HTTPS

在 HTTPS 场景中，Nginx 常用于 TLS 终止。浏览器和 Nginx 之间使用 HTTPS，Nginx 负责证书、私钥、TLS 握手、HTTP/2、安全响应头等；Nginx 到内网服务之间可以继续使用 HTTP 或 HTTPS。

![Nginx HTTPS 生产场景](https://dev-trail-1321525377.cos.ap-guangzhou.myqcloud.com/images-nginx-nginx-scenario-https.drawio.png)

这种方式可以把证书管理集中到入口层，减少每个业务服务都处理证书和 TLS 配置的复杂度。生产环境还会配合 HSTS、证书自动续期、强加密套件和安全响应头一起使用。

### 网关入口

在微服务或多系统环境中，Nginx 也常作为统一入口。移动端、Web 前端、第三方系统都先访问 Nginx，再由 Nginx 根据路径、域名或 Header 转发到不同服务。

![Nginx 网关入口生产场景](https://dev-trail-1321525377.cos.ap-guangzhou.myqcloud.com/images-nginx-nginx-scenario-api-gateway.drawio.png)

这个场景下，Nginx 通常会承担路由、限流、鉴权前置、访问日志、跨域处理、黑白名单等职责。它不一定替代专业 API Gateway，但可以作为很多中小型系统的统一入口层。


## 基本的运行原理

下面这张图描述的是最小静态页面访问流程：从执行 `nginx` 命令启动 Master，到 Worker 处理浏览器请求，再到读取 `/html/index.html` 并返回响应。

![Nginx 基本运行原理](https://dev-trail-1321525377.cos.ap-guangzhou.myqcloud.com/images-nginx-nginx-basic-request-flow.drawio.png)



## Nginx 的最小配置

根据前面的源码编译安装方式，主配置文件位置是：

```bash
/usr/local/nginx/conf/nginx.conf
```

Nginx 的配置文件不是 JSON，而是 Nginx 自己的块级配置语法。它的基本结构可以理解为：

```text
全局配置
events {
    事件模型配置
}
http {
    HTTP 服务配置
    server {
        一个虚拟主机
        location {
            某个路径的处理规则
        }
    }
}
```

### 最小配置文件

下面是一个可以运行的最小 `nginx.conf`。它只做一件事：监听 `80` 端口，把 `/usr/local/nginx/html` 目录下的 `index.html` 返回给浏览器。

```nginx
worker_processes  1;

events {
    worker_connections  1024;
}

http {
    include       mime.types;
    default_type  application/octet-stream;

    server {
        listen       80;
        server_name  localhost;

        location / {
            root   html;
            index  index.html index.htm;
        }
    }
}
```

这个配置对应的访问流程是：

```text
浏览器访问 http://服务器IP/index.html
↓
Nginx 监听 80 端口
↓
匹配 server
↓
匹配 location /
↓
从 html 目录中查找 index.html
↓
返回页面内容
```

因为前面源码安装时使用了 `--prefix=/usr/local/nginx`，所以这里的：

```nginx
root html;
```

实际对应的是：

```text
/usr/local/nginx/html
```

也就是说，浏览器访问：

```text
http://192.168.44.101/index.html
```

Nginx 实际会去找：

```text
/usr/local/nginx/html/index.html
```

### 核心配置说明

最小配置里最核心的是这几个部分：

| 配置 | 作用 |
| --- | --- |
| `worker_processes` | Worker 进程数量。学习阶段可以写 `1`，生产环境常见写法是 `auto` |
| `events` | 事件模型配置，决定每个 Worker 能处理多少连接 |
| `worker_connections` | 单个 Worker 最大连接数 |
| `http` | HTTP 服务的总配置块 |
| `include mime.types` | 引入文件类型映射，例如 `.html`、`.css`、`.js` |
| `server` | 一个虚拟主机配置，可以理解为一个站点 |
| `listen` | 当前站点监听的端口 |
| `server_name` | 当前站点匹配的域名 |
| `location` | 按请求路径匹配处理规则 |
| `root` | 静态文件根目录 |
| `index` | 默认首页文件 |

### 核心配置文件

源码安装后，常见的核心配置文件和目录如下：

```text
/usr/local/nginx/conf/
├── nginx.conf          # 主配置文件
├── mime.types          # 文件扩展名与 Content-Type 的映射
├── fastcgi_params      # FastCGI 参数模板
├── scgi_params         # SCGI 参数模板
├── uwsgi_params        # uWSGI 参数模板
└── koi-utf / koi-win   # 字符集转换相关文件
```

学习 Nginx 时，最先关注这两个就够了：

- `nginx.conf`：主配置文件，Nginx 启动时会读取它
- `mime.types`：文件类型映射，决定返回静态文件时的 `Content-Type`

修改配置后，不要直接重启，建议先检查语法：

```bash
sudo /usr/local/nginx/sbin/nginx -t
```

如果输出类似下面这样，说明配置语法没有问题：

```text
nginx: the configuration file /usr/local/nginx/conf/nginx.conf syntax is ok
nginx: configuration file /usr/local/nginx/conf/nginx.conf test is successful
```

然后再重新加载配置：

```bash
sudo /usr/local/nginx/sbin/nginx -s reload
```

### 使用 JSON 维护配置

需要注意：**Nginx 本身不能直接读取 JSON 配置文件**。Nginx 真正读取的仍然是 `nginx.conf`。

但是在实际项目中，可以用 JSON 维护站点、端口、域名、目录等结构化信息，然后通过脚本或模板引擎生成 `nginx.conf`。这种方式适合站点很多、配置需要自动化生成的场景。

比如可以维护一个 `nginx-sites.json`：

```json
{
  "worker_processes": 1,
  "worker_connections": 1024,
  "servers": [
    {
      "listen": 80,
      "server_name": "localhost",
      "root": "html",
      "index": ["index.html", "index.htm"]
    }
  ]
}
```

然后生成对应的 `nginx.conf`：

```nginx
worker_processes  1;

events {
    worker_connections  1024;
}

http {
    include       mime.types;
    default_type  application/octet-stream;

    server {
        listen       80;
        server_name  localhost;

        location / {
            root   html;
            index  index.html index.htm;
        }
    }
}
```

这种模式的关键点是：

- JSON 负责保存结构化配置数据
- 模板或脚本负责把 JSON 转成 `nginx.conf`
- Nginx 只读取最终生成的 `nginx.conf`
- 每次生成后都必须执行 `nginx -t` 检查语法

所以可以把 JSON 理解成“配置来源”，而不是 Nginx 的“运行配置文件”。真正生效的永远是 `nginx.conf`。
