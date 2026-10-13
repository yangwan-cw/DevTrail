# Docker 用户权限详解

## 为什么需要关心容器里的用户权限

默认情况下，Docker 容器以 root 用户运行。

这听起来没问题——反正是隔离的容器，root 就 root 嘛。但问题比你想象的大：

**容器里的 root 不是"假的"。** 它是 UID 0，拥有容器内的一切权限。虽然容器隔离限制了它能影响的范围，但如果挂载了宿主机目录，容器内 root 对挂载目录的文件拥有 root 级别的读写权限。你在容器里以 root 创建的文件，宿主机上一看——所有者是 root，你自己的普通用户改不了、删不了。

**安全攻击面巨大。** 如果你的容器跑了 Web 服务被攻破，攻击者拿到的是容器内的 root 权限。虽然还有一层容器隔离，但历史上容器逃逸（从容器内 root 跳到宿主机 root）的漏洞层出不穷。最佳安全实践永远是：**最小权限原则，能不用 root 就不用。**

所以理解 Docker 的用户权限机制，不是为了"知道"，而是为了实际解决文件权限冲突和安全加固这两个真实问题。

---

## 前置知识：UID、GID 和文件权限

### UID（User ID）和 GID（Group ID）

Linux 系统里，用户名只是给人看的标签。内核真正认的是 **UID（数字）**。用户名 `zhangsan` 对应 UID `1000`，用户名 `root` 对应 UID `0`。

关键概念：**UID 在容器内外是同一套数字编号。** 容器内 UID 1000 和宿主机 UID 1000 是同一个身份。用户名可以不同（容器里叫 `appuser`，宿主机叫 `zhangsan`），但只要 UID 都是 1000，文件系统层面它们是同一个人。

> 类比：UID = 身份证号。不管你在哪个城市（容器 vs 宿主机），身份证号 1000 就是 1000 这个人。用户名只是昵称，不影响内核判断。

### 文件权限

Linux 文件权限分三组：所有者（owner）、同组用户（group）、其他人（others）。每组有读（r）、写（w）、执行（x）权限。

当容器内进程以 UID 999 访问一个挂载进来的文件，而这个文件在宿主机上属于 UID 1000，内核判断的依据是：UID 999 是否有权限读写这个文件。如果文件权限是 `rw-r--r--` 且所有者 UID 1000，那 UID 999 只能读不能写——这就是权限冲突的根源。

### /etc/passwd 和 /etc/group

用户名到 UID 的映射记录在 `/etc/passwd` 文件里，组名到 GID 的映射记录在 `/etc/group` 里。容器有自己独立的这两个文件——容器里的用户名和 UID 映射，和宿主机不一定一样。

这带来一个迷惑性场景：容器内 `whoami` 显示 `appuser`，宿主机上没有 `appuser` 这个用户，但文件所有者显示为 `1000`（UID）——因为宿主机的 `/etc/passwd` 里 UID 1000 对应的是 `zhangsan`。人看名字觉得对不上，但内核看 UID 认为完全正确。

> 类比：同一个身份证号 1000，在 A 城市（容器）叫"小明"，在 B 城市（宿主机）叫"老王"。名字不一样，但内核只认身份证号。

---

## Docker 用户的默认行为

### 默认就是 root

你不指定任何用户相关的参数，容器内进程以 UID 0（root）运行。大部分官方镜像的 Dockerfile 也没有显式切换用户，所以默认就是 root。

这意味着：容器内创建的文件、对挂载目录的写操作，都以 root 身份执行。宿主机上这些文件的所有者就变成了 root。

### --user 参数

最直接的控制方式：`docker run` 时指定以哪个 UID/GID 运行。

```
docker run --user 1000:1000 nginx
```

这表示容器内进程以 UID 1000、GID 1000 运行。容器内所有操作都以这个身份执行，创建的文件也属于 UID 1000。

**这是解决文件权限冲突最常用的方法。** 你只需要让容器内的 UID 和宿主机当前用户的 UID 一致，文件权限问题就消失了。

### USER 指令

在 Dockerfile 里用 `USER` 指令指定默认用户：

```dockerfile
RUN groupadd -r appuser -g 1000 && useradd -r -g appuser -u 1000 appuser
USER 1000:1000
```

这样镜像启动时默认以 UID 1000 运行，不需要每次 `docker run` 都加 `--user`。

但有个问题：**UID 是写死在 Dockerfile 里的。** 你构建镜像时不知道运行环境上当前用户的 UID 是多少。如果宿主机用户的 UID 是 1001，镜像里写死了 1000，还是会有权限不匹配的问题。

