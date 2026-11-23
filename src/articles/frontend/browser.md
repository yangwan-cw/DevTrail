---
title: 前端-浏览器知识
icon: browser
---

<script setup>
import BrowserMarketShare from '../../.vuepress/components/BrowserMarketShare.vue'
</script>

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

这篇文章不需要一次读完，也不需要一次掌握所有内容。它按照学习阶段分为三个层次，可以根据自己的基础选择阅读，之后再带着问题回来查阅。

小白可读
主要介绍浏览器是什么、输入 URL 后发生了什么，以及 HTML、CSS、JavaScript 和 DOM 各自承担什么角色。即使编程基础不强，也可以先读，重点理解浏览器在做什么，为后续学习前端建立整体认识。

具备编程基础后阅读
主要介绍 Event Loop、缓存、CORS、渲染流水线和页面生命周期。适合已经能编写页面，但对页面运行机制仍有疑惑的开发者。建议先掌握至少一门编程语言，并理解变量、函数、调用栈和异步等基础概念。

进阶理解
主要介绍 Chromium 多进程架构、Blink / V8、光栅化（Raster）、合成（Composite）和往返缓存（BFCache）。建议在具备编程与计算机网络基础后深入阅读。初学时知道它们解决什么问题即可，实际遇到性能、安全或兼容性问题时，再回到对应章节进一步研究。

---


## 浏览器历史
1990 年：第一个浏览器诞生
Tim Berners-Lee 在 CERN 开发了第一个浏览器 WorldWideWeb，它同时具备网页编辑功能。当时，他还实现了 Web 的几项基础技术：HTML、HTTP 和 URL。
可以把这些技术理解为：

| 技术 | 作用 |
|---|---|
| URI / URL | 标识资源；URL 进一步提供定位、访问资源的信息 |
| HTML | 描述网页内容与结构 |
| HTTP | 定义客户端和服务器之间的请求与响应规则 |

1990 年代中后期：第一次浏览器大战
微软的 Internet Explorer 与网景的 Netscape Navigator 展开竞争。微软借助 Windows 的分发优势扩大用户规模，IE 逐渐占据主导地位，网景则失去了领先位置。
这一阶段，浏览器之间的竞争也带来了兼容性问题：同一个页面，在不同浏览器中可能呈现不同的效果。

1993 年：Mosaic 推动 Web 普及
NCSA 团队发布 Mosaic 浏览器。它提供了更容易使用的图形界面，推动图文网页走向大众，让浏览 Web 不再只是少数技术人员的活动。

1998—2003 年：Mozilla 与 WebKit 的发展
1998 年，网景开放浏览器套件源代码，Mozilla 项目由此诞生。2003 年，Mozilla 基金会成立，继续推动包括 Gecko 在内的开源浏览器技术发展。Mozilla
同年，苹果发布 Safari。其渲染技术基于开源项目 KHTML，并经过苹果的改进，形成了 WebKit 技术路线。

2008 年：Chrome 发布
Google 发布 Chrome。早期 Chrome 使用 WebKit 处理页面渲染，V8 执行 JavaScript，将性能作为重要的设计目标。

2013 年：Blink 出现
Chromium 项目从 WebKit 分支发展出 Blink，继续演进自己的渲染引擎。因此，学习 Chrome 时，要区分早期的 WebKit + V8 与后来的 Blink + V8。

## 万维网与互联网
理解浏览器的发展，还需要分清两个经常被混用的概念：互联网与万维网。
**互联网（Internet）**是连接大量计算机和网络的基础设施，负责让不同设备能够交换数据。
**万维网（World Wide Web，简称 Web）**是建立在互联网之上的信息与应用系统。我们通过地址访问资源，通过超链接连接页面，并使用浏览器查看和操作这些内容。

| 概念 | 主要解决的问题 | 示例 |
|---|---|---|
| 互联网 | 设备之间如何通信 | 数据传输、网络连接 |
| 万维网 | 如何发布、访问和连接网页资源 | 网站、在线文档、Web 应用 |
| 浏览器 | 用户如何访问和使用 Web | 查看网页、运行网页脚本、操作 Web 应用 |



## 流行的浏览器

<BrowserMarketShare />

Chrome 主要占有浏览器大部分市场的份额，Chrome 也确实好用，我在使用浏览器更换挺多比如Edge，Firefox等。最终还是回到Chrome的怀抱。

## 浏览器是什么

### 浏览器的本质

> 浏览器是一种运行在操作系统上的应用程序。主要为用户解决使用Web获取信息的问题，用户可以在浏览器上输入地址得到一定的信息。

站在浏览器程序的角度上，浏览器输入地址之后，浏览器会吧把远程服务器提供的资源，按照 Web 标准解释成可以显示、可以交互的页面。
从结果看，浏览器主要分为四个角色，如下：

<div align="center">
    <img src="https://dev-trail-1321525377.cos.ap-guangzhou.myqcloud.com/%E6%B5%8F%E8%A7%88%E5%99%A8%E7%9A%84%E5%9B%9B%E5%A4%A7%E8%A7%92%E8%89%B2.png">
    <p>浏览器模块</p>
</div>
所以，可以先用一个实用的公式理解浏览器： 浏览器 = 网络客户端 + 渲染引擎 + JavaScript 运行环境 + UI 容器,不过，这个公式不是浏览器源码中的严格模块划分，而是一种帮助我们建立全局认识的模型。有这样的概念就行

### 为什么浏览器不只是“打开网页的软件”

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

### 浏览器和普通 HTTP 客户端有什么区别

普通 HTTP 客户端，例如 `curl`、Postman 或后端服务中的 HTTP Client，核心任务是：构造请求 -> 发送请求 -> 接收响应 -> 返回文本或二进制数据。

浏览器除了上方之外，还要继续完成：

```mermaid
flowchart TD
    A["接收响应"] --> B["解析 HTML"]
    B --> C["建立 DOM"]
    B --> D["加载并解析 CSS"]
    D --> E["建立 CSSOM"]
    B --> F["加载并执行 JavaScript"]

    C --> G["计算样式与布局"]
    E --> G
    G --> H["绘制与合成"]
    H --> I["呈现页面"]
    I --> J["处理用户交互"]

    F --> K["修改 DOM 或样式"]
    J --> K
    K --> G

    S["同源策略、安全策略与权限检查"]
    S -.-> A
    S -.-> D
    S -.-> F
    S -.-> J
```
所以浏览器需要做更多事情，如操作系统，计算机图形学，编程语言，安全等等。更加的复杂


### 浏览器和桌面客户端有什么区别

桌面客户端通常直接调用操作系统 API，使用自己的窗口、控件和数据访问逻辑。浏览器则提供了一个统一运行平台：
1. 同一份 HTML/CSS/JavaScript
2. 可以在 Windows、macOS、Linux、Android、iOS 上运行
3. 由不同平台的浏览器负责适配窗口、输入设备和图形系统

这也是 Web 的重要价值：开发者不用为每一个操作系统重新编写整个界面，只需要遵守浏览器理解的 Web 标准。

但这种便利也带来约束。网页不能随意读取本地文件、访问任意设备、调用任意系统接口，必须通过浏览器提供的安全 API，并经过权限控制。

> **开发关联**：`fetch`、`document.querySelector`、`localStorage` 和 `addEventListener` 都不是 JavaScript 语言本身，而是浏览器提供给 JavaScript 的宿主能力。

---



## 浏览器内核与整体架构

### 浏览器内核是什么

“浏览器内核”不是一个严格的单一术语。开发者通常用它指浏览器中负责理解和呈现 Web 内容的核心部分，包括：

- HTML 解析
- CSS 解析
- DOM / CSSOM
- 样式计算
- 布局
- 绘制
- JavaScript 与页面环境的连接
- 网络处理

现代浏览器已经是多个进程、多个服务和多个库协作的系统，因此“内核”更像一个方便沟通的概念。

