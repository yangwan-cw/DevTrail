# Docker 挂载与数据持久化详解

## 为什么需要挂载

先理解一个核心问题：容器里的数据是"易失的"。

想象你住酒店。你在房间里放了自己的东西，但退房时——房间恢复原样，东西全没了。下次再住进来，是一个全新的空房间。

Docker 容器就是这样。容器的文件系统基于镜像层叠而成，运行时产生的所有数据（数据库文件、上传的图片、日志、配置修改）都写在容器的"可写层"里。一旦你 `docker rm` 删除容器，或者容器崩溃后被重建，这些数据就**全部消失**。

更麻烦的是，即使你不删除容器，只是 `docker stop` 再 `docker start`，数据还在；但如果你 `docker run` 重新创建了一个新容器（比如换了镜像版本），新容器和旧容器的可写层完全无关，数据不在了。

> 类比：容器 = 酒店房间。住客退房 → 房间清空 → 下一个住客进来看到的是全新空房间。你不会把贵重物品留在酒店房间——你会存进保险箱。Docker 挂载就是那个"保险箱"。

Docker 挂载解决的根本问题是：**让数据独立于容器的生命周期而存在。容器删了、重建了、换了新版本，数据依然还在。**

同时它也解决另外两个问题：把宿主机上的文件/目录"塞"进容器里使用（比如塞一份配置文件进去）；以及让多个容器共享同一份数据。

---

## 前置知识：先搞懂这些概念

### 镜像层与可写层

Docker 镜像不是一个完整的文件系统，而是由多个"层"（layer）叠加而成的。每一层对应 Dockerfile 里的一条指令（比如 `RUN apt-get install` 产生一层，`COPY` 产生另一层）。这些层是只读的。

当你 `docker run` 启动容器时，Docker 在镜像的所有只读层之上，加一个**可写层**（writable layer）。容器运行时产生的所有新文件、修改的文件，都写在这个可写层里。

关键点：这个可写层和容器是一对一绑定的。容器删了，可写层也跟着删了。这就是数据丢失的根源。

> 类比：镜像 = 酒店的标准化装修模板（所有房间一样）。可写层 = 住客入住后弄乱的房间状态。退房（删容器）= 房间恢复原样，住客弄的痕迹全没。

### 存储驱动（Storage Driver）

Docker 用存储驱动（如 overlay2、aufs、devicemapper）来管理镜像层和可写层的叠加。你不需要关心它怎么实现的，但需要知道：可写层的数据是存在宿主机某个目录下的（通常是 `/var/lib/docker/overlay2/...`），这个路径很长很深，Docker 自己管理，你不应该直接去碰它。

如果你想让数据存在一个你自己可控的地方（比如 `/data/mysql`），就需要用挂载。

### 挂载点（Mount Point）

挂载就是"把宿主机上的一个目录，映射到容器里的一个目录"。映射之后，容器内操作那个目录，实际上就是在操作宿主机上的目录。

> 类比：挂载 = 在酒店房间里开一个"保险箱通道"。你在房间里打开保险箱（容器内路径），实际取放的是地下室金库里的东西（宿主机路径）。保险箱本身不存东西，它只是一个通道入口。

---

## Docker 的三种挂载方式

Docker 提供了三种挂载方式，每种的数据来源和管理方式不同。

### bind mount（绑定挂载）：你指定路径

这是最直接的方式：你告诉 Docker"把宿主机的 `/home/zhang/data` 目录挂到容器的 `/app/data`"，Docker 就照做。

```
docker run -v /home/zhang/data:/app/data nginx
```

特点：

- 你完全控制宿主机路径，想放哪放哪
- 容器内对 `/app/data` 的读写 = 直接读写宿主机 `/home/zhang/data`
- 宿主机目录如果不存在，Docker 会自动创建（但创建的是一个空目录）
- 如果容器内目标路径已有内容，挂载会"遮盖"原有内容——原有内容不会丢失，但挂载期间你看不到了

bind mount 最适合的场景：把配置文件塞进容器、把源代码目录挂进去做开发、把日志输出到宿主机指定目录。

> 类比：bind mount = 你自己带了一个保险箱放在酒店房间里。箱子的钥匙你拿着，退房时你可以把箱子搬走。

### volume（数据卷）：Docker 管理

volume 是 Docker 原生的数据管理方式。你只给 volume 起个名字，Docker 负责在宿主机上创建和管理实际存储位置（在 `/var/lib/docker/volumes/` 下）。

```
docker run -v mydata:/app/data nginx
```

