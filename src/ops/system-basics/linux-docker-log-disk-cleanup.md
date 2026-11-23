---
title: 记录一次 docker 日志占用大量磁盘问题
icon: hard-drive
---

# Linux 机器磁盘清理

最近遇到了一个磁盘占满的情况，为了记录现场使用的方式，我写了这份文档记录。



## 万能的 df -h

此命令用于快速查看磁盘的整体使用情况。

```bash
df -h
```

常见输出示例：

<pre class="devtrail-example-output" v-pre><samp>Filesystem      Size  Used Avail Use% Mounted on
/dev/sda1        50G   48G  2.0G  96% /
tmpfs           2.0G     0  2.0G   0% /dev/shm
/dev/sdb1       200G  120G   80G  60% /data</samp></pre>

重点关注这几个字段：

|    字段    |     含义     |
| :--------: | :----------: |
| Filesystem |   磁盘分区   |
|    Size    |    总容量    |
|    Used    |  已使用容量  |
|   Avail    | 剩余可用容量 |
|    Use%    |    使用率    |
| Mounted on |   挂载目录   |

一般我们最关心的是 `Use%` 和 `Mounted on`。

例如：

<pre class="devtrail-example-output" v-pre><samp>/dev/sda1  50G  48G  2.0G  96% /</samp></pre>

表示根目录 `/` 所在磁盘已经使用了 96%，基本快满了。

如果发现 `/`、`/data`、`/home` 这类目录使用率很高，就需要继续排查具体是哪个目录占用了空间。

## 查看当前目录下谁占空间

进入磁盘占用高的目录，例如根目录：

```
cd /
```

然后执行：

```
du -h --max-depth=1
```

这个命令会查看当前目录下一层目录的大小。

也可以按大小排序：

```
du -h --max-depth=1 | sort -hr
```

示例：

<pre class="devtrail-example-output" v-pre><samp>20G     ./var
12G     ./home
8G      ./opt
2G      ./usr</samp></pre>

这说明 `/var` 占用最大，接下来继续进入 `/var` 排查：

```
cd /var
du -h --max-depth=1 | sort -hr
```

就这样一层一层往下找，直到找到真正占用空间的大目录或大文件。

## 查找大文件

如果想直接查找大文件，可以使用：

```
find / -type f -size +500M 2>/dev/null
```

表示从根目录 `/` 开始，查找大于 `500M` 的文件。

也可以查找大于 `1G` 的文件：

```
find / -type f -size +1G 2>/dev/null
```

如果想带上文件大小一起看，可以使用：

```
find / -type f -size +1G -exec ls -lh {} \; 2>/dev/null
```

重点看这些文件是不是日志、临时文件、压缩包、旧备份文件等。



# 清理 Docker

### 先看 Docker 整体占用

```
docker system df
```



### 查 Docker 目录总占用

通常 Docker 数据目录在：

`/var/lib/docker`

查看占用：

```
du -sh /var/lib/docker
```

查看下面哪个目录大：

```
du -h --max-depth=1 /var/lib/docker | sort -hr
```

## 查容器日志文件占用

Docker 默认日志一般在：

`/var/lib/docker/containers`

查所有容器日志大小：

```
find /var/lib/docker/containers -name "*-json.log" -exec ls -lh {} \;
```

按大小排序：

```
find /var/lib/docker/containers -name "*-json.log" -exec du -h {} \; | sort -hr | head -20
```

这个最常用。

------

## 找到日志属于哪个容器

日志路径一般长这样：

`/var/lib/docker/containers/容器ID/容器ID-json.log`

拿到前面的容器 ID，比如：

`abc123...`

查看容器名：

```
docker ps -a --no-trunc | grep abc123
```

或者：

```
docker inspect --format='{{.Name}}' abc123
```

------

## 一条命令看容器名 + 日志大小

这个比较舒服：

```
for f in /var/lib/docker/containers/*/*-json.log; do
  id=$(basename "$(dirname "$f")")
  name=$(docker inspect --format='{{.Name}}' "$id" 2>/dev/null | sed 's#^/##')
  size=$(du -h "$f" | awk '{print $1}')
  echo "$size  $name  $f"
done | sort -hr | head -20
```

## 清理 Docker 容器日志

找到体积较大的 `*-json.log` 文件后，不建议直接删除文件，因为 Docker 进程可能仍然持有这个文件句柄。

更稳妥的方式是将日志文件内容清空，但保留文件本身。

### 清空指定容器日志

先找到日志文件：

`/var/lib/docker/containers/容器ID/容器ID-json.log`

然后执行：

```
truncate -s 0 /var/lib/docker/containers/容器ID/容器ID-json.log
```

例如：

```
truncate -s 0 /var/lib/docker/containers/abc123/abc123-json.log
```

执行后可以再次查看：

```
du -h /var/lib/docker/containers/abc123/abc123-json.log
```

日志文件大小会变成接近 `0`。

## 只清理大于指定大小的日志

例如，只清理大于 `1G` 的容器日志：

```
find /var/lib/docker/containers \
  -name "*-json.log" \
  -type f \
  -size +1G \
  -exec truncate -s 0 {} \;
```

## 清空所有容器日志

紧急情况下，如果确认所有容器日志都可以清理，可以执行：

```
find /var/lib/docker/containers -name "*-json.log" -exec truncate -s 0 {} \;
```

清理前建议先查看日志大小：

```
find /var/lib/docker/containers -name "*-json.log" -exec du -h {} \; | sort -hr
```

然后再决定是否全部清空。

注意：

> 该命令会清空所有容器现有日志，历史日志将无法恢复。