### Blink、WebKit、Gecko 的关系
Blink、WebKit 和 Gecko 是三条主要的浏览器引擎技术路线。其中，WebKit 起源于 KHTML；2013 年，Chromium 项目从 WebKit 分支发展出 Blink，此后两者独立演进。Gecko 则是 Mozilla 开发的浏览器引擎，主要用于 Firefox。 Blink 和 WebKit 有历史关系，但现在是独立演进的两个项目。Gecko 则是 Firefox 的主要渲染引擎路线。


| 引擎 | 历史关系 | 当前使用它的主要桌面浏览器 |
|---|---|---|
| WebKit | 起源于 KHTML | Safari |
| Blink | 从 WebKit 分支发展而来 | Chrome、Edge、Opera、Brave、Vivaldi |
| Gecko | Mozilla 开发的另一条技术路线 | Firefox |

以上对应桌面端；同一浏览器的移动端版本可能使用不同引擎。


### Blink 和 V8 的职责区别
在 Chromium 中，Blink 负责网页结构、样式与渲染等能力，V8 负责执行 JavaScript。两者分工不同，通过绑定层协作。

| 组件 | 它是什么 | 主要负责 |
|---|---|---|
| Blink | Chromium 的渲染引擎 | HTML、CSS、DOM、样式计算、布局，以及绘制等 Web 平台能力 |
| V8 | JavaScript 引擎 | 解析、编译和执行 JavaScript，管理 JavaScript 堆与垃圾回收 |

例如，下面这段代码修改页面中的文字：
```JavaScript
const element = document.querySelector("#app");
element.textContent = "你好，浏览器";
```
执行时，V8 处理 JavaScript 代码；访问 document、调用 querySelector() 和修改 textContent 时，通过绑定层调用 Blink 提供的 DOM 能力。DOM 更新后，浏览器根据变化决定需要进行哪些样式、布局或绘制工作。


### 浏览器内核的区别
不同的浏览器内核可能有不同的解析和渲染规则。 同样的代码在不同浏览器中可能显示效果不同。 浏览器适配是为了确保网页在多个浏览器中显示一致的效果。 现有工具可以帮助我们进行浏览器适配

### Chrome 的多进程架构

打开 Chrome 后，操作系统里通常会出现多个 Chrome 进程。这是因为 Chrome 把浏览器界面、网页内容、网络通信和图形处理等工作分开执行。
这样做主要是为了隔离故障和限制权限：某个网页出现问题时，可以降低它影响整个浏览器的可能性；处理网页内容的进程也不需要拥有任意访问本地文件等权限。代价是增加内存开销和进程间通信成本

理解这套架构，可以先看几个主要角色：

| 角色 | 主要职责 | 可以怎样理解 |
|---|---|---|
| **Browser Process：浏览器进程** | 管理浏览器界面、导航，以及其他进程 | 管理整个浏览器 |
| **Renderer Process：渲染进程** | 处理网页内容，运行 Blink 和 V8 | 让具体网页运行起来 |
| **Network Service：网络服务** | 处理网络请求、连接等工作 | 获取网页需要的资源 |
| **GPU Process：GPU 进程** | 承接图形相关工作，与图形系统协作 | 参与把画面呈现到屏幕上 |
| **Utility Processes：工具进程** | 承载需要隔离的辅助服务 | 把部分工作放到独立环境中 |


Chromium 将浏览器界面、网页处理、网络通信和图形显示等工作分配给不同进程，通过进程间通信协作完成网页加载与交互。

#### 浏览器进程

浏览器进程负责管理窗口、标签页、地址栏等界面，并组织网页导航、协调其他进程。

例如，在地址栏输入网址后，浏览器进程负责组织这次导航，网页内容则交给相应的渲染进程处理。浏览器进程与渲染进程通过 Mojo 等进程间通信机制交换信息。

#### 渲染进程

渲染进程负责处理网页内容，其中：

- **Blink**：处理 HTML、CSS、DOM、样式计算和布局等工作。
- **V8**：执行 JavaScript。
- **主线程、合成线程等**：分担页面处理与呈现工作。

因此，页面渲染并不是由一个线程从头到尾独立完成的。

**渲染进程不等于标签页。** 一个页面中的跨站 iframe 可能使用另一个渲染进程；在某些情况下，不同标签页也可能共享渲染进程。

#### 网络服务

网络服务负责 HTTP、连接、套接字等底层网络能力。网页获取资源时，渲染进程通过受控接口使用网络服务。

需要区分两个概念：

- **Network Service**：负责网络通信的功能模块。
- **进程**：承载该模块的运行环境。

网络服务可以运行在专用的工具进程中，也可以根据平台和配置运行在浏览器进程内部，因此不能将它理解为始终独立存在的“网络进程”。

#### GPU 进程

GPU 进程参与图形处理、显示合成及内容提交显示。

渲染进程生成页面的绘制与合成相关信息，GPU 进程中的图形处理和显示合成组件进一步参与组合与显示。

GPU 进程不负责解析 HTML，也不承担全部渲染工作。页面呈现需要渲染进程、GPU 进程和操作系统图形系统共同协作。

#### 工具进程

工具进程（Utility Process）用于承载辅助服务，将部分工作隔离到独立进程中。

网络服务就是可能运行在工具进程中的服务之一。因此，“网络服务”和“工具进程”描述的是不同层次：前者是功能模块，后者是进程类型，两者可以重叠。

#### 打开网页时如何协作

以打开 DevTrail 为例：

1. **浏览器进程**接收地址栏操作，组织页面导航。
2. **网络服务**获取 HTML 及其他网络资源。
3. **渲染进程**解析页面、执行脚本，计算样式和布局，生成绘制信息。
4. **渲染进程与 GPU 进程**协作完成画面的合成与显示。
5. 用户点击、输入或滚动时，相关进程继续交换消息并更新页面。

这是一条帮助理解的概念主线。实际运行中，资源加载、脚本执行和页面渲染会交错进行，并非严格按顺序逐步完成。

#### 参考资料

- **Chromium：Multi-process Architecture**：多进程设计、进程通信、沙箱与渲染进程分配。
- **Chromium：Network Service README**：网络服务的职责及运行位置。
- **Chrome Developers：RenderingNG architecture**：渲染线程、进程与显示合成的分工。
- **Chrome Developers：Inside look at modern web browser，Part 1**：多进程架构入门介绍，发布较早，阅读时需要结合后续架构演进。

### 为什么采用多进程架构

- 稳定性：一个页面崩溃，不应该让整个浏览器一起退出
- 安全性：网页运行在沙箱和站点隔离边界内
- 响应性：网络、渲染、GPU 和浏览器 UI 可以相互隔离
- 可维护性：高风险或复杂能力可以拆成独立服务

### Process 和 Thread 的区别

| 对比 | Process 进程 | Thread 线程 |
| --- | --- | --- |
| 资源 | 通常拥有独立地址空间 | 共享所属进程的地址空间 |
| 隔离 | 更强 | 更弱 |
| 通信 | 需要进程间通信 | 可直接访问共享内存 |
| 浏览器作用 | 隔离页面和高风险模块 | 在一个进程中处理不同工作 |

“JavaScript 单线程”说的是一个页面主线程上的 JS 执行模型，并不等于整个 Chrome 只有一个线程。Chrome 内部有很多线程，页面也可以使用 Web Worker。

---

## 输入 URL 后发生了什么

下面从用户输入：

`https://example.com`

开始，把一次页面导航拆开。

### 全流程总览

1. 用户输入 URL
2. URL 解析、规范化、判断是搜索词还是地址
3. 检查 HSTS、Service Worker、浏览器缓存和已有连接
4. DNS 查询：example.com -&gt; IP 地址
5. 建立连接
   - HTTP/1.1、HTTP/2: TCP
   - HTTP/3: QUIC over UDP
6. TLS 握手（HTTPS）
7. 发送 HTTP 请求
8. 服务器返回状态码、响应头和响应体
9. HTML 下载，预加载扫描器发现子资源
10. HTML Parser 生成 DOM
    - CSS Parser 生成 CSSOM
    - JavaScript 在合适的时机执行
