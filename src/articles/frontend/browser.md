---
title: 前端-浏览器知识
icon: browser
---

# 前端-浏览器知识

浏览器是前端代码真正运行的地方。我们写下的 HTML、CSS 和 JavaScript，最终都要经过浏览器的解析、调度、网络请求、布局、绘制和事件处理，才会变成用户看到的页面。

如果只会使用框架，很多问题会显得很神秘：

- 为什么首屏慢，明明 JavaScript 文件并不大？
- 为什么修改一个样式会让整个页面卡顿？
- 为什么 `Promise` 的回调总是比 `setTimeout` 更早执行？
- 为什么同一个接口在 Postman 中可以调用，在浏览器中却被 CORS 拦截？
- 为什么刷新页面后有时会瞬间恢复之前的状态？

这些问题背后，通常不是 Vue、React 或某个构建工具的“魔法”，而是浏览器本身的运行机制。

本文以 Chrome / Chromium 为主要参考对象，从“用户输入 URL”开始，沿着网络、解析、渲染、JavaScript 执行和用户交互这条主线，建立一套完整的浏览器模型。

## 如何阅读本章

本文不是要求一次背完的百科全书。建议先顺着主线阅读，再按项目遇到的问题回头查对应章节。

> **小白可读**：编程语言基础不强也可以先读，重点理解浏览器在做什么。

> **学完编程语言后再看**：建议先掌握至少一门语言的变量、函数、调用栈、异步和面向对象，再读这一部分。

> **进阶理解**：涉及渲染流水线、进程架构、缓存协议和性能分析。初学阶段知道它解决什么问题即可，工作中遇到性能、安全或兼容性问题时再深入。

```text
第一层：浏览器是什么、输入 URL 后发生什么、DOM/CSS/JS 是什么
        适合刚开始学习前端的人建立整体地图

第二层：Event Loop、缓存、CORS、渲染流水线、生命周期
        适合已经会写页面，但经常遇到“为什么”的开发者

第三层：Chromium 多进程、Blink/V8、Raster、Composite、BFCache
        适合学完编程语言和计算机网络后回来看
```

---

## 一、浏览器是什么

### 1. 浏览器的本质

浏览器是一种运行在操作系统上的应用程序。它负责把远程服务器提供的资源，按照 Web 标准解释成可以显示、可以交互的页面。

从结果看，浏览器做了四件事：

```text
网络客户端
    负责 DNS、连接服务器、发送 HTTP 请求、接收响应

渲染引擎
    负责解析 HTML、CSS，并把它们变成像素

JavaScript 运行环境
    负责执行脚本，并提供 DOM、BOM、Fetch 等 Web API

UI 容器
    负责标签页、地址栏、前进后退、书签、权限提示和窗口
```

所以，可以先用一个实用的公式理解浏览器：

```text
浏览器 = 网络客户端 + 渲染引擎 + JavaScript 运行环境 + UI 容器
```

图：浏览器核心模型

![浏览器核心模型](/images/frontend/browser/browser-core-model.png)

这个公式不是浏览器源码中的严格模块划分，而是一种帮助我们建立全局认识的模型。

### 2. 为什么浏览器不只是“打开网页的软件”

假设服务器返回以下内容：

```html
<button id="save">保存</button>
<script>
  document.querySelector("#save").addEventListener("click", () => {
    alert("已保存");
  });
</script>
```

浏览器至少要完成这些工作：

1. 通过网络拿到 HTML。
2. 识别 `<button>` 和 `<script>` 标签。
3. 根据 HTML 建立 DOM 树。
4. 执行 JavaScript。
5. 把事件监听器挂到按钮上。
6. 把按钮布局、绘制到屏幕上。
7. 处理用户点击，并再次执行回调。

如果没有渲染引擎，HTML 只是字符串；如果没有 JavaScript 运行环境，脚本只是文本；如果没有 UI 容器，用户没有地址栏、标签页和窗口可以使用。

### 3. 浏览器和普通 HTTP 客户端有什么区别

普通 HTTP 客户端，例如 `curl`、Postman 或后端服务中的 HTTP Client，核心任务是：

```text
构造请求 -> 发送请求 -> 接收响应 -> 返回文本或二进制数据
```

浏览器还要继续完成：

```text
响应
  -> 解析 HTML/CSS/JS
  -> 建立 DOM/CSSOM
  -> 布局、绘制、合成
  -> 执行脚本
  -> 处理用户交互
  -> 执行同源策略、安全策略和权限策略
```


| 对比项 | 普通 HTTP 客户端 | 浏览器 |
| --- | --- | --- |
| 主要目标 | 获取和提交数据 | 展示和交互 |
| 是否解析 HTML | 通常不解析 | 会建立 DOM |
| 是否执行 JavaScript | 通常不会 | 会在沙箱中执行 |
| 是否绘制页面 | 不会 | 会 |
| 是否自动管理 Cookie | 取决于客户端 | 按站点管理 |
| 是否受同源策略限制 | 通常不是浏览器同源策略 | 受 SOP、CORS、CSP 等约束 |

### 4. 浏览器和桌面客户端有什么区别

桌面客户端通常直接调用操作系统 API，使用自己的窗口、控件和数据访问逻辑。浏览器则提供了一个统一运行平台：

```text
同一份 HTML/CSS/JavaScript
    -> 可以在 Windows、macOS、Linux、Android、iOS 上运行
    -> 由不同平台的浏览器负责适配窗口、输入设备和图形系统
```

这也是 Web 的重要价值：开发者不用为每一个操作系统重新编写整个界面，只需要遵守浏览器理解的 Web 标准。

但这种便利也带来约束。网页不能随意读取本地文件、访问任意设备、调用任意系统接口，必须通过浏览器提供的安全 API，并经过权限控制。

> **开发关联**：`fetch`、`document.querySelector`、`localStorage` 和 `addEventListener` 都不是 JavaScript 语言本身，而是浏览器提供给 JavaScript 的宿主能力。

---

## 二、浏览器如何发展

### 1. 从文档浏览到应用平台

早期 Web 的目标更接近“在网络上传递文档”。浏览器主要负责：

```text
请求一个 HTML 文档 -> 解析标签 -> 显示文字和链接
```

随着 CSS、JavaScript、图片、表单和 DOM 逐渐加入，浏览器从“文档查看器”变成了应用运行平台。

```text
1990 年代初
    World Wide Web、Mosaic
        -> 让普通用户可以通过图形界面浏览网页

1994-1995
    Netscape Navigator、Internet Explorer
        -> 浏览器进入商业竞争

2000 年代
    Firefox、Safari 等浏览器发展
        -> 标准、扩展、标签页和开发者工具不断成熟

2008
    Chrome 发布，Chromium 开源项目出现
        -> 多进程、V8 和快速迭代成为重要方向

2013
    Blink 从 WebKit 分支出来
        -> Chromium 采用 Blink 作为主要渲染引擎
```

最重要的趋势有三个：

1. 浏览器逐渐从显示文档变成执行程序的平台。
2. JavaScript 性能、标准兼容性和安全隔离越来越重要。
3. 浏览器内核开始形成几个主要技术路线。

### 2. IE、Firefox、Chrome 的演进

IE 曾经长期占据桌面浏览器的主导地位，推动了 Web 的普及，但也留下了大量非标准行为和兼容性问题。这段历史说明：浏览器不仅要实现标准，还要兼容已经存在的网站。

Firefox 基于 Gecko 引擎，长期强调开放标准、扩展能力和用户控制。它让开发者可以在另一个重要内核上验证页面，避免 Web 完全依赖单一实现。

Chrome 的出现带来了几个明显变化：

- 使用 V8 执行 JavaScript。
- 采用多进程架构，提高标签页隔离和稳定性。
- 强调快速发布和自动更新。
- 通过 Chromium 开源项目推动大量浏览器和 WebView 产品。

### 3. Chromium 是什么

Chromium 是一个开源浏览器项目，不等于 Google Chrome。

```text
Chromium
    = 开源浏览器基础项目
    + Blink
    + V8
    + 网络、存储、安全和渲染相关基础能力

Google Chrome
    = Chromium 基础
    + Google 自己的品牌、更新服务、媒体能力、账号能力和部分闭源组件
```

