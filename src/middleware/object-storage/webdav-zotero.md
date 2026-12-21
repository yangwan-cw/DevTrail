---
title: WebDAV 部署与 Zotero 同步
---

## 从一本英文原著说起

最近我在用 Zotero 精读《The Canterville Ghost》。读到副标题里的 *an amusing chronicle*，我在 Mac 上划出这几个词，把 `amusing` 和 `amused` 的区别写进笔记。出门后想在手机上复习，最好还能点开原书，看看这个词当时用在什么语境里。

这个需求听起来很简单。把电子书传到手机上当然也能读，但每多一本书，就得再传一次文件。更麻烦的是，在另一款阅读器里重新打开一份副本，之前的高亮和笔记也就跟原文分开了。我希望只在 Mac 上导入一次书，之后在两台设备上都能从同一条书目回到原文。

考虑到后面还会陆续加入语法教材、分级读物和扫描版 PDF，我先查了一下 Zotero 的存储额度。这里有个容易误解的地方，**免费账户的 300 MB 限额只针对 Zotero Storage 中的附件**。书目和笔记可以免费同步，不占这部分空间。按每本扫描教材 30 MB 粗算，十本就能用完附件额度。

## 为什么选择 WebDAV

以这本书为例，在 Zotero 里点一次同步，背后其实有两件事要完成。

| 手机上想看到的内容                  | 同步方式 | 本文使用的服务      |
| -------------------------- | ---- | ------------ |
| 书名、作者、分类、单词笔记和 Zotero 内置批注 | 数据同步 | Zotero 官方服务器 |
| 点开书目后读到的 EPUB 或 PDF 原文     | 文件同步 | 自建 WebDAV    |

这也解释了为什么手机上能看到书名，点进去却可能打不开原文。书目已经同步成功，附件还要从另一个地址下载。

WebDAV 是一套基于 HTTP 的文件管理协议。普通网页可以让浏览器下载文件，WebDAV 还允许客户端查询远程目录、上传和删除文件。Zotero 内置了对这个协议的支持。只要给它一个可读写的远程目录，就能让不同设备通过这个目录交换附件，无需手动整理文件名。

如果只存几本体积很小的 EPUB，官方免费空间可能已经够用。希望省去运维工作，也可以直接购买官方容量。这里选择自建，主要是为了利用现有 Linux 服务器的磁盘空间。相应地，证书续期、服务可用性和备份都要自己负责。

> **适用范围**　本文针对个人文库中的存储型附件。群组附件仍使用 Zotero Storage。通过「链接到文件」添加的附件只记录本地路径，Zotero 不会上传它们。

## 在服务器上搭建附件存储

下面以一台已有的服务器为例。Mac 和手机都访问同一个 HTTPS 地址，宿主机上的 Nginx 接收请求，再转发给 Docker 中的 WebDAV 服务。容器把文件写进宿主机目录，重建容器后附件仍然保留。

| 位置    | 示例值                              | 用途                    |
| ----- | -------------------------------- | --------------------- |
| 客户端   | `https://dav.example.com/`       | Zotero 配置的 WebDAV 根地址 |
| 宿主机   | `127.0.0.1:6065`                 | Nginx 转发请求的目标         |
| 容器    | `/data`                          | WebDAV 根目录            |
| 宿主机磁盘 | `/opt/zotero-webdav/data/zotero` | Zotero 存放同步文件的位置      |

这几个地址之间有一个容易忽略的区别。Zotero 会在根地址后追加 `zotero/`。所以磁盘上需要有这个目录，客户端却只需填写它的上一级地址。

### 第一步　准备服务器和数据目录

示例环境为 Ubuntu、Docker Compose v2 和安装在宿主机上的 Nginx。开始前，准备一个解析到服务器的域名和对应的有效证书，确保两台设备都能访问服务器的 443 端口。下文使用 `dav.example.com`，请统一换成自己的域名。

以下命令使用同一个有 Docker 权限的普通用户执行。先检查环境并创建独立目录。

```bash
docker compose version
sudo nginx -v
sudo install -d -m 750 -o "$(id -u)" -g "$(id -g)" /opt/zotero-webdav
cd /opt/zotero-webdav
mkdir -p data/zotero
printf 'DAV_UID=%s\nDAV_GID=%s\n' "$(id -u)" "$(id -g)" > .env
```

容器使用当前用户的 UID 和 GID 写入附件，这样可以直接在宿主机管理文件，无需给数据目录开放所有人的写权限。

### 第二步　创建 WebDAV 账号

这里使用 `hacdias/webdav`。为服务创建一个专用账号 `sutton`，用下面的命令交互式输入新密码。请勿复用 Zotero 账号密码。