11. DOM + CSSOM
12. Style Calculation
13. Layout
14. Paint
15. Raster
16. Composite
17. 页面展示

图：输入 URL 后的网络链路

![输入 URL 后的网络链路](/images/frontend/browser/url-network-flow.png)

这条链路不是严格的“一次只做完一步再做下一步”。现代浏览器会并行下载资源、复用连接、增量解析和分阶段绘制，所以真实过程通常是交错进行的。

### URL 解析

浏览器首先判断输入内容是什么：完整 URL、缺少协议的域名、搜索关键词，或者带有路径、查询参数和锚点的地址。

示例地址：`https://example.com:443/docs/index.html?lang=zh#browser`

| 组成部分 | 示例值 |
| --- | --- |
| 协议 | `https` |
| 主机 | `example.com` |
| 端口 | `443` |
| 路径和查询参数 | `/docs/index.html?lang=zh` |
| Fragment | `#browser` |

浏览器通常会对 URL 做规范化，例如处理默认端口、百分号编码、路径中的 `.` 和 `..` 等。

`#browser` 这样的 Fragment 通常不会发送给服务器，它主要用于客户端定位页面中的锚点或由 JavaScript 读取。

### DNS 查询

域名是给人看的，网络连接需要 IP 地址。DNS 查询可能经过多层缓存：

1. 浏览器 DNS 缓存
2. 未命中 → 操作系统 DNS 缓存
3. 未命中 → 本地网络、路由器或企业 DNS
4. 未命中 → 递归 DNS 服务器
5. 根域名服务器、顶级域服务器、权威 DNS 服务器

真实实现可能使用 DoH、DoT、操作系统解析器或浏览器自己的网络服务。前端开发者需要知道：

- DNS 解析也会消耗时间。
- DNS 记录可能返回多个地址。
- CDN 会根据网络位置返回更合适的节点。
- DNS 缓存过期后，访问延迟可能再次出现。

### TCP、QUIC 和连接建立与断开

HTTP/1.1 和 HTTP/2 通常建立在 TCP 之上。TCP 通过三次握手建立可靠连接：

```mermaid
sequenceDiagram
    participant C as 客户端
    participant S as 服务端

    Note over C,S: TCP 三次握手：建立连接

    C->>S: ① SYN，seq=x
    S->>C: ② SYN + ACK，seq=y，ack=x+1
    C->>S: ③ ACK，ack=y+1

    Note over C,S: TCP 连接建立，开始传输数据

    C->>S: 应用数据
    S->>C: ACK
    S->>C: 应用数据
    C->>S: ACK

    Note over C,S: TCP 四次挥手：断开连接

    C->>S: ① FIN，seq=u
    S->>C: ② ACK，ack=u+1
    Note right of S: 服务端处理剩余数据
    S->>C: ③ FIN，seq=v
    C->>S: ④ ACK，ack=v+1

    Note left of C: 进入 TIME_WAIT
    Note over C,S: TCP 连接关闭


```
三次握手分别表示：
1. 客户端 → 服务端：SYN
   客户端请求建立连接，并发送自己的初始序列号 seq=x。
2. 服务端 → 客户端：SYN + ACK
   服务端确认收到客户端请求：
   ack = x + 1

   同时发送自己的初始序列号 seq=y。
3. 客户端 → 服务端：ACK
   客户端确认收到服务端响应：
   ack = y + 1
   完成后，双方都确认了两件事：
- 自己可以发送数据；
- 对方可以接收数据。
为什么需要三次？如果只有两次，服务端无法确认客户端是否收到了自己的响应。第三次 ACK 让服务端知道双向通信正常。
常见状态变化：
  客户端：CLOSED → SYN_SENT → ESTABLISHED
  服务端：LISTEN → SYN_RECEIVED → ESTABLISHED

可以使用下面的命令观察 TCP 握手：
sudo tcpdump -i any -nn 'tcp port 8080'

你会看到类似：
客户端 > 服务端 [S]
服务端 > 客户端 [S.]
客户端 > 服务端 [.]

常常在面试中有看到四次挥手的概念，四次挥手指的是： 断开链接的操作。之所以有四次是因为 TCP 是全双工。两个方向都需要关闭
```mermaid
sequenceDiagram
    participant A as 主动关闭方
    participant B as 被动关闭方

    A->>B: FIN：我没有数据要发了
    B->>A: ACK：知道了
    B->>A: FIN：我的数据也处理完了
    A->>B: ACK：知道了
    Note over A,B: TCP 连接关闭
```
其中第三步，是服务端在处理还没有传递的数据。

HTTP/3 建立在 QUIC 之上，QUIC 使用 UDP 作为底层传输，并在协议内部实现可靠传输、TLS 和多路复用：

- **HTTP/1.1、HTTP/2**：HTTP -&gt; TLS -&gt; TCP -&gt; IP
- **HTTP/3**：HTTP/3 -&gt; QUIC + TLS -&gt; UDP -&gt; IP

QUIC 的重要特点是减少连接建立等待、支持连接迁移，以及让多个请求流之间相对独立。

### TLS 握手

HTTPS = HTTP over TLS。TLS 主要解决的主要三件事：

1. 机密性：传输内容被加密。
2. 完整性：内容在传输中不能被悄悄修改。
3. 身份认证：浏览器校验服务器证书和域名。

```mermaid
sequenceDiagram
    participant C as 客户端
    participant S as 服务端

    Note over C,S: TCP 三次握手完成

    C->>S: ClientHello：支持的 TLS 版本、密码套件、随机数
    S->>C: ServerHello：选定 TLS 参数并发送证书
    Note left of C: 验证证书颁发机构、有效期和域名
    C->>S: 发送密钥协商参数
    Note over C,S: 双方计算出相同的会话密钥
    C->>S: Finished：握手验证信息
    S->>C: Finished：握手验证信息

    Note over C,S: TLS 安全通道建立

    C->>S: 加密的 HTTP 请求
    S->>C: 加密的 HTTP 响应
```

HTTPS 不能修复服务器自身的业务漏洞，也不能防止所有 XSS 或 CSRF。它主要保护浏览器到 TLS 终点之间的数据传输。

### 发送 HTTP 请求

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
### 服务端响应

```http
HTTP/2 200
Content-Type: text/html; charset=utf-8
Content-Encoding: br
Cache-Control: max-age=60
Set-Cookie: session_id=abc; Secure; HttpOnly; SameSite=Lax
```

浏览器会根据响应头决定是否使用缓存、保存 Cookie、解压响应体、允许跨域脚本读取结果，以及把响应交给哪一种资源解析器。

请求头以及响应题其他参数：https://www.iana.org/assignments/http-fields?utm_source=chatgpt.com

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

### HTML 下载和子资源发现

HTML 通常是边下载边解析，而不是必须完整下载之后才开始处理。

```html
<link rel="stylesheet" href="/app.css">
<script src="/app.js"></script>
<img src="/logo.png" alt="logo">
```

浏览器发现新的资源请求后，会形成一个请求树：

`document.html`

- `app.css`
- `app.js`
- `logo.png`
- `font.woff2`
- `/api/user`

浏览器通常还有一个预加载扫描器，在 HTML 解析器之外快速扫描即将到来的标签，提前发现 CSS、JavaScript、图片、字体等资源。

### 浏览器缓存

典型判断过程：

1. **是否有可用的强缓存？**
   - 有：直接使用本地响应。
   - 没有：继续检查协商缓存信息。
2. **是否有协商缓存信息？**
   - 有：发送 `If-None-Match` / `If-Modified-Since`。
     - `304`：继续使用本地内容。
     - `200`：下载新内容。
   - 没有：发送完整请求。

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

- **内存缓存**：速度快，生命周期短，适合当前页面或近期使用的资源
- **磁盘缓存**：速度相对慢，容量更大，浏览器重启后可能仍然存在

具体命中哪一级由浏览器、资源类型、大小、当前页面状态和缓存策略共同决定。

### Connection Keep-Alive、HTTP/2 和 HTTP/3