很多产品都使用 Chromium 或其中的一部分，例如基于 Chromium 的浏览器、Electron、部分桌面应用和嵌入式 WebView。

### 4. 为什么形成 Chromium、WebKit、Gecko 等路线

浏览器内核需要同时实现 HTML、CSS、DOM、网络、缓存、存储、安全、字体、图片、视频、图形和操作系统适配。它不是一个普通的 UI 库，而是一整套长期维护的系统工程。

| 技术路线 | 代表性组件 | 主要特点 |
| --- | --- | --- |
| Chromium | Blink + V8 | 生态广、迭代快、被大量产品采用 |
| WebKit | WebKit | 苹果平台的重要 Web 引擎 |
| Gecko | Firefox | Mozilla 主导，强调开放 Web 和独立实现 |

浏览器都会参考相同的 Web 标准，但标准只是行为契约，具体实现仍可能不同。因此前端开发者需要关注标准能力、兼容性和实际浏览器行为。

---

## 三、浏览器内核与整体架构

### 1. 浏览器内核是什么

“浏览器内核”不是一个严格的单一术语。开发者通常用它指浏览器中负责理解和呈现 Web 内容的核心部分，包括：

```text
HTML 解析
CSS 解析
DOM / CSSOM
样式计算
布局
绘制
JavaScript 与页面环境的连接
```

现代浏览器已经是多个进程、多个服务和多个库协作的系统，因此“内核”更像一个方便沟通的概念。

### 2. Blink、WebKit、Gecko 的关系

```text
KHTML
  └── WebKit
        ├── Safari 等苹果平台浏览器
        └── Chromium 早期版本
              └── Blink（2013 年从 WebKit 分支出来）

Gecko
  └── Firefox
```

Blink 和 WebKit 有历史关系，但现在是独立演进的两个项目。Gecko 则是 Firefox 的主要渲染引擎路线。

### 3. Blink 和 V8 的职责区别

| 组件 | 它是什么 | 主要负责 |
| --- | --- | --- |
| Blink | Chromium 的渲染引擎 | HTML、CSS、DOM、布局、绘制、事件和 Web 平台逻辑 |
| V8 | Google 的 JavaScript 引擎 | 解析、编译和执行 JavaScript，管理 JS 堆和垃圾回收 |

可以用一个比喻：

```text
Blink 像“网页操作系统”
    负责页面结构、样式、布局、事件和各种 Web API 的协调

V8 像“JavaScript 处理器”
    负责把 JavaScript 代码变成可以执行的机器指令
```

V8 并不知道如何把 `<div>` 绘制成矩形。Blink 也不会自己执行 JavaScript 语言代码。二者通过绑定层协作：

```text
JavaScript:
    document.querySelector("#app")
        ↓
V8 执行 JS 表达式
        ↓
Blink 提供 document 对象和 DOM 操作
        ↓
DOM 发生变化，渲染流程重新计算
```

### 4. Chrome 的多进程架构

```text
Chrome
├── Browser Process
│   ├── 标签页和窗口管理
│   ├── 地址栏、历史记录、权限
│   └── 进程协调与浏览器级别状态
├── Renderer Process
│   ├── Blink
│   ├── V8
│   ├── DOM / CSSOM
│   ├── 页面事件
│   └── 页面渲染
├── Network Service / Network Process
│   ├── DNS
│   ├── TCP / QUIC
│   ├── TLS
│   ├── HTTP
│   └── 网络缓存
├── GPU Process
│   └── 图形命令、合成和 GPU 资源管理
└── Utility Processes
    └── 音频、视频、数据解码等隔离服务
```

图：Chrome 多进程架构

![Chrome 多进程架构](/images/frontend/browser/chromium-process-architecture.png)

实际版本会持续演进。网络服务在不同版本和配置下可能运行在独立进程或浏览器相关进程中，渲染进程也不一定严格等于一个标签页。重点是理解职责边界。

#### Browser Process

负责创建和销毁标签页、管理窗口和地址栏、处理历史记录、下载、权限、扩展，并协调其他进程。

#### Renderer Process

负责具体页面内容：解析 HTML/CSS，维护 DOM/CSSOM，执行页面 JavaScript，计算布局、绘制和合成，并处理页面事件。

启用站点隔离后，不同站点通常会尽量使用不同的渲染进程，减少一个站点被攻破后直接读取另一个站点页面数据的风险。

#### Network Service / Network Process

负责 DNS、连接复用、代理、证书、TCP、TLS、QUIC、HTTP、请求调度和网络缓存。

#### GPU Process

负责与图形系统和 GPU 协作，可能参与图层合成、纹理处理、视频解码和最终画面提交。

### 5. 为什么采用多进程架构

```text
稳定性：一个页面崩溃，不应该让整个浏览器一起退出
安全性：网页运行在沙箱和站点隔离边界内
响应性：网络、渲染、GPU 和浏览器 UI 可以相互隔离
可维护性：高风险或复杂能力可以拆成独立服务
```

### 6. Process 和 Thread 的区别

| 对比 | Process 进程 | Thread 线程 |
| --- | --- | --- |
| 资源 | 通常拥有独立地址空间 | 共享所属进程的地址空间 |
| 隔离 | 更强 | 更弱 |
| 通信 | 需要进程间通信 | 可直接访问共享内存 |
| 浏览器作用 | 隔离页面和高风险模块 | 在一个进程中处理不同工作 |

“JavaScript 单线程”说的是一个页面主线程上的 JS 执行模型，并不等于整个 Chrome 只有一个线程。Chrome 内部有很多线程，页面也可以使用 Web Worker。

---

## 四、输入 URL 后发生了什么

下面从用户输入：

```text
https://example.com
```

开始，把一次页面导航拆开。

### 1. 全流程总览

```text
用户输入 URL
      ↓
URL 解析、规范化、判断是搜索词还是地址
      ↓
检查 HSTS、Service Worker、浏览器缓存和已有连接
      ↓
DNS 查询：example.com -> IP 地址
      ↓
建立连接
  HTTP/1.1、HTTP/2: TCP
  HTTP/3: QUIC over UDP
      ↓
TLS 握手（HTTPS）
      ↓
发送 HTTP 请求
      ↓
服务器返回状态码、响应头和响应体
      ↓
HTML 下载，预加载扫描器发现子资源
      ↓
HTML Parser 生成 DOM
CSS Parser 生成 CSSOM
JavaScript 在合适的时机执行
      ↓
DOM + CSSOM
      ↓
Style Calculation
      ↓
Layout
      ↓
Paint
      ↓
Raster
      ↓
Composite
      ↓
页面展示
```

图：输入 URL 后的网络链路

![输入 URL 后的网络链路](/images/frontend/browser/url-network-flow.png)

这条链路不是严格的“一次只做完一步再做下一步”。现代浏览器会并行下载资源、复用连接、增量解析和分阶段绘制，所以真实过程通常是交错进行的。

### 2. URL 解析

浏览器首先判断输入内容是什么：完整 URL、缺少协议的域名、搜索关键词，或者带有路径、查询参数和锚点的地址。

```text
https://example.com:443/docs/index.html?lang=zh#browser
\____/ \___________/ \__/ \_______________/ \___________/
协议       主机       端口       路径和查询参数       Fragment
```

浏览器通常会对 URL 做规范化，例如处理默认端口、百分号编码、路径中的 `.` 和 `..` 等。

`#browser` 这样的 Fragment 通常不会发送给服务器，它主要用于客户端定位页面中的锚点或由 JavaScript 读取。

### 3. DNS 查询

域名是给人看的，网络连接需要 IP 地址。DNS 查询可能经过多层缓存：

```text
浏览器 DNS 缓存
      ↓ 未命中
操作系统 DNS 缓存
      ↓ 未命中
本地网络、路由器或企业 DNS
      ↓ 未命中
递归 DNS 服务器
      ↓
根域名服务器、顶级域服务器、权威 DNS 服务器
```

真实实现可能使用 DoH、DoT、操作系统解析器或浏览器自己的网络服务。前端开发者需要知道：

- DNS 解析也会消耗时间。
- DNS 记录可能返回多个地址。
- CDN 会根据网络位置返回更合适的节点。
- DNS 缓存过期后，访问延迟可能再次出现。

