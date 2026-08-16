---
title: 线上部署了应用，我该如何调试，真痛苦
icon: bug
---

# 线上部署了应用，我该如何调试，真痛苦

应用在本地运行得好好的，一到远程环境，却突然开始沉默、报错、超时，甚至直接白屏。

这可能是开发过程中最让人头疼的一类问题。

真正令人痛苦的地方，很多时候并不是这个 Bug 本身有多复杂，而是程序离开本地环境之后，我们突然失去了自己最熟悉的调试方式。

在本地开发时，我们可以很自然地：

* 打断点；
* 单步执行；
* 查看变量；
* 查看线程；
* 查看调用栈；
* 修改请求参数；
* 反复重启应用；
* 一遍又一遍地复现问题。

但是到了远程服务器之后，情况就完全不一样了。

很多时候，我们能够依赖的只剩下一份日志。

于是排查问题慢慢变成了：**看日志 → 猜代码执行到了哪里 → 增加日志 → 重新打包 → 重新部署 → 重新请求 → 继续看日志**。

如果问题比较简单，这种方式当然没有什么问题。

但是一旦遇到复杂的业务逻辑、环境差异、线程问题，或者某一个只有远程环境才能复现的问题，仅仅依靠日志排查，就很容易进入一种“猜代码”的状态。这是一个很糟糕的状态

比如你认为代码应该执行到这里：

```java
if (status) {
    doSomething();
}
```
但实际上远程环境中可能根本没有进入这个分支。

也有可能某个变量在本地一直有值：status = true 到了远程环境却变成了：status = null,如果日志里恰好没有打印这个变量，那么接下来就只能继续猜。所以我觉得，远程调试真正有价值的地方在于：

> **把我们熟悉的调试现场重新找回来。**

当我们能够重新看到程序运行到了哪里、变量当前是什么值、调用栈经过了哪些方法之后，很多原本看起来非常复杂的问题就会突然变得清晰起来。
而 Java 本身就提供了这样一套机制。它就是：**JDWP（Java Debug Wire Protocol）**也就是 Java 调试线协议。

## Java Debug Wire Protocol 是什么

Java Debug Wire Protocol 可以让我们部署在远程服务器上的 Java 程序在启动时额外开放一个 Debug 端口。然后使用本地 IDEA 连接这个 Debug 端口。

整体过程可以理解成：

```mermaid
flowchart LR
    subgraph Local["本地环境"]
        A[IDEA]
    end

    subgraph Remote["远程服务器"]
        C[Debug Port]
        D[JVM]
        E[Java Application]
        F[真实业务代码]
    end

    A -->|JDWP| C
    C --> D
    D --> E
    E --> F
```

连接建立之后，Java 程序依然运行在远程服务器上。只是我们可以在本地 IDEA 中观察并控制远程 JVM 中代码的执行。于是，我们又重新获得了熟悉的能力：
* 打断点；
* 查看变量；
* 查看方法参数；
* 查看对象内部数据；
* 查看调用栈；
* 单步执行；
* 查看线程；
* 判断代码进入了哪个分支；
* 分析异常发生之前的程序状态。

从开发体验来看，它和调试本地 Java 程序非常接近。

不同的地方在于：代码执行位置，因为你部署的代码和本地不一致了，本地是一直在变化，线上慢于本地

## 典型的场景

假设我们有这样一段代码：

```java
User user = userService.getUser(username);

if (user != null) {
    permissionService.apply(user);
}
```

本地一直运行正常。但是远程环境请求之后没有任何效果。只看代码，我们可能会产生很多猜测：

```text
是不是 apply 没执行？
是不是数据库出问题了？
是不是权限服务异常？
是不是接口没有进来？
是不是事务回滚了？
```

然后开始疯狂增加日志，哈哈哈哈哈哈这做的不少吧，比如下面：

```java
log.info("username: {}", username);
log.info("user: {}", user);
log.info("start apply...");
log.info("apply finish...");
```

重新打包。重新部署。重新测试。如果日志还是不够，再继续增加。无疑是消耗了非常多的时间，假设你的架构部署还需要审核，那很糟糕。


## IDEA 和远程 JVM 是怎么配合的

整个过程其实非常简单。

远程 Java 程序启动时：

```text
Java Application
       │
       ├── 业务端口，例如 8080
       │
       └── Debug 端口，例如 5005
```

业务请求依然走：

```text
8080
```

IDEA 调试连接则走：