HTTP/1.1 默认倾向于复用 TCP 连接，后续资源可以继续使用已有连接，减少重复握手成本。

HTTP/2 增加二进制帧、多路复用和头部压缩，多个资源可以在一个连接中并行传输。HTTP/3 使用 QUIC，进一步减少连接建立等待，并改善移动网络和丢包场景。

> **开发关联**：HTTP/2 和 HTTP/3 不代表资源越多越好。构建拆分仍然要结合缓存、代码执行、关键资源优先级和服务器配置，不能机械地“所有文件合并”或“所有文件拆开”。

---

## 浏览器网络模型

### 浏览器中的请求如何发出去

1. 页面 JavaScript / HTML 元素
2. Blink 提供的 Fetch / Loader / Resource API
3. 浏览器网络层
4. DNS、连接池、TLS、HTTP、缓存、代理
5. 服务器

`fetch`、`XMLHttpRequest`、`img`、`script` 和 `link` 的差异主要在于谁发起请求、响应是否交给 JavaScript、资源如何解析，以及是否受 CORS 读取限制。

| API/元素 | 主要用途 | JavaScript 能否读取响应 | 常见特点 |
| --- | --- | --- | --- |
| `fetch` | 现代异步数据请求 | 可以，但跨域受 CORS 约束 | Promise 风格 |
| `XMLHttpRequest` | 传统异步请求 | 可以，但跨域受 CORS 约束 | 支持进度和事件模型 |
| `img` | 图片 | 通常不能直接读取跨域响应内容 | 浏览器会加载并解码图片 |
| `script` | JavaScript 资源 | 会执行脚本 | 资源加载和执行有特殊规则 |
| `link` | CSS、预加载、图标等 | 取决于资源类型 | 常用于样式和资源提示 |

### 请求头、Cookie 和 Token 什么时候加入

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

### Same-Origin Policy

一个源通常由协议、主机和端口组成：

`https://app.example.com:443`

| 地址 | 与 `https://app.example.com` 是否同源 |
| --- | --- |
| `https://app.example.com/user` | 同源 |
| `http://app.example.com/user` | 不同源，协议不同 |
| `https://api.example.com/user` | 不同源，主机不同 |
| `https://app.example.com:8443` | 不同源，端口不同 |

同源策略主要保护“一个源的页面数据不被另一个源随意读取”。它不是“浏览器不能发跨域请求”，而是限制跨源资源的读取和交互方式。

### CORS 和 Preflight OPTIONS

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

1. 页面发起跨源 PUT + Authorization
2. 浏览器发送 OPTIONS 预检
3. 服务器返回允许的源、方法和请求头
4. 浏览器通过检查
5. 浏览器发送真正的 PUT

Postman 能请求成功，不代表浏览器一定能让页面读取响应，因为 Postman 通常不执行浏览器同源策略。

### Cookie、Session 和 Token

- Cookie：浏览器保存和自动携带数据的机制
- Session：服务端保存会话状态的方式
- Token：客户端向服务端证明身份的一种凭证

典型 Session 模式：

- `浏览器 Cookie: session_id=abc123`
- `服务器 Session: abc123 -> user_id=42`

### 浏览器存储

| 存储 | 生命周期和特点 | 适合场景 |
| --- | --- | --- |
| `localStorage` | 按源保存，浏览器关闭后通常仍在 | 小量偏好设置、非敏感缓存 |
| `sessionStorage` | 按源和标签页会话保存 | 当前标签页的临时状态 |
| IndexedDB | 异步、结构化、容量较大 | 离线数据、复杂本地数据 |
| Cache Storage | 保存 Request/Response 对象 | Service Worker 离线缓存 |
| Cookie | 请求时可自动携带，有大小限制 | 会话标识、服务端状态 |

不要把 `localStorage` 当成安全存储。页面中的 XSS 一旦能够执行 JavaScript，通常也可能读取它。

### Service Worker

Service Worker 可以拦截和处理符合作用域的网络请求：

<figure class="devtrail-structure-diagram" aria-label="结构示意"><pre v-pre>页面请求 /app.js&#10;      ↓&#10;Service Worker fetch 事件&#10;      ├── 返回 Cache Storage 中的旧资源&#10;      ├── 发请求到网络并缓存新资源&#10;      └── 返回自定义响应</pre></figure>

它常用于离线应用、缓存策略、后台同步和 Web Push。Service Worker 有自己的生命周期和作用域，并不是“页面里的另一个脚本”，通常还要求 HTTPS，开发环境的 `localhost` 是常见例外。

图：子资源加载与缓存判断

![子资源加载与缓存判断](/images/frontend/browser/resource-loading-cache.png)

### 各种缓存不要混为一谈

- **DNS 缓存**：保存域名到 IP 的解析结果
- **HTTP 缓存**：保存 HTTP 响应以及 Cache-Control、ETag 等元数据
- **内存缓存**：浏览器进程内的快速资源缓存
- **磁盘缓存**：持久化到本地磁盘的资源缓存
- **Cache Storage**：由 Service Worker 和应用代码管理的 Request/Response 缓存

这些缓存解决的问题不同，不能互相替代。

---

## HTML 解析与 DOM

### HTML 解析对象成DOM 源码
- 入门： https://browser.engineering/html.html?utm_source=chatgpt.com
- 借鉴解析器设计：parse5： https://github.com/inikulin/parse5?utm_source=chatgpt.com
- 真正的DOM API： https://github.com/jsdom/jsdom?utm_source=chatgpt.com
- 官方： https://chromium.googlesource.com/chromium/src/+/main/third_party/blink/renderer/core/html/parser/

如果有实力可以研究一下 HTML 是如何转成 DOM。



### HTML Parser 是什么

HTML Parser 是浏览器把 HTML 字节流转换成 DOM 结构的解析器。

1. HTML 字节
2. 字符解码 → 字符流
3. Tokenization → 标签、属性、文本等 Token
4. Tree Construction → DOM Tree

HTML 解析不是简单的正则表达式匹配。HTML 标准定义了复杂的解析规则，包括错误恢复、未闭合标签处理、表格结构修复和脚本执行时机。

### Tokenization

```html
<p class="intro">Hello</p>
```

会被识别为近似这样的 Token：

<pre class="devtrail-example-output" v-pre><samp>StartTag: p
Attribute: class = "intro"
Character: Hello
EndTag: p</samp></pre>

Tokenization 阶段负责识别文本、开始标签、结束标签、注释、DOCTYPE 和属性。

### DOM Tree 如何生成

`Document`

- `html`
  - `head`
  - `body`
    - `p.intro`
      - `"Hello"`

浏览器还会为省略的 `html`、`head`、`body` 等结构补齐节点。因此在源代码中没有写出的节点，DOM 中也可能存在。

### DOM、Node、Element、Document

DOM 是浏览器为文档建立的对象模型，把 HTML 表示成由节点组成的树，让 JavaScript 可以读取和修改页面。

`Node`

- `Document`
- `Element`
  - `HTMLElement`
  - `HTMLDivElement`
  - `HTMLButtonElement`
- `Text`
- `Comment`
- `DocumentFragment`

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

### DOM 操作为什么可能影响性能

DOM 操作本身不一定慢，问题通常在于它可能触发后续的**样式计算、布局、绘制和合成**。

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

1. 读取布局信息
2. 计算结果
3. 一次性修改样式
4. 下一帧再读取新的布局

---

## CSS 与 CSSOM

### CSS 如何加载和解析

浏览器发现：

```html
<link rel="stylesheet" href="/app.css">
```

会请求 CSS 文件，然后经过：

1. CSS 字节
2. 字符解码 → CSS Token
3. CSS Rule
4. CSSOM

CSSOM 是 CSS Object Model，表示浏览器解析后的样式规则结构。

### CSSOM 与 Computed Style

浏览器需要把 CSS 规则与 DOM 中的元素匹配，最终得到每个元素的计算样式：

