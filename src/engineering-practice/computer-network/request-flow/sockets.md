---
title: "Socket 网络通信"
article: false
---

# Socket 网络通信

## 创建套接字（Socket）

在通过 DNS 获得目标服务器的 IP 地址之后，应用程序就可以委托操作系统的协议栈进行网络通信了。

但是，在正式建立连接和收发数据之前，应用程序首先需要创建一个套接字（Socket），作为网络通信的端点。

### Socket 相关概念

在学习过程中，我们经常会遇到 Socket、socket 和套接字这几个词。按照本书的术语约定，它们分别表示不同的含义。

| 名称 | 含义 |
| --- | --- |
| Socket 库 | 为应用程序提供网络通信相关函数的程序库 |
| socket() | 用于创建套接字的函数 |
| 套接字（Socket） | 操作系统管理的网络通信端点 |
| 描述符（Descriptor） | 应用程序用于引用和操作套接字的标识 |

### 创建套接字

应用程序通过调用 Socket API 中的 `socket()` 函数，请求操作系统创建一个套接字。

在 Linux 中，socket 函数的定义如下：

```c
#include <sys/socket.h>

int socket(int domain, int type, int protocol);
```

参数说明：

| 参数 | 作用 | 示例 |
| --- | --- | --- |
| domain | 指定通信地址族 | AF_INET（IPv4） |
| type | 指定套接字类型 | SOCK_STREAM（流式套接字） |
| protocol | 指定使用的协议 | 0（根据前两个参数选择默认协议） |

例如，创建一个用于 IPv4 TCP 通信的套接字：

```c
int fd = socket(AF_INET, SOCK_STREAM, 0);
```

当应用程序调用 `socket()` 函数时，操作系统会创建并初始化相应的套接字及相关资源。

创建成功后，操作系统会返回一个文件描述符（File Descriptor，简称 FD）；创建失败则返回 -1。

```mermaid
sequenceDiagram
    participant A as 应用程序
    participant S as Socket API
    participant K as 操作系统内核

    A->>S: socket(AF_INET, SOCK_STREAM, 0)
    S->>K: 请求创建套接字
    Note over K: 创建并初始化套接字
    Note over K: 分配文件描述符
    K-->>S: 返回描述符 fd
    S-->>A: 返回 fd
    Note over A: 保存描述符
```

此时，套接字已经创建完成，但尚未与目标服务器建立 TCP 连接。

### 什么是描述符

一台计算机中可能同时运行多个网络应用程序，而一个应用程序内部也可能同时进行多次网络通信。

例如，浏览器可能同时访问多个 Web 服务器，每次独立的 TCP 连接通常需要使用不同的套接字。

那么，当应用程序委托操作系统发送数据时，操作系统如何知道应该使用哪一个套接字呢？

为了解决这个问题，操作系统使用描述符来引用套接字。

我们可以将描述符理解为酒店寄存行李时获得的号码牌：

- 寄存行李，相当于创建套接字。
- 获得号码牌，相当于获得描述符。
- 出示号码牌取行李，相当于通过描述符操作套接字。

应用程序不需要直接操作内核中的套接字对象，只需要在调用相关函数时传入对应的描述符即可。

```mermaid
flowchart LR
    subgraph A["应用程序"]
        A1["fd = 3"]
        A2["fd = 4"]
        A3["fd = 5"]
    end

    subgraph B["操作系统内核"]
        B1["套接字 A"]
        B2["套接字 B"]
        B3["套接字 C"]
    end

    A1 --> B1
    A2 --> B2
    A3 --> B3
```

例如，应用程序连续创建三个套接字：

```c
int fd1 = socket(AF_INET, SOCK_STREAM, 0);
int fd2 = socket(AF_INET, SOCK_STREAM, 0);
int fd3 = socket(AF_INET, SOCK_STREAM, 0);
```

假设操作系统分别返回：

```text
fd1 = 3
fd2 = 4
fd3 = 5
```

后续应用程序就可以通过这些描述符操作对应的套接字。

需要注意的是，文件描述符是在进程范围内使用的，并不是整台计算机中全局唯一的编号。不同进程可以拥有相同数值的文件描述符。

### 描述符贯穿整个通信过程

创建套接字时获得的描述符，将在后续的连接、发送、接收以及关闭操作中被反复使用。

```mermaid
flowchart TD
    A["socket()"]
    B["获得描述符 fd"]
    C["connect(fd, 服务器地址)"]
    D["write(fd, 发送数据)"]
    E["read(fd, 接收缓冲区)"]
    F["close(fd)"]

    A --> B --> C --> D --> E --> F
```

| 操作 | 函数 | 描述符的作用 |
| --- | --- | --- |
| 创建 | socket() | 返回新创建套接字的描述符 |
| 连接 | connect() | 指定使用哪个套接字建立连接 |
| 发送 | write() | 指定通过哪个套接字发送数据 |
| 接收 | read() | 指定从哪个套接字读取数据 |
| 关闭 | close() | 指定需要关闭的描述符 |

至此，应用程序已经完成了网络通信的准备工作。

接下来，应用程序需要通过 `connect()` 函数，将创建好的套接字与目标服务器建立 TCP 连接。



## 