```text
5005
```

也就是说：

```text
用户
 │
 │ HTTP
 ▼
8080
 │
 ▼
Java Application


IDEA
 │
 │ JDWP
 ▼
5005
 │
 ▼
JVM
```

两者是不同的连接。

业务端口负责处理用户请求。

Debug 端口负责和调试器通信。

## 开启 Java Debug

Java 程序启动时，可以增加 JDWP 参数。

例如：

```bash
java \
-agentlib:jdwp=transport=dt_socket,server=y,suspend=n,address=*:5005 \
-jar app.jar
```

其中：

```text
transport=dt_socket
```

表示通过 Socket 进行调试通信。

```text
server=y
```

表示当前 JVM 作为 Debug Server，等待 IDEA 连接。

```text
suspend=n
```

表示启动的时候不等待调试器。

也就是说即使 IDEA 没有连接，Java 应用也会正常启动。

```text
address=*:5005
```

表示监听 `5005` Debug 端口。

最终应用相当于同时拥有：

```text
8080
业务端口

5005
Debug 端口
```

## IDEA 连接远程 Java

Java 服务启动以后，在 IDEA 中创建一个：

```text
Remote JVM Debug
```

配置：

```text
Host
远程服务器 IP

Port
5005
```

例如：

```text
Host: 192.168.1.100
Port: 5005
```

然后点击 Debug。

如果连接成功，IDEA 就和远程 JVM 建立了调试连接。

此时在本地代码中打断点：

```java
public User getUser(String username) {

    User user = repository.findByUsername(username); // breakpoint

    return user;
}
```

然后重新请求远程服务。

当远程 JVM 执行到这一行时：

```text
远程请求
   ↓
Java Application
   ↓
执行代码
   ↓
碰到 breakpoint
   ↓
JVM 暂停线程
   ↓
JDWP
   ↓
IDEA
   ↓
代码停住
```

此时我们就可以开始正常调试了。

## 本地代码需要和远程代码一致

这里还有一个非常重要的地方。

IDEA 中打开的源码和远程服务器实际运行的代码，最好是同一个版本。

例如远程服务器部署的是：

```text
commit:

a8c91f2
```

那么本地最好也切换到：

```text
a8c91f2
```

否则可能出现：

```text
IDEA 显示这一行
        ↓
远程 JVM 实际执行的是另外一份代码
```

这样断点位置、行号、变量都会产生偏差。

所以 Remote Debug 时最好确认：

```text
本地源码版本
        =
远程部署版本
```

这样调试体验才是准确的。


真正使用的时候，我觉得不应该一上来就在整个项目里到处打断点。

更好的方式还是先缩小问题范围。

比如接口：

```text
POST /task/create
```

出现异常。

先确认：

```text
Controller
   ↓
Service
   ↓
Repository
   ↓
外部服务
```

大概怀疑哪一层有问题。

然后把第一个断点放在入口：

```java
@PostMapping("/task/create")
public ResponseEntity<?> create(...) {
    // breakpoint
}
```

先确认：

```text
请求到底有没有进来？
```

如果进来了，再继续：

```text
Controller
   ↓
Service
```

然后：

```text
Service
   ↓
Repository
```

这样一步一步往下找。

整个过程其实和我们平时本地 Debug 完全一样。

我特别喜欢 Remote Debug 的一个地方，就是它会改变我们排查问题的方式。

没有 Remote Debug：

```text
这个接口为什么失败？
       ↓
我猜是不是数据库？
       ↓
我猜是不是配置？
       ↓
我猜是不是参数？
       ↓
增加日志
       ↓
重新部署
```

有 Remote Debug：

```text
这个接口为什么失败？
       ↓
断点
       ↓
请求进来了
       ↓
参数正常
       ↓
数据库结果为空
       ↓
继续进入查询逻辑
       ↓
发现查询条件错误
```

这其实就是：

```text
Guess
  ↓
Observe
```

从猜测变成观察。



## Docker 开启远程调用
如果 Spring Boot 运行在 Docker 容器中，除了添加 JVM 参数，还需要映射调试端口：

```
docker run -d \
  --name test-service \
  -p 8080:8080 \
  -p 5005:5005 \
  test-service:latest
```

容器启动命令需要包含：

```
java \
  -agentlib:jdwp=transport=dt_socket,server=y,suspend=n,address=*:5005 \
  -jar app.jar
```

可以检查端口映射：

```
docker port test-service
```