### 4. TCP、QUIC 和连接建立

HTTP/1.1 和 HTTP/2 通常建立在 TCP 之上。TCP 通过三次握手建立可靠连接：

```text
客户端 -> SYN       -> 服务器
客户端 <- SYN+ACK   <- 服务器
客户端 -> ACK       -> 服务器
```

HTTP/3 建立在 QUIC 之上，QUIC 使用 UDP 作为底层传输，并在协议内部实现可靠传输、TLS 和多路复用：

```text
HTTP/1.1、HTTP/2
    HTTP -> TLS -> TCP -> IP

HTTP/3
    HTTP/3 -> QUIC + TLS -> UDP -> IP
```

QUIC 的重要特点是减少连接建立等待、支持连接迁移，以及让多个请求流之间相对独立。

### 5. TLS 握手

HTTPS = HTTP over TLS。TLS 主要解决三件事：

1. 机密性：传输内容被加密。
2. 完整性：内容在传输中不能被悄悄修改。
3. 身份认证：浏览器校验服务器证书和域名。

```text
客户端：我支持这些 TLS 版本和密码套件
      ↓
服务器：选择参数，并发送证书
      ↓
客户端：验证证书是否可信、是否匹配当前域名
      ↓
双方：协商会话密钥
      ↓
后续 HTTP 数据使用会话密钥加密
```

HTTPS 不能修复服务器自身的业务漏洞，也不能防止所有 XSS 或 CSRF。它主要保护浏览器到 TLS 终点之间的数据传输。

### 6. 发送 HTTP 请求

```http
GET / HTTP/2
Host: example.com
Accept: text/html,application/xhtml+xml
Accept-Encoding: gzip, br
Accept-Language: zh-CN,zh;q=0.9
User-Agent: ...
Cookie: session_id=...
```

请求头来源可能包括：

- 浏览器根据资源类型自动添加的头。
- 页面所在上下文决定的 `Origin`、`Referer`。
- Cookie 规则自动附加的 `Cookie`。
- JavaScript 通过 `fetch` 显式设置的自定义头。
- Service Worker 拦截并修改或生成的响应。

浏览器不会允许页面 JavaScript 随意设置所有请求头，例如 `Host`、`Cookie` 和部分连接相关头由浏览器控制。

### 7. 服务端响应

```http
HTTP/2 200
Content-Type: text/html; charset=utf-8
Content-Encoding: br
Cache-Control: max-age=60
Set-Cookie: session_id=abc; Secure; HttpOnly; SameSite=Lax
```

浏览器会根据响应头决定是否使用缓存、保存 Cookie、解压响应体、允许跨域脚本读取结果，以及把响应交给哪一种资源解析器。

常见状态码：

| 状态码 | 含义 | 浏览器可能的动作 |
| --- | --- | --- |
| `200` | 成功 | 处理响应体 |
| `301/308` | 永久重定向 | 更新地址并重新请求 |
| `302/307` | 临时重定向 | 按规则重新请求 |
| `304` | 使用协商缓存 | 使用本地缓存内容 |
| `404` | 资源不存在 | 展示错误或由页面处理 |
| `401/403` | 未认证/无权限 | 可能跳转登录或显示错误 |
| `500` | 服务端错误 | 展示错误响应 |

### 8. HTML 下载和子资源发现

HTML 通常是边下载边解析，而不是必须完整下载之后才开始处理。

```html
<link rel="stylesheet" href="/app.css">
<script src="/app.js"></script>
<img src="/logo.png" alt="logo">
```

浏览器发现新的资源请求后，会形成一个请求树：

```text
document.html
├── app.css
├── app.js
├── logo.png
├── font.woff2
└── /api/user
```

浏览器通常还有一个预加载扫描器，在 HTML 解析器之外快速扫描即将到来的标签，提前发现 CSS、JavaScript、图片、字体等资源。

### 9. 浏览器缓存

典型判断过程：

```text
是否有可用的强缓存？
  ├── 有：直接使用本地响应
  └── 没有
        ↓
是否有协商缓存信息？
  ├── 有：发送 If-None-Match / If-Modified-Since
  │       ├── 304：继续使用本地内容
  │       └── 200：下载新内容
  └── 没有：发送完整请求
```

强缓存常见响应头：

```http
Cache-Control: max-age=3600
Expires: Wed, 30 Sep 2026 10:00:00 GMT
```

协商缓存常见响应头和请求头：

```http
响应：ETag: "v123"
请求：If-None-Match: "v123"

响应：Last-Modified: Tue, 29 Sep 2026 08:00:00 GMT
请求：If-Modified-Since: Tue, 29 Sep 2026 08:00:00 GMT
```

`304 Not Modified` 表示本地内容仍然可以使用。

```text
内存缓存
    速度快，生命周期短，适合当前页面或近期使用的资源

磁盘缓存
    速度相对慢，容量更大，浏览器重启后可能仍然存在
```

具体命中哪一级由浏览器、资源类型、大小、当前页面状态和缓存策略共同决定。

### 10. Connection Keep-Alive、HTTP/2 和 HTTP/3

HTTP/1.1 默认倾向于复用 TCP 连接，后续资源可以继续使用已有连接，减少重复握手成本。

HTTP/2 增加二进制帧、多路复用和头部压缩，多个资源可以在一个连接中并行传输。HTTP/3 使用 QUIC，进一步减少连接建立等待，并改善移动网络和丢包场景。

> **开发关联**：HTTP/2 和 HTTP/3 不代表资源越多越好。构建拆分仍然要结合缓存、代码执行、关键资源优先级和服务器配置，不能机械地“所有文件合并”或“所有文件拆开”。

---

## 五、浏览器网络模型

### 1. 浏览器中的请求如何发出去

```text
页面 JavaScript / HTML 元素
          ↓
Blink 提供的 Fetch / Loader / Resource API
          ↓
浏览器网络层
          ↓
DNS、连接池、TLS、HTTP、缓存、代理
          ↓
服务器
```

`fetch`、`XMLHttpRequest`、`img`、`script` 和 `link` 的差异主要在于谁发起请求、响应是否交给 JavaScript、资源如何解析，以及是否受 CORS 读取限制。

| API/元素 | 主要用途 | JavaScript 能否读取响应 | 常见特点 |
| --- | --- | --- | --- |
| `fetch` | 现代异步数据请求 | 可以，但跨域受 CORS 约束 | Promise 风格 |
| `XMLHttpRequest` | 传统异步请求 | 可以，但跨域受 CORS 约束 | 支持进度和事件模型 |
| `img` | 图片 | 通常不能直接读取跨域响应内容 | 浏览器会加载并解码图片 |
| `script` | JavaScript 资源 | 会执行脚本 | 资源加载和执行有特殊规则 |
| `link` | CSS、预加载、图标等 | 取决于资源类型 | 常用于样式和资源提示 |

### 2. 请求头、Cookie 和 Token 什么时候加入

请求发送前，浏览器会综合目标 URL、资源类型、当前页面 origin、`mode`、`credentials`、Cookie 规则、缓存状态和 Service Worker。

如果目标域名、路径、Secure、SameSite 等条件满足，浏览器会自动发送 Cookie：

```http
Cookie: session_id=abc123
```

Token 通常由应用代码显式设置：

```js
fetch("/api/orders", {
  headers: {
    Authorization: `Bearer ${token}`,
  },
});
```

Token 不是浏览器自动理解的认证机制。浏览器只是把允许设置的请求头交给网络层，服务器再解释它。

### 3. Same-Origin Policy

一个源通常由协议、主机和端口组成：

```text
https://app.example.com:443
```

| 地址 | 与 `https://app.example.com` 是否同源 |
| --- | --- |
| `https://app.example.com/user` | 同源 |
| `http://app.example.com/user` | 不同源，协议不同 |
| `https://api.example.com/user` | 不同源，主机不同 |
| `https://app.example.com:8443` | 不同源，端口不同 |

同源策略主要保护“一个源的页面数据不被另一个源随意读取”。它不是“浏览器不能发跨域请求”，而是限制跨源资源的读取和交互方式。

### 4. CORS 和 Preflight OPTIONS

服务器通过响应头授权跨源读取：