<figure class="devtrail-structure-diagram" aria-label="结构示意"><pre v-pre>DOM 元素 &lt;div class="card"&gt;&#10;      +&#10;CSSOM 规则 .card&#10;      ↓&#10;Computed Style&#10;color: rgb(51, 51, 51)&#10;padding-top: 16px&#10;...</pre></figure>

CSSOM 不是简单保存原始 CSS 文本，而是包含选择器、属性、值以及继承关系等信息，供浏览器进行样式匹配和计算。

### CSS 为什么可能阻塞渲染：用三个例子拆开看

先把两个动作分开：**解析 HTML，是把页面结构记录下来；渲染，是把内容按样式和位置画到屏幕上。结构已经记录下来，不等于用户已经看见了。**

这里讨论最常见的情况：HTML 的 `head` 中有一个普通、启用且匹配当前屏幕环境的外部样式表。不要把结论扩大成“所有 CSS 在任何时刻都会阻止整页显示”。

#### 例子一：文字已经读到了，为什么还不显示

同一个目录准备两个文件，通过 HTTP 开发服务器访问 `index.html`：

```html
<!-- index.html -->
<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8">
    <title>等待样式的页面</title>
    <link rel="stylesheet" href="./slow.css">
  </head>
  <body>
    <div id="box">订单已提交</div>
    <p id="tail">这是后面的说明文字。</p>
  </body>
</html>
```

```css
/* slow.css */
#box {
  width: 280px;
  padding: 16px;
  font-size: 32px;
  color: white;
  background: seagreen;
}
```

假设 HTML 很快到达，而 `slow.css` 要等 3 秒才能下载完成。这个时间只是为了方便理解，不是浏览器的固定等待时长。

浏览器看到 `div`，已经知道有一段“订单已提交”。**但 CSS 还没回来，它不知道这段内容应该有多宽、字体多大、是否隐藏，以及会不会影响后面文字的位置。**

如果立即使用默认样式显示，再在 CSS 回来后改成绿色大字块，用户可能先看到一版没有样式的内容，随后看到它变大、变色、换行，下面的文字也跟着移动。

浏览器并不是“没有 CSS 就不会画字”。它有默认样式；等待的目的，是在这类首次渲染场景下，尽量避免把尚未应用必要样式的版本先展示给用户。

<figure class="devtrail-structure-diagram" aria-label="结构示意"><pre v-pre>HTML 到达&#10;   ├─ 发现 slow.css → 发起下载 ─────────→ 下载并处理完成&#10;   │                                          │&#10;   └─ 继续解析 div、p → DOM 可以先建立          │&#10;                                              ↓&#10;                                 使用样式计算布局并绘制内容</pre></figure>

**这里等待的是“把页面画出来”，不是“把后面的 HTML 读下来”。** CSS 的颜色、尺寸等规则可影响整个文档，浏览器不能因为先看到了某一段文字，就假定尚未到达的样式与它无关。

另外，CSS 末尾还可能有覆盖前面规则的声明。收到 CSS 文件的一部分，也不等于已经拿到了足够稳定的样式结果。

#### 例子二：加入同步脚本，为什么后面的HTML也停了

继续使用同一个 `slow.css`，把 HTML 改成下面这样。注意脚本没有 `async`、`defer`，是 HTML 解析过程中遇到的普通同步脚本：

```html
<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8">
    <title>脚本为什么也要等样式</title>
    <link rel="stylesheet" href="./slow.css">
  </head>
  <body>
    <div id="box">订单已提交</div>

    <script>
      const box = document.querySelector('#box');
      console.log('盒子的宽度：', getComputedStyle(box).width);
      console.log('后面的段落：', document.querySelector('#tail'));
    </script>

    <p id="tail">这是后面的说明文字。</p>
  </body>
</html>
```

先看脚本想做什么：它要读取 `#box` 的计算样式，而 `280px` 正是尚未下载完成的 CSS 定义的。如果先执行脚本，它可能按默认样式读到另一种宽度，并据此做出错误的业务判断。

所以，在这个例子中，前面发现的样式表没有准备好时，**普通同步脚本会先等待样式表；HTML Parser 又需要等这段脚本执行完，才继续解析它后面的内容。**

1. 读到 link → 请求 slow.css
2. 读到 div → 建立 #box 节点
3. 读到同步 script
4. CSS 还没准备好 → 脚本暂不执行 → 主解析器停在这里
5. CSS 准备好 → 执行脚本，读取宽度 280px
6. 脚本结束 → 主解析器继续 → 建立后面的 #tail 节点

控制台预期结果是：

<pre class="devtrail-example-output" v-pre><samp>盒子的宽度： 280px
后面的段落： null</samp></pre>

为什么第二条是 `null`？**不是 CSS 把段落删除了，而是脚本执行到这里时，主解析器还没继续建立后面的 `p` 节点。**

浏览器的预加载机制仍可能提前发现和下载后面的资源，但“资源下载了”不等于“主解析器已经把对应节点加入 DOM”。

还要特别注意：浏览器不是先检查脚本有没有调用 `getComputedStyle()`，再决定是否等待。即使把示例脚本换成普通 `console.log()`，这种同步脚本仍可能被前面的阻塞脚本样式表挡住。读取样式的例子解释的是这套等待机制为什么有必要，不是触发机制的唯一条件。

因此，这里有两种不同的影响：

- **直接影响：** 样式表阻塞首次渲染，DOM 构建本身不必因此停下来。
- **间接影响：** 样式表挡住同步脚本，同步脚本又挡住后续 DOM 构建。

#### 例子三：打印样式为什么通常不用挡住屏幕首屏

```html
<link rel="stylesheet" href="./screen.css">
<link rel="stylesheet" href="./print.css" media="print">
```

正常在屏幕上浏览时，`print.css` 的媒体条件不匹配当前环境，通常不会像前面的屏幕样式表那样阻塞首次屏幕渲染。浏览器仍可能下载它，**下载与阻塞渲染是两件事**。

这个例子不是建议把屏幕样式伪装成打印样式来“提速”。如果首屏确实需要那些规则，却把它们推迟应用，就可能再次出现无样式闪烁和布局跳动。

#### 怎样亲眼验证，而不是只背结论

用浏览器开发者工具打开 Network，勾选 Disable cache，选择较慢的网络节流，再刷新上面的独立示例页面；更明显的实验可以让测试服务器只对 `slow.css` 延迟返回。

1. **没有同步脚本的版本：** CSS 请求尚未完成时，可以在 Elements 中检查 `#box`、`#tail` 是否已经建立；页面内容却可能尚未首次绘制。
2. **加入同步脚本的版本：** CSS 尚未完成时，主解析器停在脚本处，后面的 `#tail` 尚未建立；CSS 完成后，脚本输出，再继续解析。
3. **只把样式改成 `media="print"` 的版本：** 在正常屏幕环境下，页面可以先按当前适用的样式显示，不必等待这份打印样式完成。

不要用“阻止请求”代替“延迟返回”：请求直接失败后，浏览器可能结束等待，观察到的是失败处理，而不是样式仍在下载时的行为。开发者工具中的额外求值和不同浏览器的调度也可能影响观察，所以以时间线和多个证据结合判断。

#### 最后用一句话记住

**DOM 回答“页面里有什么”，CSS 参与回答“它们应该怎样显示”。通常可以先继续记录结构，但首次显示可能要等样式；遇到同步脚本时，还可能形成“等 CSS → 执行脚本 → 继续解析 HTML”的等待链。**

这就是关键 CSS 下载慢、体积大或处理成本高时，首屏可能延迟的原因。这里的“首次显示”也不意味着页面从此不会再变化，图片、字体、后续脚本等仍可能引起更新。

### DOM + CSSOM 如何生成 Render Tree

<figure class="devtrail-structure-diagram" aria-label="结构示意"><pre v-pre>DOM Tree&#10;    +&#10;CSSOM&#10;    ↓&#10;Style Calculation&#10;    ↓&#10;Render Tree</pre></figure>

Render Tree 只包含需要参与视觉呈现的对象，并携带计算后的样式。