```bash
docker run --rm -it httpd:2.4-alpine htpasswd -nBC 10 sutton
```

输出格式类似 `sutton:$2y$10$...`。复制冒号后从第一个美元符号开始的完整内容。服务端保存这段哈希，客户端登录时输入刚才设置的原始密码。

**将账号写入配置文件**

在 `/opt/zotero-webdav/config.yml` 中写入以下内容。保留 `{bcrypt}` 前缀，将示例中从第一个美元符号开始的内容全部替换成上一步复制的哈希。

```yaml
address: 0.0.0.0
port: 6065
tls: false
directory: /data
permissions: none

users:
  - username: sutton
    password: '{bcrypt}$2y$10$请替换为完整哈希'
    permissions: CRUD
```

`CRUD` 允许该账号创建、读取、更新和删除文件。这里只给 Zotero 使用独立目录，避免其他文件受到同步操作影响。外部连接由 Nginx 处理 HTTPS。

### 第三步　用 Docker Compose 启动服务

在当前目录创建 `compose.yaml`。将 6065 端口绑定到宿主机回环地址，外部设备统一通过 Nginx 访问。

```yaml
services:
  webdav:
    image: hacdias/webdav:latest
    restart: unless-stopped
    user: "${DAV_UID}:${DAV_GID}"
    ports:
      - "6065:6065"
    volumes:
      - ./config.yml:/etc/webdav/config.yml:ro
      - ./data:/data
    logging:
      driver: json-file
      options:
        max-size: "10m"
        max-file: "3"
```

启动并检查服务。

```bash
chmod 600 config.yml
docker compose config --quiet
docker compose up -d
docker compose ps
docker compose logs --tail 50 webdav
```

WebDAV 在 HTTP 基础上增加了管理远程文件的能力。例如，客户端用 `PROPFIND` 查询目录信息，用 `PUT` 上传文件。仅在浏览器中看到目录列表，还无法确认账号能写入。

```bash
curl -i -u sutton -X PROPFIND -H 'Depth: 0' \
  http://127.0.0.1:6065/zotero/
```

按提示输入 WebDAV 密码。正常情况下会收到 `207 Multi-Status`，响应正文列出目录属性。如果这里就失败，优先检查容器日志、密码哈希和挂载目录，暂时不用调整 Nginx。

### 第四步　通过 Nginx 提供 HTTPS 访问

新建 `/etc/nginx/conf.d/zotero-webdav.conf`。以下配置假设 Nginx 已加载该目录下的配置文件。

```nginx
server {
    listen 443 ssl;
    server_name dav.example.com;

    ssl_certificate     /etc/letsencrypt/live/dav.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/dav.example.com/privkey.pem;

    client_max_body_size 512m;

    location / {
        proxy_pass http://127.0.0.1:6065;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_request_buffering off;
        proxy_read_timeout 300s;
        proxy_send_timeout 300s;
    }
}
```

`client_max_body_size` 控制单次请求的大小。扫描版 PDF 可能很大，可按最大附件调整。这里由后端实现 WebDAV，Nginx 只负责转发请求，无需再启用 `dav_methods`。

```bash
sudo nginx -t && sudo systemctl reload nginx
```

至此，客户端只需要知道域名和 WebDAV 账号。服务器的 6065 端口无需对公网开放。

## 在 Mac 和手机上同步第一本书

如果已有文库，先在原设备下载全部附件，退出 Zotero，备份完整数据目录。保留旧存储中的文件，直到另一台设备能打开新旧附件。

### 配置个人文库

在 Mac 上按 `⌘ + ,` 打开设置，进入「同步」，登录 Zotero 账号。找到「文件同步」下的「我的文库」，将下拉框从 Zotero 切换为 WebDAV。

| 配置项 | 填写内容                 |
| --- | -------------------- |
| 协议  | `https`              |
| URL | `dav.example.com`    |
| 用户名 | `sutton`             |
| 密码  | 创建 WebDAV 账号时输入的原始密码 |

如果协议单独选择，URL 输入框里就不用再写 `https://`。检查界面拼出的完整路径，应当是 `https://dav.example.com/zotero/`，其中只有一层 `zotero`。

点击「验证服务器」。验证成功后回到文库，点击右上角的同步按钮。第二台设备也要登录同一 Zotero 账号，并在文件同步设置里填写同一个 WebDAV 地址和账号。

### 验证原文和笔记能否一起打开

第一次测试建议选一份两台设备都没打开过的小 PDF。这样既能排除本地缓存的影响，也可以先绕开不同客户端对 EPUB 阅读功能的支持差异。

