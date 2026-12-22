---
title: "TCP 连接的建立，传输，断开"
article: false
---

# TCP 连接的建立，传输，断开
## 建立连接（connect）

在创建套接字之后，应用程序已经拥有了一个用于网络通信的端点。但是，此时客户端的套接字还没有与服务器建立连接。

接下来，应用程序需要调用 Socket 库中的 `connect()` 函数，委托操作系统的协议栈建立 TCP 连接。

### connect 函数

在 Linux 中，connect 函数的定义如下：

```c
#include <sys/socket.h>

int connect(int sockfd,
            const struct sockaddr *addr,
            socklen_t addrlen);
```

| 参数 | 作用 |
| --- | --- |
| sockfd | 创建套接字时获得的文件描述符 |
| addr | 目标服务器的地址信息，包含 IP 地址和端口号 |
| addrlen | 地址结构体的长度 |

虽然在实际的 C 语言接口中，IP 地址和端口号被封装在地址结构体中，但从网络通信的角度来看，建立连接需要提供三个关键信息：

- 描述符：使用哪个套接字。
- IP 地址：连接哪台服务器。
- 端口号：连接服务器上的哪个网络服务。

```mermaid
flowchart TD
    A["应用程序调用 connect()"]

    A --> B["描述符"]
    A --> C["目标 IP 地址"]
    A --> D["目标端口号"]

    B --> E["确定本地套接字"]
    C --> F["确定目标网络地址"]
    D --> G["确定目标网络服务"]

    E --> H["操作系统协议栈"]
    F --> H
    G --> H

    H --> I["建立 TCP 连接"]
```

### 为什么有了 IP 地址还需要端口号

IP 地址能够帮助我们找到网络中的目标主机或网络接口，但是一台服务器上可能同时运行多个网络服务。

例如，一台服务器同时运行了 Nginx、MySQL、Redis 和 SSH 服务。

```mermaid
flowchart LR
    A["客户端"]

    subgraph Server["服务器：192.168.1.100"]
        B["操作系统协议栈"]

        B -->|"80"| C["Nginx"]
        B -->|"3306"| D["MySQL"]
        B -->|"6379"| E["Redis"]
        B -->|"22"| F["SSH"]
    end

    A -->|"192.168.1.100:3306"| B
```

如果客户端只提供 IP 地址，操作系统虽然能够将数据发送到目标主机，但无法仅凭 IP 地址确定数据应该交给哪个网络服务。

因此，网络通信还需要端口号（Port Number）。

可以将 IP 地址和端口号理解为：

- IP 地址：一栋办公楼的地址。
- 端口号：办公楼中某个部门的房间号。

两者结合起来，才能确定需要访问的网络服务端点。

### 描述符与端口号的区别

前面我们已经了解到，描述符可以用来识别套接字。

那么，为什么不能直接使用描述符来识别服务器上的套接字呢？

这是因为描述符是操作系统提供给本地应用程序使用的标识，其作用范围通常是当前进程。

客户端并不知道服务器应用程序使用的描述符，服务器也不知道客户端应用程序使用的描述符。

因此，描述符不能作为网络通信双方共同使用的标识。

```mermaid
flowchart LR
    subgraph Client["客户端"]
        A["应用程序"]
        B["套接字"]
        A -->|"fd = 3"| B
    end

    subgraph Server["服务器"]
        C["套接字"]
        D["应用程序"]
        D -->|"fd = 8"| C
    end

    B <-->|"IP 地址与端口号"| C
```

| 对比项 | 描述符 | 端口号 |
| --- | --- | --- |
| 英文名称 | File Descriptor | Port Number |
| 作用 | 引用本地套接字 | 标识传输层通信端点 |
| 作用范围 | 进程内部 | 网络通信 |
| 是否通过网络传输 | 否 | 是 |
| 管理者 | 操作系统 | 操作系统传输层协议栈 |
| 示例 | 3、4、5 | 80、443、3306 |

简单来说：

描述符是应用程序与操作系统之间使用的标识，而 IP 地址和端口号是网络通信双方使用的地址信息。

### 如何确定服务器端口号