这里 `mydata` 是 volume 的名字。Docker 在宿主机创建 `/var/lib/docker/volumes/mydata/_data` 目录，然后挂载到容器的 `/app/data`。

特点：

- 你不需要关心宿主机上的具体路径，Docker 全自动管理
- 可以用 `docker volume ls` 列出所有 volume，`docker volume inspect mydata` 查看详情
- 可以用 `docker volume rm mydata` 删除（但 Docker 不会在删容器时自动删 volume，需要你手动清理或用 `docker volume prune`）
- 跨平台兼容性更好（Windows、Linux 上行为一致）
- 可以被多个容器同时挂载，实现数据共享
- 支持 volume driver（比如挂载 NFS、云存储等远程存储）

volume 最适合的场景：数据库数据持久化、应用运行时产生的数据、不需要关心存在宿主机哪里的场景。

> 类比：volume = 酒店提供的保险箱服务。你不用管保险箱放在哪里，前台帮你管。你只需要一个箱子编号，退房后箱子还在，下次住进来还能用。

### tmpfs mount：内存挂载

tmpfs 是把数据存在宿主机的**内存（RAM）**里，而不是磁盘上。

```
docker run --tmpfs /app/cache nginx
```

特点：

- 数据存在内存里，读写速度极快
- 容器停止后数据立刻消失（内存是易失的）
- 不写磁盘，不占磁盘空间
- 不能在容器之间共享

tmpfs 最适合的场景：临时缓存、敏感信息（不想写磁盘被持久化）、需要极速读写的临时数据。

> 类比：tmpfs = 把东西放在脑子里记着。速度最快，但人一走（容器停），记忆就没了。

---

## 三种挂载方式的对比

| 特性           | bind mount                 | volume                   | tmpfs              |
| -------------- | -------------------------- | ------------------------ | ------------------ |
| 数据存放位置   | 你指定的宿主机路径         | Docker 管理的宿主机路径  | 宿主机内存         |
| 路径控制权     | 你                         | Docker                   | 操作系统           |
| 持久性         | 宿主机在就一直在           | 删 volume 才没           | 容器停就没了       |
| 跨平台一致性   | 差（路径格式不同系统不同） | 好                       | 好                 |
| 适合场景       | 配置文件、开发代码、日志   | 数据库、应用数据         | 临时缓存、敏感信息 |
| 共享给其他容器 | 可以但需要手动约定路径     | 天然支持                 | 不支持             |
| 备份           | 直接备份宿主机目录         | `docker volume` 命令管理 | 不需要（临时数据） |

---

## -v 和 --mount：两种写参数的方式

Docker 提供了两种语法来指定挂载。

### -v / --volume（老语法，简洁）

```
docker run -v /宿主机路径:/容器内路径:选项 nginx
docker run -v 卷名:/容器内路径:选项 nginx
```

三段式，用冒号分隔。选项可省略，常见的有 `ro`（只读）。

示例：

```
docker run -v /home/zhang/config:/etc/nginx/nginx.conf:ro nginx
```

这表示把宿主机的 `/home/zhang/config` 挂到容器的 `/etc/nginx/nginx.conf`，并且容器内只读。

### --mount（新语法，更清晰）

```
docker run --mount type=bind,source=/宿主机路径,target=/容器内路径,readonly nginx
docker run --mount type=volume,source=卷名,target=/容器内路径 nginx
docker run --mount type=tmpfs,target=/容器内路径 nginx
```

`--mount` 用键值对，每个参数一目了然，不容易出错。

两种语法功能一样，`-v` 更简短（适合日常快速使用），`--mount` 更清晰（适合写脚本和文档，减少歧义）。

---

## 只读挂载

默认情况下，挂载是可读可写的。但有时候你只想让容器读取数据，不允许修改——比如挂载一个配置文件，你不希望容器里某个意外操作把它改坏了。

```
docker run -v /home/zhang/nginx.conf:/etc/nginx/nginx.conf:ro nginx
docker run --mount type=bind,source=/home/zhang/nginx.conf,target=/etc/nginx/nginx.conf,readonly nginx
```

加了 `ro` 或 `readonly`，容器内对这个路径只能读不能写。注意：这只限制容器内，宿主机上仍然可以正常修改。

> 类比：只读挂载 = 给保险箱装了单向玻璃。容器只能看不能动，宿主机该改还能改。

---

## 挂载时的"遮盖"现象

这是新手最容易踩坑的地方。

假设你的镜像里 `/app/config` 目录已经有一个 `default.yaml` 文件。现在你用 bind mount 把宿主机的 `/home/zhang/config` 挂到 `/app/config`：