```css
.hidden {
  display: none;
}
```

`display: none` 的元素不会进入最终 Render Tree；`visibility: hidden` 通常仍然参与布局，只是不显示；`opacity: 0` 通常也参与布局和绘制，只是完全透明，是否响应事件还要看其他属性。

- **display: none**：不参与布局，也不进入 Render Tree
- **visibility: hidden**：通常参与布局，但不可见
- **opacity: 0**：通常参与布局和绘制，只是透明

> **开发关联**：如果只是暂时隐藏一个元素，选择 `display: none`、`visibility: hidden`、`opacity: 0` 或移出屏幕，得到的布局、事件和性能行为都不同。

---

## 浏览器渲染机制

页面渲染可以简化成下面这条流水线：

1. DOM + CSSOM
2. Style Calculation
3. Layout / Reflow
4. Paint
5. Layer
6. Raster
7. Composite
8. 屏幕上的像素

不同修改会让流水线从不同阶段重新开始，并不是每一次更新都从头执行。

图：浏览器渲染流水线与常见触发范围

![浏览器渲染流水线与常见触发范围](/images/frontend/browser/rendering-pipeline.png)

### Style Calculation

Style Calculation 是样式计算阶段。浏览器会匹配选择器、处理继承、解析相对单位、计算伪类和伪元素，得到元素的 Computed Style。

### Layout / Reflow

Layout，也常被叫作 Reflow，负责回答：

- 元素的宽度和高度是多少？
- 元素位于页面什么位置？
- 文本换行在哪里？
- 子元素如何排列？
- 父元素尺寸是否需要被内容撑开？

只要一个变化可能影响几何信息，就可能触发布局。`width`、`height`、`margin`、`padding`、`font-size`、`display` 和文本内容变化都可能造成布局变化。

### Paint

Paint 是把已经确定位置和样式的对象记录成绘制指令：

- 绘制背景色
- 绘制边框
- 绘制阴影
- 绘制文字
- 绘制图片
- 绘制圆角和裁剪

修改 `background-color` 通常不需要重新计算元素几何位置，因此常见路径是：

Style Calculation -&gt; Paint -&gt; Raster -&gt; Composite

但“通常”不是“永远”。复杂滤镜、阴影、混合模式、层级关系和浏览器实现可能让实际成本不同。

### Layer

浏览器会把部分内容提升到独立图层，让这些内容可以独立绘制或移动，避免每次变化都重新绘制整个页面。

可能影响图层创建的因素包括：

- `transform`。
- `opacity` 动画。
- `will-change`。
- `position: fixed` 在某些场景下的处理。
- 3D 变换、视频、Canvas 等。

并不是每一个 DOM 元素都对应一个独立图层。图层太多也会增加内存和合成成本。

### Raster

Raster 是把绘制指令转换成位图或纹理的过程。它可能由 CPU、GPU 或二者协作完成，取决于平台、内容和浏览器实现。

- Paint 记录“画什么”
- Raster 生成“像素数据”

大图片、复杂阴影、滤镜和大量文本都可能让 Raster 成为性能瓶颈。

### Composite

Composite 是把不同图层按照层级、位置、透明度和变换组合起来，形成最终画面。

如果一个动画只改变 `transform` 或 `opacity`，且元素已经处于合适的独立图层，浏览器可能只需要重新合成：

1. 已有图层
2. 修改 transform / opacity
3. Composite
4. 新画面

这通常比重新布局、重新绘制更省主线程工作。

### GPU 加速

GPU 擅长并行处理图像、纹理和几何变换。浏览器会把适合的绘制或合成任务交给 GPU，但 GPU 加速不是一个可以通过“加一个属性”无条件获得的开关。

- **transform: translateZ(0)**：不等于所有性能问题都会消失

强行创建大量图层可能导致 GPU 内存增加、图层上传成本增加、合成阶段变慢和移动设备耗电增加。

### Reflow、Repaint、Composite 对比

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

### 用代码理解三种更新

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

## JavaScript 执行机制

### V8 是什么

V8 是 Chrome 和 Chromium 使用的 JavaScript 引擎，也被 Node.js 等环境采用。它负责解析 JavaScript、构建抽象语法树、生成字节码、执行代码、JIT 优化、管理 JS 堆和垃圾回收。

### JavaScript Engine 和 Rendering Engine

| 对比 | JavaScript Engine | Rendering Engine |
| --- | --- | --- |
| Chrome 中的代表 | V8 | Blink |
| 处理对象 | JavaScript 代码和对象 | HTML、CSS、DOM、布局、绘制 |
| 是否知道 DOM | 本身不知道，依赖宿主绑定 | 负责实现 DOM |
| 是否负责绘制页面 | 不负责 | 负责 |

V8 可以在没有浏览器的环境运行 JavaScript，例如 Node.js；但 `document`、`window`、`fetch` 并不是 V8 自动带来的，它们由宿主环境提供。

### JS 解析、AST 和字节码

```js
const total = price * count;
```

大致经历：

1. 源代码
2. 词法和语法分析 → AST（抽象语法树）
3. 字节码
4. 解释执行

AST 是代码结构的树形表示。编译器、Babel、ESLint 和格式化工具都可能使用类似的语法树。

### JIT

JIT，Just-In-Time Compilation，即时编译。V8 会先让代码较快开始执行，再观察哪些函数和路径执行频繁，把热点代码优化成更高效的机器代码。

1. 代码第一次执行
2. 生成并执行字节码
3. 收集类型和执行信息
4. 热点代码进入优化编译
5. 生成更快的机器代码

如果后续发现之前的类型假设不成立，V8 可能反优化，回到更通用的执行路径。

### Call Stack、Heap 和 Garbage Collection

调用栈记录当前正在执行的函数：

<figure class="devtrail-structure-diagram" aria-label="结构示意"><pre v-pre>Call Stack&#10;┌────────────┐&#10;│ console...  │&#10;├────────────┤&#10;│ b()         │&#10;├────────────┤&#10;│ a()         │&#10;├────────────┤&#10;│ global      │&#10;└────────────┘</pre></figure>

Heap 是保存对象、数组、函数闭包等动态数据的区域。垃圾回收器会识别不再可达的对象并回收它们占用的内存。

```js
let data = new Array(1000000).fill("x");
data = null;
```

常见导致内存持续增长的原因包括事件监听器没有移除、定时器一直持有对象引用、全局数组不断追加数据、闭包意外保留大对象和无上限缓存。

### JavaScript 为什么是单线程模型

页面主线程采用单线程 JS 执行模型，主要是为了让 DOM 操作更容易保持一致。如果多个线程同时修改同一个 DOM 树，就需要大量锁和同步规则。

但浏览器不是只有一个线程：

- 网络线程处理网络事件。
- GPU 线程处理图形相关工作。
- Web Worker 可以执行独立 JavaScript。
- 浏览器服务协作处理定时器、文件和其他能力。

主线程可能同时执行 JavaScript、HTML 解析、CSS 样式计算、Layout、Paint 记录和事件回调。

如果主线程长时间执行同步 JavaScript，用户可能看到点击无响应、滚动停顿、动画掉帧和输入延迟增加。因此优化 JavaScript 还包括避免长任务、拆分工作、推迟非关键逻辑和合理使用 Worker。

---

## Event Loop

### 几个核心角色

- **Call Stack**：当前正在执行的 JavaScript
- **Web APIs**：浏览器提供的定时器、网络、DOM 事件、观察器等能力
- **Task Queue**：宏任务队列，例如定时器、部分事件和网络回调
- **Microtask Queue**：微任务队列，例如 Promise.then、queueMicrotask
- **Event Loop**：在合适时机把任务放入 Call Stack，并协调渲染

可以简化为：

1. 执行一个 Task
2. 清空 Microtask Queue
3. 如果时机合适，执行 requestAnimationFrame
4. 执行渲染
5. 进入下一个 Task

实际调度会受浏览器、页面可见性、设备刷新率和任务来源影响，这个图用于理解基本顺序。