在互联网中，许多常见的网络协议都有约定的默认端口号。

这些端口号由 IANA（Internet Assigned Numbers Authority，互联网号码分配局）进行登记和管理。

| 协议或服务 | 默认或常用端口 | 传输层协议 |
| --- | --- | --- |
| HTTP | 80 | TCP |
| HTTPS | 443 | TCP / UDP（HTTP/3） |
| SSH | 22 | TCP |
| FTP 控制连接 | 21 | TCP |
| SMTP | 25 | TCP |
| DNS | 53 | UDP / TCP |
| MySQL | 3306 | TCP |
| Redis | 6379 | TCP |

例如，当浏览器访问以下网址时：

```text
http://www.example.com
```

由于 HTTP 的默认端口号为 80，因此它等价于：

```text
http://www.example.com:80
```

如果服务器使用的不是默认端口号，则可以在 URL 中显式指定。

```text
http://www.example.com:8080
```

默认端口只是一种约定，并不意味着服务器必须使用该端口。

### 客户端的端口号从哪里来

服务器需要通过端口号提供网络服务，那么客户端是否也需要端口号呢？

答案是需要。

因为 TCP 通信是双向的，服务器不仅需要接收客户端发送的数据，还需要知道应该将响应数据发送给哪个客户端通信端点。

通常情况下，客户端不需要手动指定本地端口号。

如果应用程序没有提前绑定本地端口，操作系统通常会在建立连接时自动分配一个临时端口（Ephemeral Port）。

例如：

| 通信端点 | IP 地址 | 端口号 |
| --- | --- | --- |
| 客户端 | 192.168.1.10 | 52341 |
| 服务端 | 192.168.1.100 | 80 |

```mermaid
flowchart LR
    A["客户端<br/>192.168.1.10:52341"]
    B["Web 服务器<br/>192.168.1.100:80"]

    A -->|"发送请求"| B
    B -->|"返回响应"| A
```

当客户端建立 TCP 连接时，操作系统会通过 TCP 报文将客户端的端口号告知服务器。

这样，服务器就能够将响应数据发送到正确的客户端通信端点。

### 如何唯一识别一条 TCP 连接

假设多个客户端同时访问同一个 Web 服务器，它们的目标 IP 地址和目标端口号都是相同的。

那么，服务器如何区分这些连接呢？

TCP 使用四元组（Four-Tuple）来标识一条连接：

| 字段 | 英文名称 |
| --- | --- |
| 源 IP 地址 | Source IP |
| 源端口号 | Source Port |
| 目标 IP 地址 | Destination IP |
| 目标端口号 | Destination Port |

例如：

```mermaid
flowchart LR
    A["192.168.1.10:52341"]
    B["192.168.1.10:52342"]
    C["192.168.1.20:52341"]

    D["Web 服务器<br/>192.168.1.100:80"]

    A <-->|"TCP 连接 A"| D
    B <-->|"TCP 连接 B"| D
    C <-->|"TCP 连接 C"| D
```

虽然这些连接访问的是同一个服务器端口，但由于它们的源 IP 地址或源端口号不同，因此操作系统可以区分不同的 TCP 连接。

### connect 的执行过程

当应用程序调用 connect 函数之后，操作系统的协议栈会执行建立 TCP 连接的操作。

```mermaid
sequenceDiagram
    participant A as 客户端应用程序
    participant C as 客户端协议栈
    participant S as 服务端协议栈

    A->>C: connect()

    Note over C: 确定本地地址和端口

    C->>S: SYN
    S-->>C: SYN + ACK
    C->>S: ACK

    Note over C,S: TCP 连接建立

    C-->>A: connect 返回成功
```

这个过程称为 TCP 三次握手（Three-Way Handshake），其主要作用是同步双方的初始序列号，建立可靠的连接状态。

连接建立后，协议栈会维护通信双方的 IP 地址、端口号以及连接状态等信息。

后续应用程序只需要通过描述符操作套接字，就可以进行数据收发，而不需要每次都重新指定服务器的 IP 地址和端口号。

