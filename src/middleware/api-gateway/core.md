---
title: Nginx 核心概念
icon: core 
---

<script setup>
import NginxConfigStructure from '../../.vuepress/components/NginxConfigStructure.vue'
import NginxRequestRouting from '../../.vuepress/components/NginxRequestRouting.vue'
import NginxLocationSimulator from '../../.vuepress/components/NginxLocationSimulator.vue'
</script>

# 配置文件结构

Nginx 使用花括号组织配置。阅读配置时，可以先区分两个概念：

- **配置上下文（Context）**决定一条指令可以写在哪里，以及它的作用范围。例如，`server` 配置一个 HTTP 虚拟主机，`location` 配置这个主机如何处理匹配的请求。
- **配置指令（Directive）**定义具体行为。例如，`listen 80;` 指定监听端口，`proxy_pass http://backend;` 指定反向代理的目标。

## 配置文件目录结构

以下以 Ubuntu 22.04 通过 APT 安装的 Nginx 为例。
```text
/etc/nginx/
├── nginx.conf             # 主配置文件
├── conf.d/                # 扩展配置文件
├── sites-available/       # 可用站点配置
├── sites-enabled/         # 已启用的站点配置
├── modules-available/     # 可用模块配置
├── modules-enabled/       # 已启用的模块配置
├── snippets/              # 可复用的配置片段
├── mime.types             # 文件类型映射
├── fastcgi_params         # FastCGI 参数
├── proxy_params           # 代理公共参数
├── scgi_params
└── uwsgi_params
```
Docker 官方 Nginx 镜像通常通过 `conf.d/` 加载站点配置。实际加载哪些文件，取决于主配置中的 `include` 指令。

## 配置文件层级结构

<NginxConfigStructure />

`main` 是隐式的全局上下文。直接写在文件顶层的 `user`、`worker_processes` 等指令都属于 `main`。同一层还可以声明 `events`、`http` 和 `stream` 配置块。

下面的示例包含一个 HTTP 虚拟主机。`location /` 提供静态页面，`location /api/` 将请求转发到 `upstream backend` 定义的服务器组。

```nginx
# ==================== Main ====================

user www-data;
worker_processes auto;

error_log /var/log/nginx/error.log warn;
pid /run/nginx.pid;

# ==================== Events ==================

events {
    worker_connections 1024;
}

# ==================== HTTP ====================

http {
    include /etc/nginx/mime.types;

    default_type application/octet-stream;

    sendfile on;
    keepalive_timeout 65;

    access_log /var/log/nginx/access.log;

    # 后端服务器组
    upstream backend {
        server 192.168.1.101:8080;
        server 192.168.1.102:8080;
    }

    # 虚拟主机
    server {
        listen 80;
        server_name example.com;

        # 前端静态资源
        location / {
            root /var/www/html;
            index index.html;
        }

        # 后端反向代理
        location /api/ {
            proxy_pass http://backend;

            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For
                             $proxy_add_x_forwarded_for;
        }
    }
}
```

## 常见上下文的职责

### 全局上下文 `main`

- `user` 指定 worker 进程的运行用户。
- `worker_processes` 设置 worker 进程数，`auto` 让 Nginx 自动选择。
- `error_log` 设置全局错误日志的位置和级别。
- `pid` 指定保存 master 进程 PID 的文件。

### 事件配置块 `events`

`events` 控制 worker 进程如何处理网络连接。通常让 Nginx 自动选择事件处理机制即可。

```nginx
events {
    worker_connections 4096;
    multi_accept on;
}
```

`worker_connections` 限制单个 worker 可同时打开的连接数，其中包括客户端连接和上游连接。一次反向代理请求可能同时占用这两类连接。

### HTTP 配置块 `http`

`http` 定义 HTTP 服务的公共设置，例如 MIME 类型、长连接超时和默认访问日志。它可以包含多个 `server`（虚拟主机）和 `upstream`（上游服务器组）。每个 `server` 再通过 `location` 定义不同路径的处理方式。

以上面的访问日志为例，站点可以继承 `http` 层的 `access_log`，也可以在 `server` 或 `location` 层指定自己的日志文件。健康检查路径可以使用 `access_log off;` 关闭访问日志。

# Server 虚拟主机

一个 HTTP `server` 块定义一个虚拟主机。多个虚拟主机可以共享同一个 IP 和端口，分别处理不同域名的请求。对于常见的 HTTP/1.1 请求，可以把配置选择分成三步：

1. 根据连接到达的 **IP 地址和端口**，确定哪些 `listen` 配置接收这个请求。
2. 在这些候选站点内，根据请求的 **`Host`** 匹配 `server_name`。无法匹配时，使用该监听地址和端口的默认站点。
3. 在选定的 `server` 内，根据 **URI 路径** 选择 `location`。另一个虚拟主机中即使存在相同的路径，也不会参与本次匹配。