```
docker run -v /home/zhang/config:/app/config myapp
```

如果 `/home/zhang/config` 是一个空目录，那么容器里看到的 `/app/config` 也是空的——原有的 `default.yaml` 被"遮盖"了。

原因：挂载发生在文件系统层面。挂载点就像一个"覆盖层"，把容器内原有路径的内容盖住了。原有内容还在镜像层里没丢，但只要挂载存在，你就看不到也访问不到它。取消挂载后，原有内容就恢复可见。

应对方法：

- 如果你要用镜像自带的默认配置，就别挂载那个路径
- 如果你挂载一个目录进去，确保宿主机目录里已经有你需要的内容
- 如果只想挂载单个文件而不是目录，挂载具体文件路径：`-v /home/zhang/app.yaml:/app/config/app.yaml`（这样只遮盖那一个文件，目录下其他文件不受影响）

> 类比：挂载遮盖 = 往桌面上铺了一块新桌布。旧桌布上的东西还在下面，但只要新桌布铺着，你就只看到新桌布上的内容。撤掉新桌布（取消挂载），原来的东西就回来了。

---

## 子路径挂载（subPath）：只挂一个子目录

有时候你有一个大目录，但只想把其中某一个子目录挂进容器。

Kubernetes 里有 subPath 概念，Docker 原生没有直接的 subPath 参数，但你可以直接指定子路径：

```
docker run -v /home/zhang/data/mysql:/var/lib/mysql mysql
```

这里 `/home/zhang/data/mysql` 就是 `/home/zhang/data` 下的 `mysql` 子目录。你挂哪个层级，容器里看到的就是哪个层级的内容。

如果你需要更精细的"只挂一个文件到一个目录里的某个文件名"的效果，直接指定文件路径就行：

```
docker run -v /home/zhang/configs/app.yaml:/app/config/app.yaml myapp
```

这样容器里 `/app/config/` 目录下原有的其他文件不受影响，只有 `app.yaml` 被替换成宿主机上的版本。

---

## 多容器共享数据

挂载的一个核心价值是让多个容器访问同一份数据。

### 通过共享 volume

创建一个命名 volume，然后让多个容器都挂载它：

```
docker volume create shared_data
docker run -d --name app1 -v shared_data:/data myapp
docker run -d --name app2 -v shared_data:/data myapp
```

app1 和 app2 都能在 `/data` 里读写同一份数据。适合多容器共享配置、共享上传目录等场景。

### 通过共享 bind mount

多个容器挂载同一个宿主机目录：

```
docker run -d --name app1 -v /home/zhang/shared:/data myapp
docker run -d --name app2 -v /home/zhang/shared:/data myapp
```

效果一样，但路径由你控制。

> 注意：多容器同时读写同一个文件时，存在并发问题。Docker 挂载本身不提供文件锁机制，需要在应用层面处理并发。

---

## 实战场景

### 数据库数据持久化

MySQL 容器重启后数据不能丢。用 volume 持久化 `/var/lib/mysql`：

```
docker run -d --name mysql -v mysql_data:/var/lib/mysql -e MYSQL_ROOT_PASSWORD=secret mysql:8
```

这样即使容器被删了重建，只要 volume `mysql_data` 还在，数据库数据就还在。

### 开发环境热重载

开发时把源代码目录挂进容器，代码修改后容器内立刻生效：

```
docker run -d --name dev -v /home/zhang/project:/app -p 3000:3000 node:18
```

你在宿主机改代码，容器里 nodemon 检测到变化自动重启。不需要每次改代码都重新构建镜像。

### 配置文件注入

把宿主机的配置文件挂进容器，不用改镜像就能改配置：

```
docker run -d --name nginx -v /home/zhang/nginx.conf:/etc/nginx/nginx.conf:ro -p 80:80 nginx
```

改配置只需要改宿主机上的文件，然后 `docker exec nginx nginx -s reload` 重新加载即可。

### 日志收集

把容器的日志输出目录挂到宿主机，方便统一收集：

```
docker run -d --name app -v /home/zhang/logs/app:/var/log/myapp myapp
```

日志直接写到宿主机 `/home/zhang/logs/app`，可以用宿主机的日志收集工具统一处理。

---

## 数据的备份与迁移

### 备份 volume

volume 的实际数据在 `/var/lib/docker/volumes/卷名/_data` 下。但直接复制这个目录不是推荐做法。正确方式是启动一个临时容器挂载 volume，然后把数据打包：

```
docker run --rm -v mysql_data:/data -v /home/zhang/backup:/backup alpine tar czf /backup/mysql_data.tar.gz -C /data .
```