图：Event Loop、宏任务、微任务与渲染

![Event Loop、宏任务、微任务与渲染](/images/frontend/browser/event-loop.png)

### setTimeout、Promise 和 async/await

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

<pre class="devtrail-example-output" v-pre><samp>1
4
3
2</samp></pre>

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

<pre class="devtrail-example-output" v-pre><samp>A
C
B</samp></pre>

执行到 `await` 后，函数后半段会在 Promise 微任务中继续。

### requestAnimationFrame

`requestAnimationFrame` 用于请求浏览器在下一次绘制前调用回调：

```js
function move(timestamp) {
  box.style.transform = `translateX(${timestamp / 10}px)`;
  requestAnimationFrame(move);
}

requestAnimationFrame(move);
```

它适合视觉动画，因为浏览器可以把回调和屏幕刷新节奏结合起来。不要用 `setInterval` 盲目模拟动画。

1. 用户输入 / 定时器 / 网络回调
2. JavaScript Task
3. Microtask
4. requestAnimationFrame
5. Style/Layout/Paint
6. 屏幕刷新

### 微任务和 Worker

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

## BOM

### BOM 是什么

BOM，Browser Object Model，是浏览器对象模型。它描述的是“浏览器窗口和环境”，而不是页面文档本身。

- **DOM**：研究页面里有什么；例如 div、button、文本和节点树
- **BOM**：研究浏览器环境是什么；例如窗口、地址、历史、屏幕、网络和存储

### window

`window` 表示当前浏览器窗口或页面环境，是许多浏览器 API 的全局入口：

```js
window.innerWidth;
window.setTimeout;
window.location;
window.document;
```

在浏览器普通脚本中，全局变量和 `window` 可能存在关联，但 ES Module、严格模式和不同执行环境会让细节有所不同。

### location

`location` 表示当前页面地址：

```js
location.href;
location.origin;
location.pathname;
location.search;
location.hash;
```

修改 `location.href` 通常会触发导航。修改 `location.hash` 通常只改变片段并触发相应的历史和事件行为，不一定重新请求整个文档。

### history

`history` 管理浏览历史：

```js
history.pushState({ page: 2 }, "", "/page/2");
history.replaceState({ page: 2 }, "", "/page/2");
```

单页应用常用 History API 改变地址而不重新加载文档，再通过路由系统更新页面。

### navigator

`navigator` 提供浏览器和设备环境信息：

```js
navigator.userAgent;
navigator.language;
navigator.onLine;
navigator.hardwareConcurrency;
```

不要过度依赖 User-Agent 判断能力。能力检测通常比浏览器名称检测更可靠。

### screen

`screen` 描述设备屏幕的一些信息：

```js
screen.width;
screen.height;
screen.availWidth;
screen.availHeight;
```

它和 `window.innerWidth` 不同。`window.innerWidth` 更接近当前页面视口，`screen` 更接近物理显示区域。

### performance

`performance` 提供高精度时间和性能测量能力：

```js
performance.now();
performance.getEntriesByType("navigation");
performance.mark("start");
performance.measure("work", "start");
```

浏览器的 Performance 面板和页面中的 Performance API 可以配合使用。

### localStorage 和 sessionStorage

它们常被归在 BOM 相关能力中，也常被称作 Web Storage：

```js
localStorage.setItem("theme", "dark");
sessionStorage.setItem("draft", "hello");
```

它们按源隔离，API 同步，数据量不适合很大。需要存储复杂数据或避免阻塞主线程时，可以考虑 IndexedDB。

---

## 用户交互

### 鼠标、键盘和触摸事件

- 鼠标：click、mousedown、mouseup、mousemove、mouseenter
- 键盘：keydown、keyup
- 触摸：touchstart、touchmove、touchend
- 表单：input、change、submit、focus、blur

### Pointer Event

Pointer Event 试图用统一模型描述鼠标、触摸笔和触控笔：

```js
button.addEventListener("pointerdown", (event) => {
  console.log(event.pointerType); // mouse / touch / pen
});
```

对于需要同时支持鼠标和触摸的拖拽、绘图、手势组件，Pointer Event 往往比分别监听 Mouse Event 和 Touch Event 更容易维护。

### Capture、Target 和 Bubbling

事件传播可以简化为：

<figure class="devtrail-structure-diagram" aria-label="结构示意"><pre v-pre>window&#10;  ↓ 捕获阶段&#10;document&#10;  ↓&#10;parent&#10;  ↓&#10;button&#10;  ↑ 目标阶段&#10;parent&#10;  ↑ 冒泡阶段&#10;document&#10;  ↑&#10;window</pre></figure>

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

### preventDefault 和 stopPropagation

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

### 事件委托

```js
list.addEventListener("click", (event) => {
  const item = event.target.closest("[data-id]");
  if (!item) return;
  console.log(item.dataset.id);
});
```

事件委托利用冒泡，让父元素统一处理动态子元素事件，减少大量监听器。但要注意 `event.target` 可能是子节点，通常需要使用 `closest` 做边界判断。

---

## 页面生命周期

### 页面加载的关键事件

1. 开始导航
2. document 开始解析
3. DOMContentLoaded
4. 图片、字体、iframe 等资源继续完成
5. load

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

### beforeunload、unload、pagehide

`beforeunload` 可以用于在页面离开前提示用户保存未完成的编辑，但浏览器对提示有严格限制，不能自定义任意弹窗内容。

`unload` 不推荐用来做关键保存逻辑，因为它可能影响 BFCache，并且在移动端、崩溃或系统结束进程时并不可靠。

`pagehide` 更适合观察页面离开或进入缓存：

```js
window.addEventListener("pagehide", (event) => {
  console.log("页面隐藏，是否进入 BFCache：", event.persisted);
});
```

### visibilitychange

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

### pageshow 和 pagehide

页面首次显示和从 BFCache 恢复时都可能触发 `pageshow`：

```js
window.addEventListener("pageshow", (event) => {
  if (event.persisted) {
    console.log("页面从 BFCache 恢复");
  }
});
```

### BFCache

BFCache，Back/Forward Cache，是浏览器保存整个页面快照的机制。用户后退或前进时，浏览器可能直接恢复之前的页面，而不是重新请求、解析和执行一遍。

1. 页面 A -&gt; 页面 B
2. 返回页面 A
3. 可能从 BFCache 恢复 A

进入 BFCache 后，页面 JavaScript 状态、DOM 和滚动位置可能保留。恢复时应通过 `pageshow`、`visibilitychange` 等事件检查需要刷新或重新同步的数据。

`unload` 监听器、某些打开的连接、页面策略和浏览器限制都可能阻止进入 BFCache。可以在 Chrome DevTools 的 Application 或 Performance 相关信息中查看原因。

---

## 浏览器安全机制

### Same-Origin Policy

同源策略限制跨源页面读取彼此的数据，是浏览器隔离不同网站的基础。

### CORS

CORS 是服务器通过响应头授权跨源读取。它不是前端 JavaScript 的开关，前端无法仅靠 `mode: "no-cors"` 获得可读的跨域响应。

### CSP

CSP，Content Security Policy，通过响应头限制页面可以加载和执行什么内容：

```http
Content-Security-Policy:
  default-src 'self';
  script-src 'self' https://cdn.example.com;
```

CSP 可以降低 XSS 的影响，但配置不当也会阻止合法脚本、内联样式和第三方资源。

### XSS

XSS 是攻击者让恶意脚本在受害者页面上下文中执行。

常见防护：

- 对输出进行上下文相关转义。
- 不直接把不可信字符串交给 `innerHTML`。
- 使用安全的模板渲染方式。
- 配置 CSP。
- 重要 Cookie 使用 `HttpOnly`。

### CSRF

CSRF 利用浏览器会自动携带 Cookie 的特点，诱导用户向目标站点发起非预期请求。

常见防护：

- `SameSite` Cookie。
- CSRF Token。
- 校验 `Origin` 或 `Referer`。
- 对敏感操作使用合适的身份确认。

### HTTPS 和 Sandbox