```http
Origin: https://app.example.com
Access-Control-Allow-Origin: https://app.example.com
```

对于可能产生副作用、使用自定义头或非简单方法的请求，浏览器可能先发送预检：

```http
OPTIONS /api/orders HTTP/1.1
Origin: https://app.example.com
Access-Control-Request-Method: PUT
Access-Control-Request-Headers: authorization,content-type
```

流程如下：

```text
页面发起跨源 PUT + Authorization
          ↓
浏览器发送 OPTIONS 预检
          ↓
服务器返回允许的源、方法和请求头
          ↓
浏览器通过检查
          ↓
浏览器发送真正的 PUT
```

Postman 能请求成功，不代表浏览器一定能让页面读取响应，因为 Postman 通常不执行浏览器同源策略。

### 5. Cookie、Session 和 Token

```text
Cookie：浏览器保存和自动携带数据的机制
Session：服务端保存会话状态的方式
Token：客户端向服务端证明身份的一种凭证
```

典型 Session 模式：

```text
浏览器 Cookie: session_id=abc123
服务器 Session: abc123 -> user_id=42
```

### 6. 浏览器存储

| 存储 | 生命周期和特点 | 适合场景 |
| --- | --- | --- |
| `localStorage` | 按源保存，浏览器关闭后通常仍在 | 小量偏好设置、非敏感缓存 |
| `sessionStorage` | 按源和标签页会话保存 | 当前标签页的临时状态 |
| IndexedDB | 异步、结构化、容量较大 | 离线数据、复杂本地数据 |
| Cache Storage | 保存 Request/Response 对象 | Service Worker 离线缓存 |
| Cookie | 请求时可自动携带，有大小限制 | 会话标识、服务端状态 |

不要把 `localStorage` 当成安全存储。页面中的 XSS 一旦能够执行 JavaScript，通常也可能读取它。

### 7. Service Worker

Service Worker 可以拦截和处理符合作用域的网络请求：

```text
页面请求 /app.js
      ↓
Service Worker fetch 事件
      ├── 返回 Cache Storage 中的旧资源
      ├── 发请求到网络并缓存新资源
      └── 返回自定义响应
```

它常用于离线应用、缓存策略、后台同步和 Web Push。Service Worker 有自己的生命周期和作用域，并不是“页面里的另一个脚本”，通常还要求 HTTPS，开发环境的 `localhost` 是常见例外。

图：子资源加载与缓存判断

![子资源加载与缓存判断](/images/frontend/browser/resource-loading-cache.png)

### 8. 各种缓存不要混为一谈

```text
DNS 缓存
    保存域名到 IP 的解析结果

HTTP 缓存
    保存 HTTP 响应以及 Cache-Control、ETag 等元数据

内存缓存
    浏览器进程内的快速资源缓存

磁盘缓存
    持久化到本地磁盘的资源缓存

Cache Storage
    由 Service Worker 和应用代码管理的 Request/Response 缓存
```

这些缓存解决的问题不同，不能互相替代。

---

## 六、HTML 解析与 DOM

### 1. HTML Parser 是什么

HTML Parser 是浏览器把 HTML 字节流转换成 DOM 结构的解析器。

```text
HTML 字节
   ↓ 字符解码
字符流
   ↓ Tokenization
标签、属性、文本等 Token
   ↓ Tree Construction
DOM Tree
```

HTML 解析不是简单的正则表达式匹配。HTML 标准定义了复杂的解析规则，包括错误恢复、未闭合标签处理、表格结构修复和脚本执行时机。

### 2. Tokenization

```html
<p class="intro">Hello</p>
```

会被识别为近似这样的 Token：

```text
StartTag: p
Attribute: class = "intro"
Character: Hello
EndTag: p
```

Tokenization 阶段负责识别文本、开始标签、结束标签、注释、DOCTYPE 和属性。

### 3. DOM Tree 如何生成

```text
Document
└── html
    ├── head
    └── body
        └── p.intro
            └── "Hello"
```

浏览器还会为省略的 `html`、`head`、`body` 等结构补齐节点。因此你在源代码中没有写出的节点，DOM 中也可能存在。

### 4. DOM、Node、Element、Document

DOM 是浏览器为文档建立的对象模型，把 HTML 表示成由节点组成的树，让 JavaScript 可以读取和修改页面。

```text
Node
├── Document
├── Element
│   ├── HTMLElement
│   ├── HTMLDivElement
│   └── HTMLButtonElement
├── Text
├── Comment
└── DocumentFragment
```

- `Node` 是更抽象的节点基类。
- `Element` 表示元素节点，例如 `div`、`button`。
- `Document` 表示整个文档，是 DOM 树的入口。
- `Text` 表示文本节点。
- `DocumentFragment` 是可以暂存一组节点的轻量容器。

所以不是所有 Node 都是 Element：

```js
const node = document.body.firstChild;
console.log(node.nodeType);
```

`firstChild` 可能是文本节点，而 `firstElementChild` 才保证返回元素节点。

### 5. DOM 操作为什么可能影响性能

DOM 操作本身不一定慢，问题通常在于它可能触发后续的样式计算、布局、绘制和合成。

```js
for (let i = 0; i < 1000; i++) {
  const item = document.createElement("li");
  item.textContent = `Item ${i}`;
  list.appendChild(item);
}
```

可以使用 `DocumentFragment` 先组织节点，再一次性挂载：

```js
const fragment = document.createDocumentFragment();

for (let i = 0; i < 1000; i++) {
  const item = document.createElement("li");
  item.textContent = `Item ${i}`;
  fragment.appendChild(item);
}

list.appendChild(fragment);
```

还要注意“强制同步布局”：

```js
box.style.width = "500px";
console.log(box.offsetWidth);
box.style.height = "300px";
console.log(box.offsetHeight);
```

读取 `offsetWidth`、`getBoundingClientRect()` 等几何信息时，浏览器为了给出准确结果，可能必须先处理之前积累的样式和布局变化。

更好的习惯是批量写入，再批量读取：

```text
读取布局信息
    ↓
计算结果
    ↓
一次性修改样式
    ↓
下一帧再读取新的布局
```

---

## 七、CSS 与 CSSOM

### 1. CSS 如何加载和解析

浏览器发现：

```html
<link rel="stylesheet" href="/app.css">
```

会请求 CSS 文件，然后经过：

```text
CSS 字节
   ↓ 字符解码
CSS Token
   ↓
CSS Rule
   ↓
CSSOM
```

CSSOM 是 CSS Object Model，表示浏览器解析后的样式规则结构。

### 2. CSSOM 与 Computed Style

浏览器需要把 CSS 规则与 DOM 中的元素匹配，最终得到每个元素的计算样式：

```text
DOM 元素 <div class="card">
      +
CSSOM 规则 .card
      ↓
Computed Style
color: rgb(51, 51, 51)
padding-top: 16px
...
```

CSSOM 不是简单保存原始 CSS 文本，而是包含选择器、属性、值以及继承关系等信息，供浏览器进行样式匹配和计算。

### 3. CSS 为什么可能阻塞渲染

浏览器需要知道元素最终的样式，才能正确计算布局和绘制。因此外部 CSS 往往会阻塞首次渲染。

需要区分三件事：

- CSS 通常不会让 HTML Parser 完全停止构建 DOM。
- 浏览器在完成必要的 CSS 解析前，通常不会绘制最终页面。
- 如果遇到阻塞性的同步 `<script>`，脚本可能需要等待已经发现的样式表，避免脚本读取到不一致的样式状态。

这就是为什么把大量 CSS 放在关键路径上，可能延迟首屏。

### 4. DOM + CSSOM 如何生成 Render Tree

```text
DOM Tree
    +
CSSOM
    ↓
Style Calculation
    ↓
Render Tree
```

Render Tree 只包含需要参与视觉呈现的对象，并携带计算后的样式。

```css
.hidden {
  display: none;
}
```

`display: none` 的元素不会进入最终 Render Tree；`visibility: hidden` 通常仍然参与布局，只是不显示；`opacity: 0` 通常也参与布局和绘制，只是完全透明，是否响应事件还要看其他属性。

```text
display: none
    不参与布局，也不进入 Render Tree

visibility: hidden
    通常参与布局，但不可见

opacity: 0
    通常参与布局和绘制，只是透明
```