这会创建一个 `/home/zhang/backup/mysql_data.tar.gz` 备份文件。

### 恢复 volume

反向操作，把备份解压到一个新的 volume：

```
docker volume create mysql_data_new
docker run --rm -v mysql_data_new:/data -v /home/zhang/backup:/backup alpine tar xzf /backup/mysql_data.tar.gz -C /data
```

### 迁移 bind mount 数据

bind mount 的数据就在你指定的宿主机目录里，直接 `cp` 或 `rsync` 到新位置即可。这是 bind mount 在备份迁移上的优势——数据位置你完全掌控。

---

## 常见问题与排查

### 挂载后容器内看到的是空目录

原因：宿主机目录是空的，挂载后"遮盖"了容器原有内容。

解决：确保宿主机目录里有你需要的内容；或者如果只是想用镜像自带默认文件，就别挂载那个目录。

### 挂载后容器内文件权限不对

原因：容器内运行程序的用户 UID 和宿主机文件的所有者 UID 不一致。比如宿主机文件属于 UID 1000 的用户，但容器内程序以 UID 999（mysql 用户）运行，可能没权限读写。

解决：调整宿主机目录的权限和所有者，或者让容器以正确 UID 运行。

### bind mount 路径必须用绝对路径

`-v` 的宿主机路径如果是相对路径，Docker 会报错或当作 volume 名处理。必须用绝对路径：`-v /home/zhang/data:/app/data`，不能 `-v ./data:/app/data`（新版 Docker 支持相对路径但行为可能不直观，建议始终用绝对路径）。

### volume 不会被 docker rm 自动清理

`docker rm` 删容器时，容器挂载的 volume 不会被删除。这是设计如此——为了保护数据。但如果你有大量无用的 dangling volume，可以用：

```
docker volume prune
```

清理所有未被任何容器引用的 volume。**执行前务必确认没有重要数据在里面。**

### 挂载单个文件时文件可能变成目录

如果宿主机上文件还不存在，Docker 会把它当成目录创建。比如：

```
docker run -v /home/zhang/app.conf:/app/config/app.conf myapp
```

如果 `/home/zhang/app.conf` 不存在，Docker 会创建一个名叫 `app.conf` 的**目录**而非文件。容器内程序期望读到文件却遇到了目录，报错。

解决：先在宿主机上创建好文件（哪怕只是空的），再挂载。

---

## 最佳实践总结

**选择挂载方式的原则：**

需要持久化数据库或应用数据 → 用 **volume**（Docker 管理，跨平台一致，可备份迁移）

需要注入配置文件 / 挂载源代码 / 输出日志到指定路径 → 用 **bind mount**（你控制路径，直观明了）

需要临时高速缓存 / 存敏感信息 → 用 **tmpfs**（内存存储，停了就没了）

**通用原则：**

能挂载就挂载——别让重要数据只存在容器的可写层里。容器随时可能被删。

配置文件用只读挂载（`ro`），防止容器内意外修改。

生产环境的数据库数据用命名 volume，别用匿名 volume（匿名 volume 的名字是一串随机哈希，不好管理）。

多容器共享数据时注意并发，应用层面需要处理文件锁。

定期备份重要 volume，别等到数据丢了才想起来。

---

## 总结：Docker 挂载到底解决了什么问题

Docker 挂载解决的核心问题是：

**让数据独立于容器的生命周期，同时提供灵活的数据注入和共享机制。**

具体来说：

**bind mount** 解决了"我要把宿主机上特定路径的文件/目录直接给容器用"的问题。你完全控制路径，适合配置注入、开发挂载、日志管理。

**volume** 解决了"我要持久化容器产生的数据，但不想管存在宿主机哪里"的问题。Docker 全自动管理，适合数据库、应用数据，是生产环境持久化的首选。

**tmpfs** 解决了"我需要临时高速存储，不需要持久化"的问题。数据在内存里，速度极快但容器停了就没。

只读挂载解决了"只让容器读不让写"的问题。遮盖现象是挂载的固有行为，理解了它就不会在"挂载后原有文件不见了"这个问题上困惑。

数据备份和迁移是挂载的延伸价值——因为数据在容器之外，所以可以安全地备份、迁移、恢复，不受容器创建和销毁的影响。

Docker 挂载的精妙之处在于：它把 Linux 的 mount 机制封装成了一条简洁的 `-v` 参数。你不需要手动 mount、不需要改 fstab、不需要管文件系统细节——Docker 全自动帮你做。但当你需要理解"为什么文件不见了"或者"数据存哪了"时，回到 mount 机制去看，一切都有迹可循。