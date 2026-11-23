---
title: C++部署到Linux作为systemd
icon: server
---

# C++部署到Linux作为systemd

将已经编译好的 C++ 程序部署到 Linux，并交给 systemd 管理，可以统一完成启动、停止、异常重启、开机自启和日志查看。

本文统一使用 `your-application` 作为应用名、可执行文件名和服务名。实际部署时替换为自己的名称，同时保持目录、`ExecStart` 和管理命令一致。以下操作在**使用 systemd 的目标 Linux 服务器**上执行，修改 `/etc/systemd/system` 和管理系统服务需要 root 权限或 `sudo`。

## 准备部署目录

示例部署结构：

`/opt/your-application/release/`

- `inp_reader/`
- `services/`
  - `config/`
  - `lib/`
  - `logs/`
  - `plugins/`
  - `your-application`
  - `start.sh`

- `your-application`：已经编译好的 Linux 可执行程序，架构需要与服务器一致。
- `config/`：应用配置文件，实际读取方式以程序实现为准。
- `lib/`：应用依赖的动态库，例如与程序兼容的 Qt 动态库。
- `plugins/`：需要随应用提供的 Qt 插件，只有使用 Qt 的程序才需要相关配置。
- `logs/`：程序自行写入的日志目录；不等同于 systemd 捕获的标准输出日志。
- `inp_reader/`：示例配套组件目录，不是 systemd 的必需目录，可按应用实际情况调整。

设置程序可执行权限：

```bash
sudo chmod +x /opt/your-application/release/services/your-application
```

确认程序支持前台运行。本文的 `--start` 是示例应用参数，**不是所有 C++ 程序都有的标准参数**；如果自己的程序没有这个参数，应删除或替换它。

还要检查原 `start.sh` 是否设置了额外环境变量、生成配置或启动配套进程。下面直接启动二进制，不会自动执行脚本中的准备工作，必要逻辑应按应用要求迁移到部署流程或服务配置中。

## 创建 systemd 服务文件

执行：

```bash
sudo vim /etc/systemd/system/your-application.service
```

写入以下配置：

```ini
[Unit]
Description=Your Application C++ Service
After=network.target

[Service]
Type=simple

# 工作目录，用于确定相对路径的起点
WorkingDirectory=/opt/your-application/release/services

# 动态库搜索路径
Environment="LD_LIBRARY_PATH=/opt/your-application/release/services/lib"

# Qt 插件搜索路径：仅在需要且目录内插件与程序兼容时保留
Environment="QT_PLUGIN_PATH=/opt/your-application/release/services/plugins"

# 直接启动 C++ 程序，不经过 start.sh；参数按程序实际支持情况修改
ExecStart=/opt/your-application/release/services/your-application --start

# 异常退出后自动重启
Restart=on-failure
RestartSec=5

# 停止服务时发送 SIGTERM
KillSignal=SIGTERM
TimeoutStopSec=30

# 将标准输出和标准错误交给 journal
StandardOutput=journal
StandardError=journal

# 文件描述符数量上限
LimitNOFILE=65535

[Install]
WantedBy=multi-user.target
```

### 前台运行与进程管理

`Type=simple` 的前提是 `ExecStart` 启动的主进程持续在前台运行。不要在命令后面加 `&`，也不要额外套一层 `nohup`。

如果 `--start` 会使程序自行 fork 到后台，优先使用程序提供的前台运行方式；如果只能使用传统后台模式，需要根据程序行为改为 `Type=forking`，并配置程序实际生成的 `PIDFile`。不能只改 `Type` 而忽略主进程的识别方式。

`Restart=on-failure` 用于异常退出后的恢复。正常退出通常不会触发此配置的自动重启，主动执行 `systemctl stop` 也不会因此被立即拉起。停止时，程序需要正确响应 `SIGTERM`，完成资源释放；超出停止超时后，systemd 通常会强制结束仍未退出的进程。[systemd.service 官方说明](https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html)。

### 工作目录、环境变量与执行用户

`WorkingDirectory` 不会自动指定配置文件，只是设置进程的工作目录。程序若通过相对路径读取 `config/` 或写入 `logs/`，仍需要对应目录和权限。

systemd 服务不会自动获得交互式终端里的所有 shell 环境。`LD_LIBRARY_PATH` 在这里显式传入，而且这行配置不会自动追加用户终端里原来的变量值。应用需要其他路径或环境变量时，也应明确配置。

示例没有设置 `User` 和 `Group`，作为系统服务时默认以 root 身份启动。若应用不需要 root 权限，可添加实际存在的专用用户与用户组，并提前为它分配所需目录的读取、执行及日志写入权限。[systemd.exec 官方说明](https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html)。

`After=network.target` 只表示启动顺序，不保证外部数据库、API 或网络地址已经可用。若应用启动必须等待网络配置，可根据系统网络管理方式考虑 `Wants=network-online.target` 与 `After=network-online.target`；外部依赖仍应由应用做重试和健康检查。

不使用 Qt 时，可以去掉 `QT_PLUGIN_PATH`；如果也不需要随包动态库，则按实际情况调整 `LD_LIBRARY_PATH`。

## 注册并启动服务

按顺序执行：