<NginxRequestRouting />

## 同一个端口托管两个站点

```nginx
server {
    listen 80 default_server;
    return 404;
}

server {
    listen 80;
    server_name example.com www.example.com;

    root /srv/site;
    index index.html;
}

server {
    listen 80;
    server_name api.example.com;

    location / {
        proxy_pass http://backend;
    }
}
```

| 到达 80 端口的请求 | 匹配结果 |
| --- | --- |
| `Host: example.com`，路径 `/` | 主站提供静态首页 |
| `Host: www.example.com`，路径 `/` | 进入同一个主站，因为它配置了两个名字 |
| `Host: api.example.com`，路径 `/users` | API 站点将 `/users` 转给 `backend` |
| `Host: unknown.example` | 默认站点返回 404 |
| 直接用 IP 发起请求，且 IP 没有匹配的 `server_name` | 默认站点返回 404 |

`default_server` 是 `listen` 的参数，每组监听地址和端口都有自己的默认站点。省略时，Nginx 采用该地址和端口上配置中最先出现的 `server`。`server_name _;` 也常见于默认站点，它只是一个普通的占位名称。兜底行为由 `default_server` 决定。

## 域名匹配与 HTTPS

| 优先级 | 形式 | 示例 |
| --- | --- | --- |
| 1 | 精确名称 | `api.example.com` |
| 2 | 以星号开头的最长通配名称 | `*.example.com` |
| 3 | 以星号结尾的最长通配名称 | `mail.*` |
| 4 | 配置中第一个匹配的正则名称 | `~^app[0-9]+\.example\.com$` |

如果同时配置了 `api.example.com` 和 `*.example.com`，访问 API 域名会选中精确名称。普通写法 `*.example.com` 不包含裸域 `example.com`，需要单独列出裸域或使用 Nginx 支持的 `.example.com` 简写。

HTTPS 还涉及一个更早的选择阶段。客户端通常在 TLS 握手中通过 SNI 传递域名，Nginx 据此选择证书。HTTP `Host` 在握手完成后才到达，因此测试 HTTPS 时，仅设置 `-H 'Host: ...'` 无法验证证书是否按该域名选中。使用 `curl --resolve example.com:443:127.0.0.1 https://example.com/`，可以保留 URL 里的域名和 SNI，并将连接指向指定 IP。