> **开发关联**：如果只是暂时隐藏一个元素，选择 `display: none`、`visibility: hidden`、`opacity: 0` 或移出屏幕，得到的布局、事件和性能行为都不同。

---

## 八、浏览器渲染机制

页面渲染可以简化成下面这条流水线：

```text
DOM + CSSOM
    ↓
Style Calculation
    ↓
Layout / Reflow
    ↓
Paint
    ↓
Layer
    ↓
Raster
    ↓
Composite
    ↓
屏幕上的像素
```

不同修改会让流水线从不同阶段重新开始，并不是每一次更新都从头执行。

图：浏览器渲染流水线与常见触发范围

![浏览器渲染流水线与常见触发范围](/images/frontend/browser/rendering-pipeline.png)

### 1. Style Calculation

Style Calculation 是样式计算阶段。浏览器会匹配选择器、处理继承、解析相对单位、计算伪类和伪元素，得到元素的 Computed Style。

### 2. Layout / Reflow

Layout，也常被叫作 Reflow，负责回答：

- 元素的宽度和高度是多少？
- 元素位于页面什么位置？
- 文本换行在哪里？
- 子元素如何排列？
- 父元素尺寸是否需要被内容撑开？

只要一个变化可能影响几何信息，就可能触发布局。`width`、`height`、`margin`、`padding`、`font-size`、`display` 和文本内容变化都可能造成布局变化。

### 3. Paint

Paint 是把已经确定位置和样式的对象记录成绘制指令：

```text
绘制背景色
绘制边框
绘制阴影
绘制文字
绘制图片
绘制圆角和裁剪
```

修改 `background-color` 通常不需要重新计算元素几何位置，因此常见路径是：

```text
Style Calculation -> Paint -> Raster -> Composite
```

但“通常”不是“永远”。复杂滤镜、阴影、混合模式、层级关系和浏览器实现可能让实际成本不同。

### 4. Layer

浏览器会把部分内容提升到独立图层，让这些内容可以独立绘制或移动，避免每次变化都重新绘制整个页面。

可能影响图层创建的因素包括：

- `transform`。
- `opacity` 动画。
- `will-change`。
- `position: fixed` 在某些场景下的处理。
- 3D 变换、视频、Canvas 等。

并不是每一个 DOM 元素都对应一个独立图层。图层太多也会增加内存和合成成本。

### 5. Raster

Raster 是把绘制指令转换成位图或纹理的过程。它可能由 CPU、GPU 或二者协作完成，取决于平台、内容和浏览器实现。

```text
Paint 记录“画什么”
Raster 生成“像素数据”
```

大图片、复杂阴影、滤镜和大量文本都可能让 Raster 成为性能瓶颈。

### 6. Composite

Composite 是把不同图层按照层级、位置、透明度和变换组合起来，形成最终画面。

如果一个动画只改变 `transform` 或 `opacity`，且元素已经处于合适的独立图层，浏览器可能只需要重新合成：

```text
已有图层
    ↓
修改 transform / opacity
    ↓
Composite
    ↓
新画面
```

这通常比重新布局、重新绘制更省主线程工作。

### 7. GPU 加速

GPU 擅长并行处理图像、纹理和几何变换。浏览器会把适合的绘制或合成任务交给 GPU，但 GPU 加速不是一个可以通过“加一个属性”无条件获得的开关。

```text
transform: translateZ(0)
    不等于所有性能问题都会消失
```

强行创建大量图层可能导致 GPU 内存增加、图层上传成本增加、合成阶段变慢和移动设备耗电增加。

### 8. Reflow、Repaint、Composite 对比

| 操作 | 可能触发 | 原因 |
| --- | --- | --- |
| 修改 `width` | Layout、Paint、Raster、Composite | 几何尺寸改变，可能影响后续元素 |
| 修改 `font-size` | Layout、Paint、Raster、Composite | 文本尺寸和换行可能改变 |
| 修改 `background-color` | Paint、Raster、Composite | 视觉内容改变，但几何通常不变 |
| 修改 `color` | Paint、Raster、Composite | 文字外观改变 |
| 修改 `transform` | 很多情况下只需 Composite | 几何位置由合成阶段变换 |
| 修改 `opacity` | 很多情况下只需 Composite | 图层透明度可在合成阶段调整 |
| 修改 `display` | Style、Layout、Paint、Composite | 元素是否参与布局发生变化 |

这是一种常见路径，不是浏览器永远固定的实现承诺。

### 9. 用代码理解三种更新

```js
// 可能触发 Layout，因为宽度影响几何尺寸
box.style.width = "600px";

// 通常不影响几何，只需要重新绘制外观
box.style.backgroundColor = "tomato";

// 在适合的图层条件下，可能只需要重新合成
box.style.transform = "translateX(100px)";
```

性能优化的目标不是“永远不触发 Layout”，而是减少不必要的布局、避免读写交错造成强制同步布局、对连续动画优先考虑 `transform` 和 `opacity`，并使用 Performance 面板验证。

---

## 九、JavaScript 执行机制

### 1. V8 是什么

V8 是 Chrome 和 Chromium 使用的 JavaScript 引擎，也被 Node.js 等环境采用。它负责解析 JavaScript、构建抽象语法树、生成字节码、执行代码、JIT 优化、管理 JS 堆和垃圾回收。

### 2. JavaScript Engine 和 Rendering Engine

| 对比 | JavaScript Engine | Rendering Engine |
| --- | --- | --- |
| Chrome 中的代表 | V8 | Blink |
| 处理对象 | JavaScript 代码和对象 | HTML、CSS、DOM、布局、绘制 |
| 是否知道 DOM | 本身不知道，依赖宿主绑定 | 负责实现 DOM |
| 是否负责绘制页面 | 不负责 | 负责 |

V8 可以在没有浏览器的环境运行 JavaScript，例如 Node.js；但 `document`、`window`、`fetch` 并不是 V8 自动带来的，它们由宿主环境提供。

### 3. JS 解析、AST 和字节码

```js
const total = price * count;
```

大致经历：

```text
源代码
  ↓ 词法和语法分析
AST（抽象语法树）
  ↓
字节码
  ↓
解释执行
```

AST 是代码结构的树形表示。编译器、Babel、ESLint 和格式化工具都可能使用类似的语法树。

### 4. JIT

JIT，Just-In-Time Compilation，即时编译。V8 会先让代码较快开始执行，再观察哪些函数和路径执行频繁，把热点代码优化成更高效的机器代码。

```text
代码第一次执行
    ↓
生成并执行字节码
    ↓
收集类型和执行信息
    ↓
热点代码进入优化编译
    ↓
生成更快的机器代码
```

如果后续发现之前的类型假设不成立，V8 可能反优化，回到更通用的执行路径。

### 5. Call Stack、Heap 和 Garbage Collection

调用栈记录当前正在执行的函数：

```text
Call Stack
┌────────────┐
│ console...  │
├────────────┤
│ b()         │
├────────────┤
│ a()         │
├────────────┤
│ global      │
└────────────┘
```

Heap 是保存对象、数组、函数闭包等动态数据的区域。垃圾回收器会识别不再可达的对象并回收它们占用的内存。

```js
let data = new Array(1000000).fill("x");
data = null;
```

常见导致内存持续增长的原因包括事件监听器没有移除、定时器一直持有对象引用、全局数组不断追加数据、闭包意外保留大对象和无上限缓存。

### 6. JavaScript 为什么是单线程模型

页面主线程采用单线程 JS 执行模型，主要是为了让 DOM 操作更容易保持一致。如果多个线程同时修改同一个 DOM 树，就需要大量锁和同步规则。

但浏览器不是只有一个线程：

- 网络线程处理网络事件。
- GPU 线程处理图形相关工作。
- Web Worker 可以执行独立 JavaScript。
- 浏览器服务协作处理定时器、文件和其他能力。

主线程可能同时执行 JavaScript、HTML 解析、CSS 样式计算、Layout、Paint 记录和事件回调。

如果主线程长时间执行同步 JavaScript，用户可能看到点击无响应、滚动停顿、动画掉帧和输入延迟增加。因此优化 JavaScript 还包括避免长任务、拆分工作、推迟非关键逻辑和合理使用 Worker。