解法：用 `--user` 参数在运行时覆盖 Dockerfile 里的 USER 指令，因为运行时你知道宿主机的 UID 是多少。

---

## 常见权限问题场景

### 场景一：挂载目录写不了

你在宿主机上以 `zhangsan`（UID 1000）操作。你启动容器挂载了 `/home/zhangsan/data`：

```
docker run -v /home/zhangsan/data:/app/data myapp
```

容器内默认以 root 运行，root 能读写一切，看起来没问题。但容器内程序往 `/app/data` 写的文件，宿主机上一看——所有者是 root。`zhangsan` 想修改这些文件？权限不够。

反过来更常见：你在 Dockerfile 里设了 `USER 999`（比如 mysql 镜像默认用 mysql 用户 UID 999），然后挂载了宿主机目录。宿主机目录属于 UID 1000，容器内 UID 999 想写——权限不够，直接报错 `Permission denied`。

**解法**：让 UID 对齐。

```
docker run --user 1000:1000 -v /home/zhangsan/data:/app/data myapp
```

容器以 UID 1000 运行，和宿主机文件所有者一致，读写都没问题。

### 场景二：绑定低端口失败

你的容器以非 root 用户运行，但程序需要绑定 80 端口。1024 以下端口需要 root 权限，非 root 用户绑定不了，报错 `Permission denied`。

解法：

用高端口映射到容器内的 8080，容器内程序绑 8080（不需要 root）。`-p 80:8080` 把宿主机 80 映射到容器 8080。

或者给二进制文件赋予绑定低端口的能力（需要 root 权限执行一次 setcap）：

```
setcap 'cap_net_bind_service=+ep' /usr/local/bin/myapp
```

### 场景三：文件所有者变成数字

容器内以 `appuser`（UID 1000）创建文件，宿主机上 `ls -l` 看到的是 `1000 1000 file.txt` 而不是用户名。这是因为宿主机的 `/etc/passwd` 里没有 UID 1000 对应的用户名，所以只显示数字。

这不影响功能——内核认的是 UID，文件能正常读写。只是看起来不直观。如果你在意显示，可以在宿主机上创建一个 UID 1000 的用户。

### 场景四：Dockerfile 里创建用户时 UID 冲突

```dockerfile
RUN useradd -u 1000 appuser
```

如果基础镜像里已经有 UID 1000 的用户（比如某些 Debian 镜像有 `systemd-coredump` 占了 1000），`useradd` 报错 UID 已存在。

解法：先检查并删除冲突用户，或者换一个没人占的 UID。

---

## 安全最佳实践

### 不以 root 运行

生产环境容器不应该以 root 运行。在 Dockerfile 末尾加 `USER` 指令，或者运行时用 `--user` 指定非 root UID。

### 用户命名空间隔离（User Namespace Remapping）

Docker 支持一个叫 user namespace remapping 的功能：容器内的 root（UID 0）映射到宿主机上的一个非特权用户（比如 UID 100000）。

这意味着：即使容器内是 root，在宿主机层面它只有 UID 100000 的权限——什么也干不了，碰不了宿主机系统文件。

配置方法：编辑 `/etc/docker/daemon.json`：

```json
{
  "userns-remap": "default"
}
```

Docker 会自动创建一个 `dockremap` 用户作为映射目标。重启 Docker 后生效。

代价：所有容器都需要重建，因为 UID 映射变了之后，已有容器里文件的 UID 都对不上了。而且挂载宿主机目录时，文件的 UID 也需要和 remap 后的 UID 对齐，更复杂了。

### --cap-drop 和 --cap-add

Linux capabilities 是把 root 权限拆成几十项细粒度能力。Docker 默认给容器一组有限的 capabilities。你可以进一步收紧：

```
docker run --cap-drop ALL --cap-add NET_BIND_SERVICE myapp
```

这表示：丢掉所有 capabilities，只保留绑定网络端口的能力。你的应用需要什么能力就加什么，其余全砍掉。

### --read-only

```
docker run --read-only myapp
```

容器的文件系统变成完全只读，任何写操作都失败。配合 `--tmpfs` 给需要的目录开一块可写的内存空间：

```
docker run --read-only --tmpfs /tmp --tmpfs /var/cache myapp
```

这样即使攻击者拿到了容器权限，也写不了任何文件（除了你明确允许的 tmpfs 目录）。

### --security-opt no-new-privileges

```
docker run --security-opt no-new-privileges myapp
```

防止容器内进程通过 `setuid` 程序提升权限。正常情况下，如果容器里有一个设置了 setuid-root 的二进制，普通用户执行它能获得 root 权限。加了 `no-new-privileges` 后这条路被堵死。