1. **在 Mac 上导入。** 把 PDF 拖入「我的文库」，打开后高亮一句话，写一条简短的笔记，再点击同步。
2. **在手机上下载。** 同步后打开这份 PDF，找到刚才高亮的句子。只有实际看到正文，才能确认附件已经下载。
3. **回到 Mac 检查。** 在手机上给这句话补一条批注，两端分别同步，检查 Mac 能否看到新批注。

这时可以换回《The Canterville Ghost》。如果手机端支持阅读 EPUB，就可以试着从书目打开原文，回到开头那句 *an amusing chronicle*，对照自己的笔记复习。

## 同步失败时，从哪里查起

先看手机上缺了什么。如果连书名和笔记都没有，先检查两端登录的 Zotero 账号和数据同步状态。如果能看到书目，只有附件打不开，再按下面的步骤检查 WebDAV。

### 从 Mac 直接测试文件读写

打开 Mac 终端，替换域名后执行。每条命令都会提示输入 WebDAV 密码。测试文件使用随机名称，删除操作只针对本次创建的文件。

```bash
url="https://dav.example.com/zotero/test-$(uuidgen).txt"

printf 'Zotero WebDAV OK\n' | curl -fsS -u sutton -T - "$url" -w 'PUT %{http_code}\n'
curl -fsS -u sutton "$url"
curl -fsS -u sutton -X DELETE "$url" -w 'DELETE %{http_code}\n'
```

首次上传通常返回 `201`，下载应显示 `Zotero WebDAV OK`，删除通常返回 `204`。如果出现证书错误，先核对域名和证书链，保留客户端的证书校验。

### 根据响应状态定位问题

| 现象               | 优先检查                                            |
| ---------------- | ----------------------------------------------- |
| 反复出现 401         | 确认客户端输入原始密码，服务端哈希没有带上用户名，且保留了 `{bcrypt}`        |
| 能列目录，上传或删除返回 403 | 检查账号的 CRUD 权限，以及容器 UID、GID 对 `data/zotero` 的写权限 |
| 返回 404           | 查看请求路径是否重复出现 `/zotero/zotero/`，核对目录挂载           |
| 返回 405           | 对比本机与外部的 PROPFIND 请求，检查代理是否限制 WebDAV 方法         |
| 小文件成功，大文件返回 413  | 检查 Nginx 和前置代理的请求体大小上限                          |
| 返回 502           | 检查容器是否运行，以及 Nginx 所在环境能否访问上游地址                  |
| 新文件正常，旧附件打不开     | 确认旧附件在原设备能打开，检查是否为链接文件或仍只保存在原同步服务上              |

排查时可在服务器上打开两个终端，分别查看应用和代理日志，再从 Zotero 点击一次「验证服务器」。

```bash
cd /opt/zotero-webdav
docker compose logs -f --tail 50 webdav
```

```bash
sudo tail -f /var/log/nginx/access.log /var/log/nginx/error.log
```

### 容器网络与镜像版本

如果 Nginx 也在容器里，容器内的 `127.0.0.1` 指向 Nginx 自己。将两个服务接入同一个 Docker 网络，改用 `proxy_pass http://webdav:6065;`，并移除 WebDAV 的宿主机端口映射。

示例使用 `latest`。验证通过后，可以运行以下命令记录镜像摘要，将输出的完整镜像引用填回 `image`，方便日后在另一台服务器复现部署。

```bash
docker image inspect hacdias/webdav:latest --format '{{index .RepoDigests 0}}'
```

## 备份时，书和笔记都要保留

同步会传播删除操作。建议单独保留两份带历史版本的备份。

- **服务器端**备份 `data/`、`config.yml`、`compose.yaml` 和 `.env`。选择没有客户端写入的时段做快照或暂停服务后备份，副本放到另一块磁盘或另一台机器。限制备份访问权限。
- **电脑端**在 Zotero 的「设置 → 高级 → 文件和文件夹」中定位数据目录，退出 Zotero 后备份整个目录。若要保留全部附件，先让这台电脑下载完整附件。

恢复时先暂停各设备同步，在独立目录中还原备份并核对文件权限。确认能打开几份新旧附件后，再逐台恢复同步。切换存储服务期间保留原副本，直到第二台设备也通过验证。

## 参考资料

- [Zotero 官方文档：数据同步与文件同步](https://www.zotero.org/support/sync)
- [Zotero 官方文档：附件类型](https://www.zotero.org/support/attaching_files)
- [hacdias/webdav 配置与 Docker 镜像](https://github.com/hacdias/webdav)
- [Nginx 反向代理模块](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)

