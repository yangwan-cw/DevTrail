# IDEA-糟糕的端口占用

程序启动失败，日志里突然冒出一句：

> Address already in use

或者 Spring Boot 更直接一点：

> Web server failed to start. Port 8080 was already in use.

这种问题很常见，也很烦。烦的地方并不是它有多难，而是你明明觉得服务已经停了，结果端口还在；你把进程杀掉了，过几秒它又回来了；有时候查到最后，甚至发现占用端口的根本不是你以为的那个程序。

端口可以简单理解成一台机器上不同服务的“门牌号”。比如 `80 → Nginx`、`8080 → Java`、`3306 → MySQL`、`6379 → Redis`。当 Java 配置 `server.port=8080` 时，本质上就是告诉操作系统：“我要监听 8080。” 如果这个端口已经被其他程序占用了，那么新的程序自然就无法继续监听。

所以看到 `Port 8080 was already in use`，第一反应其实不应该是“要不要换成 8081”，而应该先问一句：**到底是谁占着 8080？**

Linux 下我最常用的是：

```bash
ss -lntp | grep :8080
```

例如：

<pre class="devtrail-example-output" v-pre><samp>LISTEN 0 100 *:8080 *:* users:(("java",pid=24831,fd=123))</samp></pre>

其他操作系统
**Mac**

```bash
lsof -nP -iTCP:8080 -sTCP:LISTEN
```

**Windows**
```
netstat -ano | findstr :8080
```


这时候事情已经很清楚了：8080 被一个 Java 进程占用，PID 是 `24831`。接着执行：

```bash
ps -fp 24831
```

如果还想知道这个程序具体是怎么启动的，可以继续：

```bash
cat /proc/24831/cmdline | tr '\0' ' '
```

最后可能看到：

<pre class="devtrail-example-output" v-pre><samp>java -jar /opt/app/order-service.jar</samp></pre>

那问题基本就找到了，原来是 `order-service` 还活着。整个排查思路其实非常简单：**端口 → PID → 进程 → 服务。**

找到 PID 之后，我一般也不会立刻：

```bash
kill -9 24831
```

先确认这个进程到底是谁，再决定能不能停。如果确认可以停止，优先使用：

```bash
kill 24831
```

`kill` 默认发送 `SIGTERM`，相当于告诉程序：“你该退出了，先把自己的事情收一下尾。” 程序还有机会关闭连接、释放资源以及执行 shutdown hook。`kill -9` 发送的是 `SIGKILL`，基本可以理解成：“不用收尾了，现在立刻退出。” 所以通常应该把 `kill -9` 放到最后。

更有意思的是另一种情况：你明明已经把进程杀掉了，重新查询 8080 也确实空了，但过几秒再执行 `ss -lntp | grep :8080`，它又出现了，而且 PID 还变了。

这时候往往不是进程“杀不死”，而是**有人重新把它启动了**。

这个“人”可能是 systemd、Docker、Supervisor、Kubernetes，也可能是其他进程管理器。比如 systemd 配置了：

```ini
Restart=always
```

那么整个过程就是：**你 kill Java → Java 退出 → systemd 发现服务挂了 → systemd 重新启动 Java → 8080 再次被占用。**

这时候真正应该执行的不是不断 `kill -9 PID`，而是：

```bash
systemctl stop xxx.service
```

Docker 也是一样。如果容器配置了自动重启策略，你直接杀容器里的进程没有太大意义，因为容器或进程管理器很可能马上把它重新拉起来。

Docker 的端口占用也很常见。比如：

```bash
docker run -p 8080:8080 app
```

这里前面的 `8080` 是宿主机端口，后面的 `8080` 是容器端口。如果宿主机的 8080 已经被占用，Docker 就会提示：

> port is already allocated

这时候冲突的是宿主机端口，而不是容器内部端口。两个容器完全可以都监听自己的 8080，只要映射到宿主机时使用不同端口即可：

```bash
docker run -p 8081:8080 app-a
docker run -p 8082:8080 app-b
```

最终就是：**宿主机 8081 → Container A:8080，宿主机 8082 → Container B:8080。**

Windows 上的排查思路也一样。查询 8080：

```bat
netstat -ano | findstr :8080
```

可能看到：

<pre class="devtrail-example-output" v-pre><samp>TCP    0.0.0.0:8080    0.0.0.0:0    LISTENING    12456</samp></pre>

最后面的 `12456` 就是 PID，再执行：

```bat
tasklist | findstr 12456
```

基本就可以知道到底是谁占用了端口。所以无论 Linux 还是 Windows，端口问题都可以概括成一句话：**先找端口，再找进程，不要上来就改端口。**

当然，端口本身确实可以改。Spring Boot 改成：

```properties
server.port=8081
```

马上就能绕开 8080，但这种做法更适合开发环境临时使用。如果服务器上的服务越来越多，每次碰到端口冲突都随手换一个新的，最后很容易变成 `8001、8017、8086、8123、8899、9007`，过一段时间之后没人知道哪个端口属于谁。

所以端口占用的问题，到了后面其实不只是“端口冲突”，而是服务管理的问题。

如果一台服务器上有很多 Web 服务，我更倾向于让内部服务使用各自的端口，再让 Nginx 统一接管外部入口。比如：**main.example.com → Nginx → 3000，docs.example.com → Nginx → 3001，api.example.com → Nginx → 8080。** 外部真正开放的通常只需要 80 和 443，至于 3000、3001、8080，都只是服务器内部的服务端口。

所以以后再看到：

> Address already in use

其实不用慌，也不用第一时间换端口。先执行：

```bash
ss -lntp | grep :8080
```

看看谁占着，再顺着 PID 找到进程、服务以及它的启动来源。很多时候问题最后非常简单：**上一个服务根本没停。**

但如果你把它杀掉之后，它又自己回来了，那就不要继续盯着那个 PID 了。

真正应该找的是：

> **到底是谁，一直在把它重新启动。**