---

## 十、Event Loop

### 1. 几个核心角色

```text
Call Stack
    当前正在执行的 JavaScript

Web APIs
    浏览器提供的定时器、网络、DOM 事件、观察器等能力

Task Queue
    宏任务队列，例如定时器、部分事件和网络回调

Microtask Queue
    微任务队列，例如 Promise.then、queueMicrotask

Event Loop
    在合适时机把任务放入 Call Stack，并协调渲染
```

可以简化为：

```text
执行一个 Task
    ↓
清空 Microtask Queue
    ↓
如果时机合适，执行 requestAnimationFrame
    ↓
执行渲染
    ↓
进入下一个 Task
```

实际调度会受浏览器、页面可见性、设备刷新率和任务来源影响，这个图用于理解基本顺序。

图：Event Loop、宏任务、微任务与渲染

![Event Loop、宏任务、微任务与渲染](/images/frontend/browser/event-loop.png)

### 2. setTimeout、Promise 和 async/await

```js
console.log("1");

setTimeout(() => {
  console.log("2");
}, 0);

Promise.resolve().then(() => {
  console.log("3");
});

console.log("4");
```

输出通常是：

```text
1
4
3
2
```

当前 Task 结束后，浏览器会先清空微任务队列，再进入后续任务，所以 Promise 回调通常早于 `setTimeout`。

`setTimeout(fn, 0)` 的意思是“最早在计时器允许且事件循环有机会时执行”，不是“立刻执行”。

`async/await` 可以理解为 Promise 的语法形式：

```js
async function run() {
  console.log("A");
  await Promise.resolve();
  console.log("B");
}

run();
console.log("C");
```

输出：

```text
A
C
B
```

执行到 `await` 后，函数后半段会在 Promise 微任务中继续。

### 3. requestAnimationFrame

`requestAnimationFrame` 用于请求浏览器在下一次绘制前调用回调：

```js
function move(timestamp) {
  box.style.transform = `translateX(${timestamp / 10}px)`;
  requestAnimationFrame(move);
}

requestAnimationFrame(move);
```

它适合视觉动画，因为浏览器可以把回调和屏幕刷新节奏结合起来。不要用 `setInterval` 盲目模拟动画。

```text
用户输入 / 定时器 / 网络回调
          ↓
      JavaScript Task
          ↓
      Microtask
          ↓
 requestAnimationFrame
          ↓
       Style/Layout/Paint
          ↓
        屏幕刷新
```

### 4. 微任务和 Worker

如果不断生成微任务，浏览器可能一直清空 Microtask Queue，迟迟没有机会处理下一轮用户事件和渲染：

```js
function loop() {
  queueMicrotask(loop);
}

loop();
```

“异步”不等于“一定不会卡顿”。大量 Promise 回调也可能形成长任务。

Worker 有独立的 JavaScript 执行环境和事件循环，不能直接访问页面 DOM，适合执行计算密集型工作，再通过消息把结果传回主线程：

```js
const worker = new Worker("/worker.js");
worker.postMessage({ numbers });

worker.onmessage = (event) => {
  console.log(event.data);
};
```

---

## 十一、BOM

### 1. BOM 是什么

BOM，Browser Object Model，是浏览器对象模型。它描述的是“浏览器窗口和环境”，而不是页面文档本身。

```text
DOM
    研究页面里有什么
    例如 div、button、文本和节点树

BOM
    研究浏览器环境是什么
    例如窗口、地址、历史、屏幕、网络和存储
```

### 2. window

`window` 表示当前浏览器窗口或页面环境，是许多浏览器 API 的全局入口：

```js
window.innerWidth;
window.setTimeout;
window.location;
window.document;
```

在浏览器普通脚本中，全局变量和 `window` 可能存在关联，但 ES Module、严格模式和不同执行环境会让细节有所不同。

### 3. location

`location` 表示当前页面地址：

```js
location.href;
location.origin;
location.pathname;
location.search;
location.hash;
```

修改 `location.href` 通常会触发导航。修改 `location.hash` 通常只改变片段并触发相应的历史和事件行为，不一定重新请求整个文档。

### 4. history

`history` 管理浏览历史：

```js
history.pushState({ page: 2 }, "", "/page/2");
history.replaceState({ page: 2 }, "", "/page/2");
```

单页应用常用 History API 改变地址而不重新加载文档，再通过路由系统更新页面。

### 5. navigator

`navigator` 提供浏览器和设备环境信息：

```js
navigator.userAgent;
navigator.language;
navigator.onLine;
navigator.hardwareConcurrency;
```

不要过度依赖 User-Agent 判断能力。能力检测通常比浏览器名称检测更可靠。

### 6. screen

`screen` 描述设备屏幕的一些信息：

```js
screen.width;
screen.height;
screen.availWidth;
screen.availHeight;
```

它和 `window.innerWidth` 不同。`window.innerWidth` 更接近当前页面视口，`screen` 更接近物理显示区域。

### 7. performance

`performance` 提供高精度时间和性能测量能力：

```js
performance.now();
performance.getEntriesByType("navigation");
performance.mark("start");
performance.measure("work", "start");
```

浏览器的 Performance 面板和页面中的 Performance API 可以配合使用。

### 8. localStorage 和 sessionStorage

它们常被归在 BOM 相关能力中，也常被称作 Web Storage：

```js
localStorage.setItem("theme", "dark");
sessionStorage.setItem("draft", "hello");
```

它们按源隔离，API 同步，数据量不适合很大。需要存储复杂数据或避免阻塞主线程时，可以考虑 IndexedDB。

---

## 十二、用户交互

### 1. 鼠标、键盘和触摸事件

```text
鼠标：click、mousedown、mouseup、mousemove、mouseenter
键盘：keydown、keyup
触摸：touchstart、touchmove、touchend
表单：input、change、submit、focus、blur
```

### 2. Pointer Event

Pointer Event 试图用统一模型描述鼠标、触摸笔和触控笔：

```js
button.addEventListener("pointerdown", (event) => {
  console.log(event.pointerType); // mouse / touch / pen
});
```

对于需要同时支持鼠标和触摸的拖拽、绘图、手势组件，Pointer Event 往往比分别监听 Mouse Event 和 Touch Event 更容易维护。

### 3. Capture、Target 和 Bubbling

事件传播可以简化为：

```text
window
  ↓ 捕获阶段
document
  ↓
parent
  ↓
button
  ↑ 目标阶段
parent
  ↑ 冒泡阶段
document
  ↑
window
```

示例：

```js
parent.addEventListener("click", () => {
  console.log("parent bubble");
});

parent.addEventListener(
  "click",
  () => {
    console.log("parent capture");
  },
  true,
);

button.addEventListener("click", () => {
  console.log("button");
});
```

点击按钮时，捕获监听器先执行，目标监听器执行后，事件再向上冒泡。

### 4. preventDefault 和 stopPropagation

```js
link.addEventListener("click", (event) => {
  event.preventDefault();
  // 阻止链接默认跳转
});

child.addEventListener("click", (event) => {
  event.stopPropagation();
  // 阻止事件继续传播到父元素
});
```

| API | 作用 |
| --- | --- |
| `preventDefault()` | 阻止浏览器默认行为 |
| `stopPropagation()` | 阻止事件继续捕获或冒泡 |
| `stopImmediatePropagation()` | 连同同一元素上的后续监听器也停止 |

### 5. 事件委托

```js
list.addEventListener("click", (event) => {
  const item = event.target.closest("[data-id]");
  if (!item) return;
  console.log(item.dataset.id);
});
```

事件委托利用冒泡，让父元素统一处理动态子元素事件，减少大量监听器。但要注意 `event.target` 可能是子节点，通常需要使用 `closest` 做边界判断。

---

## 十三、页面生命周期

### 1. 页面加载的关键事件

```text
开始导航
  ↓
document 开始解析
  ↓
DOMContentLoaded
  ↓
图片、字体、iframe 等资源继续完成
  ↓
load
```

#### DOMContentLoaded

当 HTML 文档解析完成，DOM 建立完成，并且需要等待的延迟脚本执行完后触发。它通常不等待所有图片和外部资源完成。