关于 TCP 三次握手的具体原理，我们将在传输层章节中深入学习。

## 收发数据（write 与 read）

当 TCP 连接建立之后，应用程序就可以通过套接字向对方发送数据，或者从套接字中读取数据。

应用程序仍然不需要直接操作网卡，而是通过 Socket API 委托操作系统协议栈完成数据传输。

### 发送数据（write）

首先，应用程序需要在内存中准备好需要发送的数据。

对于浏览器来说，这些数据就是前面生成的 HTTP 请求消息。

例如：

```http
GET /index.html HTTP/1.1
Host: www.example.com

```

应用程序通过调用 write 函数，将数据交给操作系统。

```c
ssize_t write(int fd, const void *buf, size_t count);
```

| 参数 | 作用 |
| --- | --- |
| fd | 指定使用哪个套接字 |
| buf | 待发送数据的内存地址 |
| count | 需要发送的数据长度 |

```mermaid
flowchart TD
    subgraph User["应用程序"]
        A["生成 HTTP 请求消息"]
        B["应用程序内存"]
        C["write(fd, buf, count)"]

        A --> B --> C
    end

    subgraph Kernel["操作系统"]
        D["Socket 发送缓冲区"]
        E["TCP/IP 协议栈"]

        D --> E
    end

    C --> D
    E --> F["网卡"]
    F --> G["网络"]
    G --> H["Web 服务器"]
```

操作系统接收应用程序提交的数据后，由 TCP/IP 协议栈负责后续的数据传输。

需要注意的是，write 返回成功通常只表示相应数据已经被操作系统接受，并不代表服务器已经收到或处理完成。

### 接收数据（read）

当服务器收到 HTTP 请求后，会对请求进行处理，并向客户端返回 HTTP 响应消息。

客户端应用程序通过 read 函数读取接收到的数据。

```c
ssize_t read(int fd, void *buf, size_t count);
```

| 参数 | 作用 |
| --- | --- |
| fd | 指定从哪个套接字读取数据 |
| buf | 应用程序用于存放接收数据的内存地址 |
| count | 本次最多读取的数据长度 |

```mermaid
flowchart TD
    A["Web 服务器"]
    B["网络"]
    C["网卡"]

    subgraph Kernel["操作系统"]
        D["TCP/IP 协议栈"]
        E["Socket 接收缓冲区"]

        D --> E
    end

    subgraph User["应用程序"]
        F["read(fd, buf, count)"]
        G["应用程序接收缓冲区"]
        H["解析 HTTP 响应"]

        F --> G --> H
    end

    A --> B --> C --> D
    E --> F
```

这里存在两个不同的接收缓冲区：

| 缓冲区 | 所在位置 | 作用 |
| --- | --- | --- |
| Socket 接收缓冲区 | 操作系统内核 | 保存协议栈接收到的数据 |
| 应用程序接收缓冲区 | 用户空间 | 保存应用程序通过 read 读取的数据 |

应用程序调用 read 时，操作系统会将接收缓冲区中的可用数据复制到应用程序指定的内存空间。

由于 TCP 提供的是字节流服务，因此一次 write 不一定对应一次 read，一次 read 也不一定能够读取完整的 HTTP 消息。

### 数据收发的整体流程

```mermaid
sequenceDiagram
    participant C as 客户端应用程序
    participant CP as 客户端协议栈
    participant SP as 服务端协议栈
    participant S as 服务端应用程序

    C->>CP: write() 提交 HTTP 请求
    CP->>SP: 通过网络传输数据
    SP->>S: read() 读取请求数据

    Note over S: 解析请求并执行业务逻辑

    S->>SP: write() 提交 HTTP 响应
    SP->>CP: 通过网络传输数据
    CP->>C: read() 读取响应数据

    Note over C: 解析 HTTP 响应
```

在整个过程中，应用程序负责生成和解析业务数据，而操作系统协议栈负责数据传输。

## 断开连接（close）

当应用程序完成数据收发，并且不再需要当前连接时，可以调用 close 函数关闭套接字描述符。

```c
int close(int fd);
```

应用程序只需要提供对应的描述符，操作系统就可以找到相应的资源，并执行关闭操作。