---

## 实战：构建一个安全的非 root 镜像

```dockerfile
FROM node:18-slim

# 创建用户组和用户，指定固定 UID/GID
RUN groupadd -r app -g 1001 && \
    useradd -r -g app -u 1001 -s /bin/bash app

# 创建应用目录并设置所有者
WORKDIR /app
COPY --chown=app:app . /app

# 切换到非 root 用户
USER 1001:1001

# 安装依赖（此时已经是非 root 身份）
RUN npm install --production

# 用 exec 形式确保信号正确传递
CMD ["node", "app.js"]
```

关键点：

`groupadd` 和 `useradd` 在 `USER` 指令之前执行，因为创建用户需要 root 权限。

`COPY --chown=app:app` 在拷贝文件时就设置好所有者，避免文件属于 root 导致后面非 root 用户读不了。

`USER 1001:1001` 用 UID 而不是用户名，更明确，避免跨环境的用户名解析问题。

运行时进一步加固：

```
docker run \
  --user 1001:1001 \
  --cap-drop ALL \
  --read-only \
  --tmpfs /tmp \
  --security-opt no-new-privileges \
  myapp
```

这就是一个最小权限的容器：非 root 用户、没有任何 capabilities、只读文件系统、不能提权。

---

## UID 对齐的几种方案

| 方案                | 做法                                    | 适合场景               |
| ------------------- | --------------------------------------- | ---------------------- |
| 运行时 --user       | `docker run --user $(id -u):$(id -g)`   | 临时使用、开发环境     |
| Dockerfile 固定 UID | `USER 1000:1000`                        | 固定部署环境、UID 已知 |
| 构建参数传入        | `docker build --build-arg UID=$(id -u)` | CI/CD 环境             |
| userns-remap        | daemon.json 配置                        | 高安全要求、接受复杂度 |

**开发环境最简单的做法**：运行时用 `--user $(id -u):$(id -g)` 动态指定，让你的 UID 和挂载目录的所有者一致。不需要改镜像，一行参数搞定。

**生产环境最稳妥的做法**：Dockerfile 里创建固定 UID 的用户，运行时如果 UID 不匹配再覆盖 `--user`。

---

## 常见问题与排查

### Permission denied 写不了挂载目录

原因：容器内进程的 UID 和挂载目录文件的 UID 不匹配。

排查：在宿主机执行 `ls -ln /path/to/dir` 看文件的 UID 和 GID。在容器内执行 `id` 看当前 UID。如果不一致，用 `--user` 对齐。

### 容器内程序绑端口失败 Permission denied

原因：非 root 用户绑定 1024 以下端口。

排查：检查端口号是否 < 1024。改用高端口（如 8080）或者用 setcap 赋能。

### docker exec 进去是 root 但容器以非 root 运行

原因：`docker exec` 默认以容器的默认用户（Dockerfile 里的 USER）进入。如果没设 USER 就是 root。但如果你用 `--user` 启动的容器，exec 也会以那个用户进入。

排查：`docker exec -u root container_id whoami` 可以强制以 root 进入做管理操作。

### 文件所有者显示为数字而非用户名

原因：宿主机 `/etc/passwd` 里没有容器内 UID 对应的用户名。

排查：不影响功能。如果在意显示，在宿主机创建对应用户 `useradd -u 1000 username`。

### --user 指定后程序启动失败

原因：程序需要访问某些 root 拥有的文件（如 `/etc/ssl/certs`），或者需要 root 才有的 capabilities。

排查：检查程序日志看具体什么权限不够。可能需要 `COPY --chown` 调整文件所有者，或者 `--cap-add` 补充 capabilities。

---

## 总结

Docker 用户权限的核心逻辑只有一条：**内核认 UID 不认用户名，容器内外的 UID 是同一套数字。**

围绕这条逻辑产生的所有问题和解法：

**文件权限冲突**：让容器内 UID = 宿主机文件 UID。最简方案是运行时 `--user $(id -u):$(id -g)`，生产方案是 Dockerfile 里创建固定 UID 用户。

**低端口绑定失败**：用高端口映射，或 setcap 赋能。

**安全加固**：不以 root 运行（USER 指令）、砍掉不需要的 capabilities（--cap-drop ALL）、只读文件系统（--read-only）、禁止提权（no-new-privileges）、用户命名空间隔离（userns-remap）。

理解了"UID 是跨容器和宿主机的通用身份标识"这一点，所有权限问题的排查方向就明确了：先查两边的 UID 是否一致，再看文件权限位是否允许目标 UID 读写，最后看是否有 capabilities 或端口限制。