```js
document.addEventListener("DOMContentLoaded", () => {
  console.log("DOM 可以使用了");
});
```

#### load

当页面及其依赖资源完成加载后触发：

```js
window.addEventListener("load", () => {
  console.log("页面资源加载完成");
});
```

现代应用不应把所有初始化都延迟到 `load`，否则可能让用户等待图片、广告和非关键资源。

### 2. beforeunload、unload、pagehide

`beforeunload` 可以用于在页面离开前提示用户保存未完成的编辑，但浏览器对提示有严格限制，不能自定义任意弹窗内容。

`unload` 不推荐用来做关键保存逻辑，因为它可能影响 BFCache，并且在移动端、崩溃或系统结束进程时并不可靠。

`pagehide` 更适合观察页面离开或进入缓存：

```js
window.addEventListener("pagehide", (event) => {
  console.log("页面隐藏，是否进入 BFCache：", event.persisted);
});
```

### 3. visibilitychange

```js
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    pauseVideo();
  } else {
    resumeVideo();
  }
});
```

它适合暂停动画、视频、轮询和非必要计算。页面切到后台时，定时器可能被节流，不要假设它仍以可见页面的频率执行。

### 4. pageshow 和 pagehide

页面首次显示和从 BFCache 恢复时都可能触发 `pageshow`：

```js
window.addEventListener("pageshow", (event) => {
  if (event.persisted) {
    console.log("页面从 BFCache 恢复");
  }
});
```

### 5. BFCache

BFCache，Back/Forward Cache，是浏览器保存整个页面快照的机制。用户后退或前进时，浏览器可能直接恢复之前的页面，而不是重新请求、解析和执行一遍。

```text
页面 A -> 页面 B
          ↓
    返回页面 A
          ↓
可能从 BFCache 恢复 A
```

进入 BFCache 后，页面 JavaScript 状态、DOM 和滚动位置可能保留。恢复时应通过 `pageshow`、`visibilitychange` 等事件检查需要刷新或重新同步的数据。

`unload` 监听器、某些打开的连接、页面策略和浏览器限制都可能阻止进入 BFCache。可以在 Chrome DevTools 的 Application 或 Performance 相关信息中查看原因。

---

## 十四、浏览器安全机制

### 1. Same-Origin Policy

同源策略限制跨源页面读取彼此的数据，是浏览器隔离不同网站的基础。

### 2. CORS

CORS 是服务器通过响应头授权跨源读取。它不是前端 JavaScript 的开关，前端无法仅靠 `mode: "no-cors"` 获得可读的跨域响应。

### 3. CSP

CSP，Content Security Policy，通过响应头限制页面可以加载和执行什么内容：

```http
Content-Security-Policy:
  default-src 'self';
  script-src 'self' https://cdn.example.com;
```

CSP 可以降低 XSS 的影响，但配置不当也会阻止合法脚本、内联样式和第三方资源。

### 4. XSS

XSS 是攻击者让恶意脚本在受害者页面上下文中执行。

常见防护：

- 对输出进行上下文相关转义。
- 不直接把不可信字符串交给 `innerHTML`。
- 使用安全的模板渲染方式。
- 配置 CSP。
- 重要 Cookie 使用 `HttpOnly`。

### 5. CSRF

CSRF 利用浏览器会自动携带 Cookie 的特点，诱导用户向目标站点发起非预期请求。

常见防护：

- `SameSite` Cookie。
- CSRF Token。
- 校验 `Origin` 或 `Referer`。
- 对敏感操作使用合适的身份确认。

### 6. HTTPS 和 Sandbox

HTTPS 通过 TLS 保护传输安全，并让浏览器可以验证证书和域名。登录、支付、会话和个人数据不应使用明文 HTTP。

浏览器会限制网页脚本访问本地文件、设备和系统资源。iframe 还可以通过 `sandbox` 属性进一步限制能力：

```html
<iframe src="/untrusted.html" sandbox></iframe>
```

Sandbox 的具体能力由允许项组合决定，不能简单理解成“打开后完全安全”。

### 7. Cookie 的 SameSite、HttpOnly、Secure

```http
Set-Cookie: session_id=abc;
  Secure;
  HttpOnly;
  SameSite=Lax
```

| 属性 | 作用 |
| --- | --- |
| `Secure` | 通常只通过 HTTPS 发送 |
| `HttpOnly` | JavaScript 不能通过 `document.cookie` 读取 |
| `SameSite` | 限制跨站场景下 Cookie 的发送 |

`HttpOnly` 不能防止服务器端会话被滥用，也不能修复所有 XSS；它主要降低脚本直接窃取 Cookie 的风险。

---

## 十五、浏览器性能

### 1. Critical Rendering Path

关键渲染路径是浏览器从获取资源到把首屏内容显示出来的过程：

```text
HTML
  ↓
DOM
  +
CSS
  ↓
CSSOM
  ↓
Render Tree
  ↓
Layout
  ↓
Paint
  ↓
Composite
  ↓
首屏像素
```

性能优化的核心问题是：哪些资源和任务阻塞了用户看到主要内容？

### 2. 常见性能指标

| 指标 | 含义 | 开发者关心什么 |
| --- | --- | --- |
| TTFB | 从请求开始到收到响应第一字节 | 服务端、网络、CDN 和连接建立 |
| First Paint | 首次绘制出任何像素 | 页面是否开始有视觉反馈 |
| FCP | 首次绘制文本、图片等内容 | 用户何时看到第一批内容 |
| LCP | 主要内容元素完成显示的时间 | 首屏主体是否及时出现 |
| CLS | 布局意外移动的程度 | 页面是否“跳动” |
| INP | 用户交互到页面响应的延迟表现 | 点击、输入和交互是否顺畅 |

这些指标需要结合真实用户数据和实验室数据解释，不应只盯着单个数字。

### 3. requestAnimationFrame

连续视觉更新应优先使用 `requestAnimationFrame`：

```js
function render() {
  box.style.transform = `translateX(${position}px)`;
  position += 1;
  requestAnimationFrame(render);
}

requestAnimationFrame(render);
```

同时要避免在每一帧做大量 DOM 查询、布局读取和复杂计算。

### 4. Lazy Loading、Code Splitting

懒加载是“等资源接近需要时再加载”：

```html
<img src="photo.jpg" loading="lazy" alt="风景">
```

适合首屏外的图片、视频和非关键模块。首屏最大内容或首屏关键字体不能盲目懒加载，否则可能延迟 LCP。

代码分割把一个大 JavaScript 包拆成多个按需加载的 chunk：

```js
const AdminPage = () => import("./AdminPage.js");
```

它可以减少首屏下载和解析成本，但也可能增加后续路由切换请求，应结合缓存和访问概率设计。

### 5. Preload、Prefetch 和 Preconnect

```html
<!-- 当前页面很快需要的高优先级资源 -->
<link rel="preload" href="/main.css" as="style">

<!-- 未来导航可能需要的低优先级资源 -->
<link rel="prefetch" href="/next-page.js">

<!-- 提前建立跨域连接 -->
<link rel="preconnect" href="https://cdn.example.com">
```

```text
preload
    当前页面很快需要，使用错误会造成竞争和浪费

prefetch
    未来可能需要，优先级通常更低

preconnect
    提前完成 DNS、TCP/TLS 等连接准备
```

资源提示不是越多越好，关键是告诉浏览器真正重要的依赖关系。

### 6. CDN

CDN 通过分布式节点把静态资源放到更接近用户的位置，降低网络距离和源站压力：

```text
用户
  ↓
就近 CDN 节点
  ├── 命中：直接返回静态资源
  └── 未命中：回源站拉取并缓存
```

CDN 仍需要正确的缓存头、版本化文件名、压缩和 HTTPS 配置。

### 7. 实际开发中的性能检查顺序

```text
1. 先看 TTFB 和资源瀑布图
2. 再看关键 CSS、字体和 JavaScript 是否阻塞首屏
3. 看主线程是否有长任务
4. 看 Layout、Paint、Raster 和 Composite 是否异常
5. 看图片、字体和第三方脚本
6. 用真实用户指标验证优化是否有效
```

不要一开始就把所有问题归因于 JavaScript。网络、服务端、图片尺寸、字体、布局和第三方脚本都可能是瓶颈。