```bash
# 检查服务文件；此命令不启动服务
sudo systemd-analyze verify /etc/systemd/system/your-application.service

# 重新加载 systemd 配置
sudo systemctl daemon-reload

# 设置开机自启
sudo systemctl enable your-application.service

# 启动服务
sudo systemctl start your-application.service

# 查看运行状态
sudo systemctl status your-application.service --no-pager
```

如果一切正常，通常会看到类似输出：

<pre class="devtrail-example-output" v-pre><samp>● your-application.service - Your Application C++ Service
     Loaded: loaded (/etc/systemd/system/your-application.service; enabled)
     Active: active (running)
   Main PID: 12345 (your-application)</samp></pre>

`enabled` 表示已设置开机自启，`active (running)` 表示当前处于运行状态，两者含义不同。对于 `Type=simple`，主进程正在运行也不代表业务初始化完成，接下来仍需验证日志、端口和实际请求。

如果修改了 `.service` 文件，执行 `daemon-reload` 后再重启服务，配置才会应用到新进程：

```bash
sudo systemctl daemon-reload
sudo systemctl restart your-application.service
```

## 查看启动失败原因

查看最近 100 条服务日志：

```bash
sudo journalctl -u your-application.service -n 100 --no-pager
```

实时查看：

```bash
sudo journalctl -u your-application.service -f
```

`StandardOutput=journal` 和 `StandardError=journal` 收集的是标准输出与标准错误。如果应用只写自己的日志文件，还需要检查 `services/logs/` 或应用配置指定的日志位置。

### 动态库找不到

如果日志继续出现：

> error while loading shared libraries: libQt5Sql.so.5: cannot open shared object file: No such file or directory

说明加载器没有成功找到该依赖。`LD_LIBRARY_PATH` 只提供搜索路径，**不会安装缺失的动态库**。

检查示例目录是否有对应文件，并在与服务相同的库路径下查看依赖解析。只对自己信任的二进制运行 `ldd`：

```bash
ls -l /opt/your-application/release/services/lib/libQt5Sql.so.5*

env LD_LIBRARY_PATH=/opt/your-application/release/services/lib \
  ldd /opt/your-application/release/services/your-application
```

输出中的 `not found` 表示仍有依赖未解析。即使 `libQt5Sql.so.5` 存在，它依赖的其他库也可能缺失。补齐库时要保持 CPU 架构、Qt 版本与 ABI 兼容，不要通过随意改名或软链接把不同版本库伪装成目标依赖。

Qt SQL 驱动插件是在运行时加载的，`ldd` 检查主程序并不能覆盖所有插件问题。如果日志变成“数据库驱动不可用”或插件加载失败，还要检查 `plugins/sqldrivers/`、驱动本身的依赖和兼容性。

### 工作目录、权限与重启过快

| 现象 | 优先检查 |
| --- | --- |
| `status=203/EXEC` | `ExecStart` 路径、执行权限、二进制格式与加载器 |
| `status=200/CHDIR` | `WorkingDirectory` 是否存在、执行用户是否有访问权限 |
| 刚启动就退出 | 是否错误使用后台模式、配置读取失败、依赖未就绪 |
| 连续重启后被限制 | 先看第一次失败的日志，修复原因后再重置失败状态 |
| 程序运行但日志文件没有生成 | 实际日志配置、相对路径与目录写入权限 |

如果触发了启动频率限制，先修复根因，再执行：

```bash
sudo systemctl reset-failed your-application.service
sudo systemctl start your-application.service
```

## 验证 C++ 服务是否监听端口

查看 systemd 识别的主进程：

```bash
sudo systemctl show -p MainPID your-application.service
```

查看监听的 TCP 端口及所属进程：

```bash
sudo ss -lntp
```

假设程序配置监听 `8080`，可精确筛选：

```bash
sudo ss -lntp 'sport = :8080'
```

核对输出中的 PID、进程名和监听地址，确认占用端口的是目标程序，而不是其他服务。如果程序只监听 `127.0.0.1`，远程客户端不能直接通过服务器 IP 访问。

如果该端口提供 HTTP 服务，还可以测试：

```bash
curl -v --connect-timeout 5 --max-time 10 http://127.0.0.1:8080/
```

实际端口、协议和请求路径以应用配置为准。如果是普通 TCP、UDP 或其他协议，不能用 HTTP 请求是否成功作为唯一判断标准；UDP 监听可用 `sudo ss -lnup` 查看。

## 日常管理命令

| 操作 | 命令 |
| --- | --- |
| 启动服务 | `sudo systemctl start your-application.service` |
| 停止服务 | `sudo systemctl stop your-application.service` |
| 重启服务 | `sudo systemctl restart your-application.service` |
| 查看状态 | `sudo systemctl status your-application.service` |
| 开机自启 | `sudo systemctl enable your-application.service` |
| 取消开机自启 | `sudo systemctl disable your-application.service` |
| 查看是否开机自启 | `systemctl is-enabled your-application.service` |
| 查看最近日志 | `sudo journalctl -u your-application.service -n 100 --no-pager` |
| 查看实时日志 | `sudo journalctl -u your-application.service -f` |
| 重新加载服务文件 | `sudo systemctl daemon-reload` |

`disable` 只取消开机自启，不会停止当前正在运行的服务；需要同时停止时，可执行 `sudo systemctl disable --now your-application.service`。