HTTPS 通过 TLS 保护传输安全，并让浏览器可以验证证书和域名。登录、支付、会话和个人数据不应使用明文 HTTP。

浏览器会限制网页脚本访问本地文件、设备和系统资源。iframe 还可以通过 `sandbox` 属性进一步限制能力：

```html
<iframe src="/untrusted.html" sandbox></iframe>
```

Sandbox 的具体能力由允许项组合决定，不能简单理解成“打开后完全安全”。

### Cookie 的 SameSite、HttpOnly、Secure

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

## 浏览器性能

### Critical Rendering Path

关键渲染路径是浏览器从获取资源到把首屏内容显示出来的过程：

<figure class="devtrail-structure-diagram" aria-label="结构示意"><pre v-pre>HTML&#10;  ↓&#10;DOM&#10;  +&#10;CSS&#10;  ↓&#10;CSSOM&#10;  ↓&#10;Render Tree&#10;  ↓&#10;Layout&#10;  ↓&#10;Paint&#10;  ↓&#10;Composite&#10;  ↓&#10;首屏像素</pre></figure>

性能优化的核心问题是：哪些资源和任务阻塞了用户看到主要内容？

### 常见性能指标

| 指标 | 含义 | 开发者关心什么 |
| --- | --- | --- |
| TTFB | 从请求开始到收到响应第一字节 | 服务端、网络、CDN 和连接建立 |
| First Paint | 首次绘制出任何像素 | 页面是否开始有视觉反馈 |
| FCP | 首次绘制文本、图片等内容 | 用户何时看到第一批内容 |
| LCP | 主要内容元素完成显示的时间 | 首屏主体是否及时出现 |
| CLS | 布局意外移动的程度 | 页面是否“跳动” |
| INP | 用户交互到页面响应的延迟表现 | 点击、输入和交互是否顺畅 |

这些指标需要结合真实用户数据和实验室数据解释，不应只盯着单个数字。

### requestAnimationFrame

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

### Lazy Loading、Code Splitting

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

### Preload、Prefetch 和 Preconnect

```html
<!-- 当前页面很快需要的高优先级资源 -->
<link rel="preload" href="/main.css" as="style">

<!-- 未来导航可能需要的低优先级资源 -->
<link rel="prefetch" href="/next-page.js">

<!-- 提前建立跨域连接 -->
<link rel="preconnect" href="https://cdn.example.com">
```

- **preload**：当前页面很快需要，使用错误会造成竞争和浪费
- **prefetch**：未来可能需要，优先级通常更低
- **preconnect**：提前完成 DNS、TCP/TLS 等连接准备

资源提示不是越多越好，关键是告诉浏览器真正重要的依赖关系。

### CDN

CDN 通过分布式节点把静态资源放到更接近用户的位置，降低网络距离和源站压力：

<figure class="devtrail-structure-diagram" aria-label="结构示意"><pre v-pre>用户&#10;  ↓&#10;就近 CDN 节点&#10;  ├── 命中：直接返回静态资源&#10;  └── 未命中：回源站拉取并缓存</pre></figure>

CDN 仍需要正确的缓存头、版本化文件名、压缩和 HTTPS 配置。

### 实际开发中的性能检查顺序

1. 先看 TTFB 和资源瀑布图
2. 再看关键 CSS、字体和 JavaScript 是否阻塞首屏
3. 看主线程是否有长任务
4. 看 Layout、Paint、Raster 和 Composite 是否异常
5. 看图片、字体和第三方脚本
6. 用真实用户指标验证优化是否有效

不要一开始就把所有问题归因于 JavaScript。网络、服务端、图片尺寸、字体、布局和第三方脚本都可能是瓶颈。

---

## Chrome DevTools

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

### Elements

Elements 面板展示当前 DOM，而不只是服务器返回的原始 HTML。JavaScript 修改后的节点、计算样式和事件监听器都可以在这里观察。

### Console

Console 适合快速验证：

```js
document.querySelector("button");
performance.getEntriesByType("resource");
```

但不要把 Console 中临时改的样式当成代码已经修改。

### Sources

Sources 可以设置断点、条件断点和事件断点。排查“点击没有反应”时，可以从事件监听器、调用栈和断点开始。

### Network

重点看 Request URL、方法、Status Code、Request Headers、Response Headers、Timing、Initiator、Size、缓存命中情况，以及是否发生预检 OPTIONS。

### Performance

录制一次页面操作后，可以看到：

- 主线程任务
- JavaScript 调用
- Recalculate Style
- Layout
- Paint
- Composite Layers
- 网络请求
- 帧和交互响应

### Memory、Application、Lighthouse

Memory 可以通过 Heap Snapshot 查找仍被引用的对象，比较多次快照来定位疑似泄漏。

Application 可以查看 Cookies、Local Storage、Session Storage、IndexedDB、Cache Storage、Service Workers 和清理站点数据。

Lighthouse 会从性能、可访问性、最佳实践和 SEO 等方向给出审计报告。它是发现问题的工具，不是最终真相；实验室环境和真实用户网络可能不同。

---

## 把所有知识串起来

现在重新看一次 `https://example.com`：

1. 用户在地址栏输入 URL
2. Browser Process 接收导航请求
3. 浏览器解析 URL，检查历史、缓存、Service Worker 和安全策略
4. Network Service 处理 DNS、连接、TLS 和 HTTP
5. 服务器返回 HTML
6. Renderer Process 接收 HTML
7. HTML Parser 逐步生成 DOM
8. 发现 CSS、JS、图片、字体等子资源
9. Network Service 继续调度资源请求
10. CSS Parser 生成 CSSOM
11. V8 执行 JavaScript
12. Blink 计算样式、布局和绘制指令
13. Raster 把绘制指令转成像素或纹理
14. GPU Process 参与图层合成和提交
15. 用户看到页面
16. 用户点击按钮
17. 事件经过捕获、目标和冒泡
18. JavaScript 回调进入 Call Stack
19. DOM/CSSOM 或应用状态变化
20. Event Loop 安排微任务、下一帧和渲染
21. 页面更新

### 浏览器整体结构图

浏览器

- 用户界面
  - 地址栏
  - 标签页
  - 前进后退
  - 权限、下载和浏览器菜单
- Browser Process
  - 窗口与标签页管理
  - 导航与历史
  - 权限和进程协调
  - 浏览器级别状态
- Network Service / Network Process
  - DNS
  - TCP / QUIC
  - TLS
  - HTTP
  - Connection Pool
  - HTTP Cache
- Renderer Process
  - HTML Parser
  - DOM
  - CSS Parser
  - CSSOM
  - Blink
  - V8
  - Web APIs
  - Event Loop
  - Rendering Pipeline
    - Style Calculation
    - Layout
    - Paint
    - Layer
    - Raster
    - Composite
- GPU Process
  - 图层和纹理
  - 图形命令
  - GPU 资源
- Storage
  - Cookie
  - Local Storage
  - Session Storage
  - IndexedDB
  - HTTP Cache
  - Cache Storage
- Security
  - Same-Origin Policy
  - CORS
  - CSP
  - Sandbox
  - Site Isolation
  - Cookie 安全属性

### 容易混淆的概念

#### DOM 和 BOM

- DOM：页面文档模型，关注页面节点和内容
- BOM：浏览器对象模型，关注窗口、地址、历史、屏幕和环境

#### Blink 和 V8

- Blink：理解 HTML/CSS/DOM，负责渲染和 Web 平台协调
- V8：理解 JavaScript，负责解析、执行、优化和垃圾回收

#### Reflow、Repaint 和 Composite

- Reflow/Layout：几何位置和尺寸发生变化
- Repaint/Paint：外观需要重新绘制
- Composite：已有图层重新组合

#### Process 和 Thread

- Process：更强的资源和安全隔离
- Thread：同一进程内执行不同工作，共享进程资源

#### Cookie、Session、Token

- Cookie：浏览器保存和自动携带数据的机制
- Session：服务端保存会话状态
- Token：客户端携带的认证凭证