排查站点选错时，先用 `nginx -T` 查看加载后的 `listen` 和 `server_name`，再用 `curl --resolve` 模拟请求。站点选择和 DNS 解析是两个步骤，修改 `server_name` 不会自动创建 DNS 记录。参见 [Nginx 请求处理流程](https://nginx.org/en/docs/http/request_processing.html)和 [Server names](https://nginx.org/en/docs/http/server_names.html)。

# Location 匹配机制

## 为什么需要 `location`

前面的 `server` 已经确定了请求属于哪个站点。同一个站点通常还要处理几类请求。例如，浏览器访问 `example.com/` 时要读取静态首页，访问 `example.com/api/users` 时要请求后端，访问 `example.com/health` 时则可以由 Nginx 直接响应。这三个请求使用同一个域名和端口，仅凭 `listen` 和 `server_name` 无法为它们选出不同的处理方式。

`location` 就是在已选定的站点内，**根据请求路径决定使用哪一组处理规则**。匹配到的位置可以提供本地文件、将请求交给上游、直接返回响应，或者为该路径设置独立的日志等策略。

| 请求路径 | 期望行为 | 对应配置 |
| --- | --- | --- |
| `/`、`/assets/app.js` | 从站点目录读取首页或静态资源 | `location /` 配合 `root` 和 `index` |
| `/api/users` | 交给后端应用处理 | `location /api/` 配合 `proxy_pass` |
| `/health` | 由 Nginx 直接返回 `200 OK` | `location = /health` 配合 `return` |

在前文的 `http` 示例中，`upstream backend` 已定义后端服务器组。下面把站点的三种处理方式放在一起：

```nginx
server {
    listen 80;
    server_name example.com;

    location / {
        root /var/www/html;
        index index.html;
    }

    location /api/ {
        proxy_pass http://backend;
    }

    location = /health {
        access_log off;
        return 200 "OK";
    }
}
```

`location /` 能匹配站点内的所有路径。如果只配置它，访问 `/api/users` 也会尝试从站点目录读取文件。加入 `location /api/` 后，`/api/users` 同时符合两个前缀，Nginx 选择更长的 `/api/`，将请求发给后端。`location = /health` 则只接管路径恰好为 `/health` 的请求。

这就是为什么需要匹配优先级。同一个路径可能同时符合好几条规则，Nginx 必须先选出实际生效的 `location`，才能决定是读文件、转发请求还是直接返回。


`location` 匹配的是**当前规范化后的 URI 路径**。Nginx 在匹配前会解码路径中的百分号编码、处理 `.` 和 `..`，默认还会合并连续斜杠。查询字符串不参与匹配，所以 `/health?probe=1` 可以命中 `location = /health`。

## Location 的五种常用匹配方式

基本语法中的 `modifier` 是可选的匹配修饰符。普通前缀省略修饰符，正则位置的第二个参数是正则表达式。

```nginx
location [modifier] pattern {
    # 请求处理规则
}
```

| 修饰符 | 匹配方式 | 示例 |
| --- | --- | --- |
| `=` | 精确匹配 | `location = /api` |
| 无 | 普通前缀匹配 | `location /api/` |
| `^~` | 匹配前缀，且该前缀最长时跳过同层正则 | `location ^~ /api/` |
| `~` | 区分大小写的正则 | `location ~ \.jpg$` |
| `~*` | 不区分大小写的正则 | `location ~* \.jpg$` |

Nginx 使用规范化后的 URI 路径进行匹配。百分号编码的解码、点路径段的处理和默认的连续斜杠合并，都发生在匹配前。查询字符串单独处理，所以 `/health?probe=1` 的匹配路径是 `/health`。

### 1. 精确匹配 `=`

适用于健康检查、固定回调等只有一个路径的入口。命中即结束本次位置搜索。

```nginx
location = /health {
    return 200 "OK";
}
```

| 请求 URI | 命中这条规则 |
| --- | --- |
| `/health`、`/health?id=1` | 是，两者的路径都是 `/health` |
| `/health/` | 否，尾部多了斜杠 |
| `/health/check`、`/healthabc` | 否，完整路径不同 |

### 2. 普通前缀匹配

用于将同一组路径交给相同的处理规则。例如把 `/api/` 下的请求交给后端。

```nginx
location /api/ {
    proxy_pass http://backend;
}
```

| 请求 URI | 处理结果 |
| --- | --- |
| `/api/`、`/api/users`、`/api/users/100` | 命中前缀，交给后端 |
| `/api` | 少了尾斜杠，在本例的代理配置下会触发补斜杠的 301，除非另有精确规则接管 |
| `/api123` | 不符合 `/api/` 前缀 |

前缀按字符匹配。写成 `location /api` 时，`/api123` 和 `/apitest` 也会符合前缀。想把 `/api/` 子路径与其他同名开头的路径分开时，保留尾斜杠。

多个前缀同时符合时，先选最长的。下面用返回文本区分各条规则：

```nginx
location /           { return 200 "root"; }
location /api/       { return 200 "api"; }
location /api/users/ { return 200 "users"; }
```

请求 `/api/users/100` 时，`/`（1 个字符）、`/api/`（5 个字符）和 `/api/users/`（11 个字符）都符合，`/api/users/` 最长。这个例子中没有正则规则，最终返回 `users`。

### 3. 前缀匹配 `^~`

当某个路径前缀要专门交给一个处理方式时，可以用 `^~` 让它在成为同层最长前缀后跳过同层正则。

```nginx
location ^~ /static/ {
    return 200 "Static";
}

location ~* \.jpg$ {
    return 200 "Image";
}
```

`/static/logo.jpg` 返回 `Static`，因为 `/static/` 是最长前缀。`/uploads/logo.jpg` 没有命中该前缀，可以命中图片正则，返回 `Image`。

如果增加一个更长的普通前缀，例如 `location /static/private/`，那么请求 `/static/private/logo.jpg` 的最长前缀是 `/static/private/`。它没有 `^~`，因此图片正则仍会参与匹配。

### 4. 区分大小写的正则 `~`

当匹配条件是文件后缀或路径模式时，可以使用正则。下面的 `\.jpg$` 要求路径结尾为小写 `.jpg`。其中 `\.` 匹配字面点号，`$` 表示字符串末尾。

```nginx
location ~ \.jpg$ {
    root /var/www/images;
}
```

| 请求 URI | 命中这条规则 |
| --- | --- |
| `/logo.jpg`、`/images/logo.jpg` | 是 |
| `/logo.JPG`、`/logo.png` | 否 |

### 5. 不区分大小写的正则 `~*`

下面用同一条规则为多种图片类型设置缓存期限。示例假定已在站点层设置资源目录。

```nginx
location ~* \.(jpg|jpeg|png|gif|svg)$ {
    expires 7d;
}
```

| 请求 URI | 命中这条规则 |
| --- | --- |
| `/logo.jpg`、`/logo.JPG`、`/images/a.PNG` | 是 |
| `/index.html` | 否 |

如果 `location ~ \.jpg$` 和 `location ~ ^/images/.*\.jpg$` 都能匹配 `/images/logo.jpg`，Nginx 使用配置里先出现的那条。要让 `/images/` 的专用规则先处理，就把它放在通用 JPG 规则之前。

## Location 匹配模拟器

输入 URI 或点击一个示例，再修改规则的路径、修饰符或先后顺序。试试 `/api/test.jpg` 和 `/api/users/a.jpg`：前者的最长前缀带 `^~`，后者的最长前缀是普通的 `/api/users/`，所以仍会检查正则。

<NginxLocationSimulator />

模拟器展示位置选择过程。配置块里的代理、重定向和内部跳转可用下文的 Nginx 示例验证。

## Location 匹配优先级

下面的顺序适用于同一层级的五种常用规则。Nginx 会先找出最长匹配前缀，再根据它是否带 `^~` 决定要不要检查同层正则。

| 顺序 | 如何决定 |
| --- | --- |
| 1 | 发现 `=` 精确匹配，直接结束 |
| 2 | 最长的匹配前缀带 `^~`，使用它并跳过同层正则 |
| 3 | 按配置顺序检查 `~` 和 `~*`，使用第一个命中的正则 |
| 4 | 没有正则命中，使用已找到的最长前缀。若只有 `location /` 符合，它就是兜底前缀 |

以下用五条规则演示这几个检查步骤：

```nginx
location = /health {
    access_log off;
    return 200 "OK";
}

location ^~ /api/ {
    proxy_pass http://backend;
}

location /images/ {
    root /srv/media;
}

location ~* \.(png|jpg)$ {
    root /srv/site;
}

location / {
    root /srv/site;
}
```

| 请求路径 | 判定过程 | 最终结果 |
| --- | --- | --- |
| `/health?probe=1` | 精确匹配 `/health` | 返回 200 |
| `/api/export.png` | 最长前缀是带 `^~` 的 `/api/` | 走代理，跳过图片正则 |
| `/images/logo.PNG` | 先记录 `/images/`，随后命中图片正则 | 读取 `/srv/site/images/logo.PNG` |
| `/images/readme.txt` | 图片正则未命中，回到最长前缀 | 读取 `/srv/media/images/readme.txt` |
| `/about.html` | 仅匹配前缀 `/`，正则未命中 | 读取 `/srv/site/about.html` |

普通前缀的先后顺序不决定优先级。正则规则则按配置顺序执行，所以更具体的正则应放在会覆盖它的通用正则之前。若将 `location ^~ /api/` 改成普通的 `location /api/`，表中的 `/api/export.png` 将改走图片正则。

## 普通前缀与正则怎样竞争

可以用 `return 200` 给每条规则打上不同的标记，单独观察 Nginx 选中了哪一个位置。下面的 `server` 可放在测试实例的 `http` 块内，监听本机的 19082 端口。

```nginx
server {
    listen 127.0.0.1:19082;
    default_type text/plain;

    location = / {
        return 200 "exact-home\n";
    }

    location = /health {
        return 200 "exact-health\n";
    }

    location / {
        return 200 "fallback\n";
    }

    location /docs/ {
        return 200 "docs-prefix\n";
    }

    location /docs/internal/ {
        return 200 "internal-prefix\n";
    }

    location ^~ /assets/ {
        return 200 "assets-prefix\n";
    }

    location ~ ^/docs/.*\.html$ {
        return 200 "docs-html-regex\n";
    }

    location ~* \.(html|png)$ {
        return 200 "extension-regex\n";
    }
}
```

| 请求 | 候选位置 | 实际返回 |
| --- | --- | --- |
| `/` | 精确位置 `= /` | `exact-home` |
| `/health?probe=1` | 查询字符串不参与精确匹配 | `exact-health` |
| `/health/` | 尾部斜杠让精确匹配失败，落到 `/` | `fallback` |
| `/docs/internal/readme.txt` | `/docs/internal/` 比 `/docs/` 更长，正则均未命中 | `internal-prefix` |
| `/docs/internal/index.html` | 先找到最长前缀，然后两个正则都能匹配，文档正则排在前面 | `docs-html-regex` |
| `/docs/internal/index.HTML` | 文档正则区分大小写，通用正则忽略大小写 | `extension-regex` |
| `/assets/logo.png` | 带 `^~` 的 `/assets/` 是最长前缀，跳过该层正则 | `assets-prefix` |
| `/assets-old/logo.png` | `/assets/` 前缀未命中，通用正则匹配 | `extension-regex` |

例如，用 `curl -sS http://127.0.0.1:19082/docs/internal/index.html` 可以直接看到 `docs-html-regex`。交换两个正则的位置，同一个请求就会返回 `extension-regex`。交换两个普通前缀的位置，对 `/docs/internal/readme.txt` 的结果没有影响。

`^~` 只在它标记的前缀是**当前层最长匹配前缀**时生效。如果再增加一条更长的普通前缀 `location /assets/generated/`，则 `/assets/generated/logo.png` 会先选中这条普通前缀，然后仍有机会匹配通用的图片正则。

## 嵌套位置如何与外层正则竞争

发生嵌套时，要同时看路径进入了哪条前缀分支，以及每一层是否会检查正则。把下面三条规则放进同一个 `server` 观察：

```nginx
location /reports/ {
    return 200 "reports-prefix\n";

    location ^~ /reports/raw/ {
        return 200 "raw-prefix\n";
    }

    location ~ \.csv$ {
        return 200 "reports-csv-regex\n";
    }
}

location ~ \.(csv|json)$ {
    return 200 "outer-regex\n";
}

location / {
    return 200 "fallback\n";
}
```

| 请求 | 判断过程 | 实际返回 |
| --- | --- | --- |
| `/reports/weekly.csv` | 进入最长前缀 `/reports/` 后，先命中该分支内的 CSV 正则 | `reports-csv-regex` |
| `/reports/raw/data.txt` | 内层选中 `^~ /reports/raw/`，外层正则也未命中 | `raw-prefix` |
| `/reports/raw/data.csv` | 内层的 `^~` 跳过了该分支内的 CSV 正则，但外层的 `/reports/` 是普通前缀，外层正则仍可命中 | `outer-regex` |
| `/other/data.csv` | 未进入 `/reports/` 分支，直接检查外层正则 | `outer-regex` |

若希望 `/reports/raw/data.csv` 留在内部的 `raw-prefix`，还要让外层的 `/reports/` 跳过它所在层的通用正则，例如将外层写成 `location ^~ /reports/`。内层自己的正则依然可以处理 `/reports/weekly.csv`。实际站点里的规则较多时，可以先把候选规则的处理动作临时换成唯一的 `return` 文本，在独立测试实例中确认命中结果后再恢复代理或静态文件处理。

## 路径尾部斜杠与重新匹配

单独处理 `/api` 可以让它的行为一眼看清。下面用 308 跳转到带斜杠的入口，同时保留查询字符串：

```nginx
location = /api {
    return 308 /api/$is_args$args;
}

location ^~ /api/ {
    proxy_pass http://backend/;
}
```

请求 `/api?page=2` 会先收到指向 `/api/?page=2` 的 308。客户端跟随跳转时，新请求命中 `^~ /api/`。由于 `proxy_pass` 带 URI `/`，这次上游收到的路径是 `/?page=2`。相对地，`/apiv2` 不命中这两个位置。检查时先不加 `-L`，用 `curl -i` 观察第一次响应和 `Location`，再按需跟随跳转。

### 对外保留 `/api/`，转发时去掉前缀

如果客户端访问的是 `/api/users`，而后端只定义了 `/users`，可以让 `location` 按 `/api/` 匹配，再让 `proxy_pass` 用 `/` 替换这个前缀：

```nginx
location /api/ {
    proxy_pass http://backend/;
}
```

| 客户端请求 | 后端收到 |
| --- | --- |
| `/api/users` | `/users` |
| `/api/users?page=2` | `/users?page=2` |
| `/api/` | `/` |

这里起作用的是 **`proxy_pass` 地址末尾的 `/`**。在这个普通前缀位置中，如果写成 `proxy_pass http://backend;`，上游收到的仍是 `/api/users`。路径替换在转发时发生，客户端 URL 保持原样。

如果请求恰好是 **`/api`**，上面的代理前缀通常会触发补斜杠的 301。希望直接把 `/api` 也转发到后端根路径时，可以额外声明精确匹配：

```nginx
location = /api {
    proxy_pass http://backend/;
}
```

这样 `/api?probe=1` 会直接转发为 `/?probe=1`。如果要停用这个入口，可以在该精确位置改用 `return 404;`。精确规则只针对 `/api`，`/api/users` 仍由前缀规则处理。

### 用 `rewrite` 去掉 `/api/` 前缀

还可以先改写 Nginx 当前处理的 URI，再把改写结果交给后端。下面的配置可替换前面的 `location /api/`：

```nginx
location /api/ {
    rewrite ^/api/(.*)$ /$1 break;
    proxy_pass http://backend;
}
```

用 `GET /api/users?page=2` 看这两条指令怎样配合：

1. Nginx 按路径 `/api/users` 匹配 `location /api/`。查询参数 `page=2` 不参与位置或改写正则的匹配。
2. `^/api/(.*)$` 捕获前缀后的 `users`，`/$1` 把当前 URI 改为 `/users`。本例没有指定新的查询字符串，原参数会保留。
3. `break` 停止执行这一组改写指令，继续使用当前的 `location /api/`。这里不带 URI 的 `proxy_pass http://backend;` 将改写后的 `/users?page=2` 发给上游。客户端地址仍是原来的 `/api/users?page=2`。

两种写法可以得到相同的上游路径，但日志里的当前 URI 有区别：

| 写法 | `$request_uri` | 本例的 `$uri` | 后端收到 |
| --- | --- | --- | --- |
| `proxy_pass http://backend/;` | `/api/users?page=2` | `/api/users` | `/users?page=2` |
| `rewrite ^/api/(.*)$ /$1 break;` 后接 `proxy_pass http://backend;` | `/api/users?page=2` | `/users` | `/users?page=2` |

固定前缀替换用第一种写法即可。需要用正则提取路径片段，或把路径重新组织成另一种格式时，可以用 `rewrite`。例如把 `/api/v2/users` 转成 `/users?version=2`，可以用 `rewrite ^/api/v([0-9]+)/(.*)$ /$2?version=$1 break;`。如果原请求还带 `page=2`，后端会收到 `/users?version=2&page=2`。

如果把这里的 `break` 改成 **`last`**，Nginx 会用 `/users` 重新匹配 `location`。例如同一个站点还有 `location / { root /var/www/html; }`，而且没有更具体的规则，那么请求会转而尝试读取 `/var/www/html/users`。要在原来的代理位置改完就转发，使用 `break`。要把请求交给另一个位置处理，使用 `last`。

这个示例匹配的是带斜杠的 `/api/`。路径恰好是 `/api` 时，仍按上面的精确匹配或补斜杠逻辑处理。更多例子见本页 [Rewrite 与重定向](#rewrite-与重定向)。

### 命名位置与内部回退

如果需要在 Nginx 内部继续处理，可以使用命名位置。例如下面先按 `root` 查找文件，找不到时将请求交给后端：

```nginx
root /srv/site;

location / {
    try_files $uri @backend_fallback;
}

location @backend_fallback {
    proxy_pass http://backend;
}
```

| 请求 | 处理过程 |
| --- | --- |
| `/favicon.ico`，且文件存在 | `try_files` 找到 `/srv/site/favicon.ico`，在当前位置提供文件 |
| `/products/42?lang=zh`，且文件不存在 | 在同一个请求内进入 `@backend_fallback`，上游收到 `/products/42?lang=zh` |
| `/@backend_fallback` | 先按普通 URI 匹配 `location /`，只有 `try_files` 执行回退时才会进入命名位置 |

`try_files` 的最后一个参数也可以是普通 URI 或状态码。例如 `try_files $uri /index.html;` 在文件不存在时内部跳转到 `/index.html` 并重新匹配位置，`try_files $uri =404;` 则直接返回 404。若用于单页应用，最好把 API 和需要准确返回 404 的静态资源放进各自的位置，以免请求不存在的接口或脚本时收到 HTML 首页。

## 排查时从哪一步看起

1. 用 `nginx -T` 检查生效配置中的目标 `server`，包括由 `include` 引入的正则。检查容器实例时，在容器内执行，例如 `docker exec hello-nginx nginx -T`。
2. 用正确的域名和端口发请求，先确认请求落在预期的虚拟主机。可以用 `curl --resolve` 绕过 DNS 验证。
3. 把请求拆成原始 URI 和匹配用的路径，按精确、前缀、正则的顺序推导。遇到嵌套时分别标出内层、外层的 `^~` 和正则。
4. 检查 `rewrite`、`try_files` 或 `index` 是否触发了内部跳转。比较日志里的 `$request_uri` 和最终的 `$uri`，再看代理日志的 `$upstream_addr` 与 `$upstream_status`。例如 `$upstream_status` 为 `404` 表明曾有上游返回 404，`-` 则提示先检查 Nginx 本地的响应路径。

参见 [location 指令](https://nginx.org/en/docs/http/ngx_http_core_module.html#location)、[try_files 指令](https://nginx.org/en/docs/http/ngx_http_core_module.html#try_files)和 [index 模块](https://nginx.org/en/docs/http/ngx_http_index_module.html)。

# Root 与 Alias

`root` 和 `alias` 都用于把请求路径映射到本地文件系统。配置之前，可以先写出一个具体的 URL 和它对应的目标文件，再选择映射方式。

```nginx
server {
    listen 80;
    server_name example.com;
    root /srv/site;

    location /static/ {
        # 继承 server 层的 root
    }

    location /files/ {
        alias /srv/downloads/;
    }
}
```

| 请求 | 路径计算 | 实际文件 |
| --- | --- | --- |
| `/static/logo.png?v=2` | `/srv/site` + `/static/logo.png` | `/srv/site/static/logo.png` |
| `/files/manual/report.pdf` | `/srv/downloads/` + 去掉 `/files/` 后的 `manual/report.pdf` | `/srv/downloads/manual/report.pdf` |

- **目录结构与 URL 一致时用 `root`。** 文件在 `/srv/site/static/logo.png`，就给 `/static/` 配置 `root /srv/site;`。写成 `root /srv/site/static;` 会再拼接一次 `/static/`。
- **URL 前缀需要指向不同目录时用 `alias`。** `location /files/` 配对 `alias /srv/downloads/;`。在这个目录映射中，保留两处尾部斜杠，避免把目录名与剩余路径直接拼在一起。
- **正则位置里的 `alias` 用捕获组构造目标。** 例如：

```nginx
location ~ ^/avatars/([0-9]+)\.png$ {
    alias /srv/user-images/$1.png;
}
```

请求 `/avatars/42.png` 对应 `/srv/user-images/42.png`，其中 `$1` 来自正则捕获的 `42`。

## 文件存在却拿不到怎么办

1. **先确认位置。** 检查请求是否命中了预期的静态规则，尤其是相同后缀能命中正则时。
2. **再确认计算结果。** 临时在访问日志中加入 `$uri` 与 `$request_filename`，分别查看当前 URI 和 Nginx 计算出的文件路径。
3. **最后检查运行环境。** Nginx 在容器里运行时，路径按容器内部文件系统解析。确认文件已挂载到该路径，worker 对各级目录有遍历权限，对文件有读取权限。404 时重点检查文件路径与回退规则，403 时查看错误日志里是否出现权限不足或目录索引被禁止。

参见 [root 指令](https://nginx.org/en/docs/http/ngx_http_core_module.html#root)和 [alias 指令](https://nginx.org/en/docs/http/ngx_http_core_module.html#alias)。

# Rewrite 与重定向

先确定要改的是客户端访问的地址、Nginx 内部的 URI，还是上游收到的路径。这三个动作分别在不同阶段发生。

| 目的 | 常用指令 | 客户端看到的结果 |
| --- | --- | --- |
| 把旧网址迁到新网址 | `return 301` 或 `return 308` | 收到 3xx 和 `Location`，可发起第二次请求 |
| 在当前请求内改写 URI，并交给另一个位置处理 | `rewrite ... last` | 直接收到内部处理后的响应 |
| 只调整转发给上游的路径前缀 | 带 URI 的 `proxy_pass` | 继续访问原入口，上游收到映射后的路径 |

## 对外跳转：处理旧链接

```nginx
location = /old-docs {
    return 301 /docs/$is_args$args;
}
```

如果请求是 `/old-docs?lang=zh`，`$is_args` 为 `?`，`$args` 为 `lang=zh`，目标路径就是 `/docs/?lang=zh`。没有查询参数时，目标路径为 `/docs/`。

| 状态码 | 用途 | 请求方法 |
| --- | --- | --- |
| `301` | 永久迁移 | 客户端可能将 POST 改为 GET |
| `302` | 临时迁移 | 客户端可能将 POST 改为 GET |
| `307` | 临时迁移，例如暂时切换 API 入口 | 跟随跳转时保留原请求方法和请求体 |
| `308` | 永久迁移，例如正式切换 API 入口 | 跟随跳转时保留原请求方法和请求体 |

调试时先用 `curl -i` 查看状态码和 `Location`，再用 `curl -iL` 观察完整跳转链。只看最终的 200 容易漏掉中间的跳转。

## 内部改写：兼容旧接口路径

```nginx
location /legacy-api/ {
    rewrite ^/legacy-api/(.*)$ /api/$1 last;
}

location ^~ /api/ {
    proxy_pass http://backend;
}
```

请求 `/legacy-api/users?page=2` 先命中旧接口位置。正则捕获 `users`，把当前路径改为 `/api/users`。随后 `last` 触发重新匹配，新的 `/api/` 位置将 `/api/users?page=2` 发给上游。客户端收到的是代理响应，原始请求 URI 仍可从 `$request_uri` 查看。

- **`last`** 停止当前的改写指令，并用新 URI 重新选择 `location`。改写后若反复命中同一规则，达到 10 次内部改写循环上限后会返回 500。
- **`break`** 停止当前的改写指令，在当前 `location` 内继续处理。例如可以先改写 URI，再由同一个位置的 `proxy_pass` 转发。
- **查询参数** 默认随内部改写保留。替换文本如果提供了新的查询参数，原查询参数默认会附加在其后。要丢弃原查询参数，可以在替换文本末尾放一个 `?`。

## 代理路径：一个斜杠的区别

假设都写在普通前缀位置 `location /api/` 里，且请求进入前没有发生 URI 改写：

| 配置 | 请求 `/api/users?page=2` 发给上游的路径 |
| --- | --- |
| `proxy_pass http://backend;` | `/api/users?page=2` |
| `proxy_pass http://backend/;` | `/users?page=2` |
| `proxy_pass http://backend/v1/;` | `/v1/users?page=2` |

带 URI 的写法用指定的 URI 替换匹配到的前缀。上游返回 404 时，先对照它实际收到的路径，再检查上游路由。正则位置和命名位置没有可按这张表替换的固定前缀，应使用不带 URI 的 `proxy_pass`。

参见 [Nginx rewrite 模块](https://nginx.org/en/docs/http/ngx_http_rewrite_module.html)、[proxy_pass 指令](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_pass)和 [HTTP 状态码语义](https://www.rfc-editor.org/rfc/rfc9110.html#name-redirection-3xx)。

# 变量与配置继承

## 通过变量还原请求经过的路径

| 变量 | 示例值 | 用在什么地方 |
| --- | --- | --- |
| `$request_id` | 每次请求生成的标识 | 把 Nginx 日志和后端日志关联起来，需将同一标识传给后端 |
| `$request_method` | `GET` | 区分不同请求方法 |
| `$request_uri` | `/legacy-api/users?page=2` | 查看客户端原始 URI，含查询参数 |
| `$uri` | `/api/users` | 查看当前的规范化路径，内部改写后可能变化 |
| `$args` / `$arg_page` | `page=2` / `2` | 读取整个查询字符串或指定参数 |
| `$host` / `$http_host` | `example.com` / `example.com:19080` | 前者是 Nginx 解析的主机名，后者取原始 Host 头的值 |
| `$server_name` | `example.com` | 判断哪个站点处理了请求 |
| `$remote_addr` | `127.0.0.1` | 查看 Nginx 识别的客户端地址。前面有代理时，需结合实际连接和 Real IP 配置理解 |
| `$request_filename` | `/srv/downloads/report.pdf` | 排查静态文件映射 |
| `$status` / `$upstream_status` | `200` / `200` | 区分客户端最终收到的状态和上游处理状态 |
| `$upstream_addr` | `127.0.0.1:19081` | 确认实际转发到哪个地址和端口 |
| `$request_time` / `$upstream_response_time` | `0.012` / `0.010` | 对比请求总耗时和上游响应耗时，单位为秒 |

静态文件或 `return` 直接产生的响应没有上游，访问日志里的上游变量通常会显示 `-`。发生上游重试时，地址、状态和耗时可能包含多项，可按对应顺序对照。生产日志如果只需要分析路由，可以记录 `$uri`；记录含查询字符串的 `$request_uri` 前要确认参数里是否携带令牌或其他敏感值。

常用内置变量可以直接使用。需要根据请求选择自定义值时，可以在 `http` 层使用 `map`。例如只把公开健康检查标记为 `probe`，其他请求标记为 `normal`：

```nginx
map $uri $request_kind {
    /health probe;
    default normal;
}
```

之后可以在 `log_format` 中使用 `$request_kind`。这里的输入是 `$uri`，所以 `/health?probe=1` 也会匹配 `/health`。

## 继承规则要逐条看

`http → server → location` 表示配置的嵌套关系。每条指令在什么上下文中可用、子层怎样使用父层的值，都由该指令决定。

| 指令 | 父层有配置、子层没有 | 子层也有配置 |
| --- | --- | --- |
| `root` | 沿用父层根目录 | 使用子层设置的根目录 |
| `access_log` | 继承父层的日志设置 | 使用子层的日志设置。同一层可以配置多个日志目标，或用 `off` 关闭 |
| `proxy_set_header` | 继承父层的整组代理请求头 | 当前层只要定义了任何一条，就不再继承父层的这一组 |
| `log_format` | 在 `http` 定义具名格式供下层引用 | `server` 和 `location` 通过 `access_log` 引用格式名 |

例如，在 `server` 中配置 `proxy_set_header Host $host;` 后，如果 `/api/` 只添加 `proxy_set_header X-Request-ID $request_id;`，它就不会继承父层自定义的 `Host`。要同时传入两个头，可以在该位置把两条都写明，或者把公共头整理为片段，在相关位置通过 `include` 加载。使用 `include` 时，其内容按引入位置参与配置。

访问日志使用**请求处理结束时所在的位置**。如果旧接口通过 `rewrite ... last` 进入 `/api/`，它会写入 `/api/` 的日志，仍然可以同时记录 `$request_uri` 和 `$uri` 来还原过程。

参见 [核心变量](https://nginx.org/en/docs/http/ngx_http_core_module.html#variables)、[上游变量](https://nginx.org/en/docs/http/ngx_http_upstream_module.html#variables)、[map 模块](https://nginx.org/en/docs/http/ngx_http_map_module.html)、[访问日志模块](https://nginx.org/en/docs/http/ngx_http_log_module.html)和 [代理请求头规则](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_set_header)。