对于普通的 TCP 连接，当最后一个相关描述符被关闭时，协议栈通常会执行正常的 TCP 连接终止流程。

```mermaid
sequenceDiagram
    participant C as 客户端
    participant S as 服务端

    C->>S: FIN
    S-->>C: ACK
    S->>C: FIN
    C-->>S: ACK

    Note over C,S: TCP 连接终止
```

这个典型过程称为 TCP 四次挥手（Four-Way Handshake）。

客户端和服务器都可以主动发起连接关闭操作。

需要注意的是，应用程序调用 close 后，TCP 连接相关的内核资源不一定会立即全部释放，协议栈可能仍然需要维护一段时间的连接状态。

### 如何知道对方已经关闭连接

当对方正常关闭其发送方向，并且本地接收缓冲区中的数据已经全部读取完毕时，应用程序再次调用 read，通常会得到返回值 0。

| read 返回值 | 含义 |
| --- | --- |
| 大于 0 | 成功读取的字节数 |
| 等于 0 | 对方已正常结束发送，且数据已读取完毕 |
| 等于 -1 | 读取失败或出现需要处理的情况 |

应用程序可以根据返回值判断后续如何处理连接。

### HTTP 短连接与持久连接

早期的 HTTP 通信通常采用短连接的方式，每次请求完成后关闭 TCP 连接。

```mermaid
sequenceDiagram
    participant C as 浏览器
    participant S as Web 服务器

    Note over C,S: 第一次连接
    C->>S: 建立 TCP 连接
    C->>S: 请求 HTML
    S-->>C: 返回 HTML
    C->>S: 关闭连接

    Note over C,S: 第二次连接
    C->>S: 建立 TCP 连接
    C->>S: 请求图片
    S-->>C: 返回图片
    C->>S: 关闭连接
```

如果一个网页包含大量图片、CSS 和 JavaScript 文件，就可能需要频繁建立和关闭 TCP 连接，从而增加网络通信的开销。

HTTP/1.1 默认采用持久连接（Persistent Connection），允许在同一个 TCP 连接中传输多个 HTTP 请求和响应。

```mermaid
sequenceDiagram
    participant C as 浏览器
    participant S as Web 服务器

    C->>S: 建立 TCP 连接

    C->>S: 请求 HTML
    S-->>C: 返回 HTML

    C->>S: 请求 CSS
    S-->>C: 返回 CSS

    C->>S: 请求 JavaScript
    S-->>C: 返回 JavaScript

    C->>S: 请求图片
    S-->>C: 返回图片

    C->>S: 关闭连接
```

通过复用已经建立的 TCP 连接，可以减少重复建立和关闭连接带来的开销，提高网络通信效率。

## Socket 通信完整流程

至此，我们已经了解了应用程序通过 Socket API 委托操作系统收发数据的完整过程。

```mermaid
flowchart TD
    A["DNS 域名解析"]
    B["获得服务器 IP 地址"]
    C["socket() 创建套接字"]
    D["获得文件描述符"]
    E["connect() 建立 TCP 连接"]
    F["write() 发送数据"]
    G["read() 接收数据"]
    H{"是否继续通信？"}
    I["close() 关闭套接字"]

    A --> B --> C --> D --> E --> F --> G --> H

    H -->|是| F
    H -->|否| I
```

| 阶段 | API | 主要作用 |
| --- | --- | --- |
| 域名解析 | getaddrinfo() | 获取目标服务器地址 |
| 准备阶段 | socket() | 创建套接字并获得描述符 |
| 连接阶段 | connect() | 建立 TCP 连接 |
| 通信阶段 | write() | 向套接字写入数据 |
| 通信阶段 | read() | 从套接字读取数据 |
| 断开阶段 | close() | 关闭套接字描述符 |

应用程序通过调用这些 API，将网络通信操作委托给操作系统。

但是，真正负责将数据发送到网络中的，是操作系统协议栈、网络设备驱动程序以及网卡。

接下来，我们将深入操作系统内部，探索 TCP/IP 协议栈是如何工作的。