---

## 十六、Chrome DevTools

Chrome DevTools 是理解浏览器运行过程的主要工具。每个面板解决的问题不同。

| 面板 | 主要用途 | 常见问题 |
| --- | --- | --- |
| Elements | 查看和修改 DOM、CSS、盒模型 | 元素为什么没有显示、样式为什么不生效 |
| Console | 执行 JS、查看日志和异常 | 代码报错、对象状态、API 调试 |
| Sources | 断点、单步调试、查看源代码 | 函数什么时候执行、变量如何变化 |
| Network | 查看请求、响应、缓存和瀑布图 | 接口失败、CORS、资源慢、缓存异常 |
| Performance | 录制加载、交互和渲染 | 长任务、掉帧、Layout/Paint 成本 |
| Memory | 堆快照、内存时间线 | 内存泄漏、对象为什么没有释放 |
| Application | Cookie、Storage、Cache、Service Worker | 登录状态、离线缓存、PWA 问题 |
| Lighthouse | 性能、可访问性、最佳实践和 SEO 审计 | 页面整体质量和优化建议 |

### 1. Elements

Elements 面板展示当前 DOM，而不只是服务器返回的原始 HTML。JavaScript 修改后的节点、计算样式和事件监听器都可以在这里观察。

### 2. Console

Console 适合快速验证：

```js
document.querySelector("button");
performance.getEntriesByType("resource");
```

但不要把 Console 中临时改的样式当成代码已经修改。

### 3. Sources

Sources 可以设置断点、条件断点和事件断点。排查“点击没有反应”时，可以从事件监听器、调用栈和断点开始。

### 4. Network

重点看 Request URL、方法、Status Code、Request Headers、Response Headers、Timing、Initiator、Size、缓存命中情况，以及是否发生预检 OPTIONS。

### 5. Performance

录制一次页面操作后，可以看到：

```text
主线程任务
JavaScript 调用
Recalculate Style
Layout
Paint
Composite Layers
网络请求
帧和交互响应
```

### 6. Memory、Application、Lighthouse

Memory 可以通过 Heap Snapshot 查找仍被引用的对象，比较多次快照来定位疑似泄漏。

Application 可以查看 Cookies、Local Storage、Session Storage、IndexedDB、Cache Storage、Service Workers 和清理站点数据。

Lighthouse 会从性能、可访问性、最佳实践和 SEO 等方向给出审计报告。它是发现问题的工具，不是最终真相；实验室环境和真实用户网络可能不同。

---

## 十七、把所有知识串起来

现在重新看一次 `https://example.com`：

```text
用户在地址栏输入 URL
      ↓
Browser Process 接收导航请求
      ↓
浏览器解析 URL，检查历史、缓存、Service Worker 和安全策略
      ↓
Network Service 处理 DNS、连接、TLS 和 HTTP
      ↓
服务器返回 HTML
      ↓
Renderer Process 接收 HTML
      ↓
HTML Parser 逐步生成 DOM
      ↓
发现 CSS、JS、图片、字体等子资源
      ↓
Network Service 继续调度资源请求
      ↓
CSS Parser 生成 CSSOM
      ↓
V8 执行 JavaScript
      ↓
Blink 计算样式、布局和绘制指令
      ↓
Raster 把绘制指令转成像素或纹理
      ↓
GPU Process 参与图层合成和提交
      ↓
用户看到页面
      ↓
用户点击按钮
      ↓
事件经过捕获、目标和冒泡
      ↓
JavaScript 回调进入 Call Stack
      ↓
DOM/CSSOM 或应用状态变化
      ↓
Event Loop 安排微任务、下一帧和渲染
      ↓
页面更新
```

### 浏览器整体结构图

```text
浏览器
├── 用户界面
│   ├── 地址栏
│   ├── 标签页
│   ├── 前进后退
│   └── 权限、下载和浏览器菜单
├── Browser Process
│   ├── 窗口与标签页管理
│   ├── 导航与历史
│   ├── 权限和进程协调
│   └── 浏览器级别状态
├── Network Service / Network Process
│   ├── DNS
│   ├── TCP / QUIC
│   ├── TLS
│   ├── HTTP
│   ├── Connection Pool
│   └── HTTP Cache
├── Renderer Process
│   ├── HTML Parser
│   ├── DOM
│   ├── CSS Parser
│   ├── CSSOM
│   ├── Blink
│   ├── V8
│   ├── Web APIs
│   ├── Event Loop
│   └── Rendering Pipeline
│       ├── Style Calculation
│       ├── Layout
│       ├── Paint
│       ├── Layer
│       ├── Raster
│       └── Composite
├── GPU Process
│   ├── 图层和纹理
│   ├── 图形命令
│   └── GPU 资源
├── Storage
│   ├── Cookie
│   ├── Local Storage
│   ├── Session Storage
│   ├── IndexedDB
│   ├── HTTP Cache
│   └── Cache Storage
└── Security
    ├── Same-Origin Policy
    ├── CORS
    ├── CSP
    ├── Sandbox
    ├── Site Isolation
    └── Cookie 安全属性
```

### 容易混淆的概念

#### DOM 和 BOM

```text
DOM：页面文档模型，关注页面节点和内容
BOM：浏览器对象模型，关注窗口、地址、历史、屏幕和环境
```

#### Blink 和 V8

```text
Blink：理解 HTML/CSS/DOM，负责渲染和 Web 平台协调
V8：理解 JavaScript，负责解析、执行、优化和垃圾回收
```

#### Reflow、Repaint 和 Composite

```text
Reflow/Layout：几何位置和尺寸发生变化
Repaint/Paint：外观需要重新绘制
Composite：已有图层重新组合
```

#### Process 和 Thread

```text
Process：更强的资源和安全隔离
Thread：同一进程内执行不同工作，共享进程资源
```

#### Cookie、Session、Token

```text
Cookie：浏览器保存和自动携带数据的机制
Session：服务端保存会话状态
Token：客户端携带的认证凭证
```

### 开发者应该掌握到什么程度

#### 小白可以先掌握

- 浏览器会请求资源、解析 HTML/CSS、执行 JS、绘制页面。
- DOM 是页面结构，BOM 是浏览器环境。
- `fetch` 是浏览器发网络请求的一种 API。
- `Promise` 微任务通常早于 `setTimeout` 宏任务。
- `display: none` 不参与布局。
- CORS 是浏览器的跨域读取限制。
- `DOMContentLoaded` 和 `load` 的区别。
- 用 Network、Console、Elements 排查基础问题。

#### 学完编程语言后回来理解

- Call Stack、Heap 和垃圾回收。
- Event Loop、Task、Microtask。
- DOM、CSSOM 和 Render Tree。
- Layout、Paint 和 Composite。
- Cookie、Session、Token 和浏览器存储。
- TCP、TLS、HTTP/2、HTTP/3。
- 同源策略、CORS、CSP、XSS、CSRF。

#### 有项目经验后深入

- Chromium 多进程和站点隔离。
- 预加载扫描器和关键渲染路径。
- HTTP 缓存和 Service Worker 缓存的一致性。
- 长任务、强制同步布局和帧预算。
- 图层提升、Raster、GPU 合成。
- BFCache 和页面生命周期。
- 用 Performance、Memory 和 Lighthouse 定位真实瓶颈。

## 结语

浏览器知识的价值，不是让我们记住更多内部名词，而是让我们在遇到问题时有一张可靠的地图：

```text
页面打不开
    -> 看 URL、DNS、连接、TLS 和 HTTP

接口在浏览器中失败
    -> 看 Origin、CORS、预检、Cookie 和凭证

页面显示不对
    -> 看 DOM、CSSOM、计算样式和布局

页面卡顿
    -> 看主线程、长任务、Layout、Paint、Raster 和 Composite

刷新后状态消失
    -> 看 Cookie、Storage、Service Worker 和 BFCache

点击没有反应
    -> 看事件传播、默认行为、调用栈和 JavaScript 异常
```

真正成熟的前端开发，不只是“把页面写出来”，还包括理解页面如何被浏览器加载、解释、执行、绘制和保护。框架会变化，构建工具会变化，但浏览器这套底层模型会长期影响我们写出的每一行前端代码。
