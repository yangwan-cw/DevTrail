---
title: Jenkins Linux 安装指南
icon: workflow
---

# Linux: Jenkins 环境安装

> 适用系统：Ubuntu 22.04 LTS，通过 **WAR 包** 方式安装，不依赖 apt / Docker。
> 工作目录：`/opt/app/jenkins`
> Java 目录：`/opt/app/jenkins/java`（systemd 默认使用该目录下的 `bin/java`）
> 如果你的 `/opt/app/jenkins/java/bin/java -version` 正常输出，可以直接跳过「第一步：安装 Java」。

## 第一步：安装 Java

Jenkins 对 Java 版本有严格要求。最新 Jenkins 最新 LTS（2.479.1 起）支持的 Java 为：**Java 17 / 21 / 25**。

推荐安装 **Java 21**（LTS，当前推荐版本）：

```bash
sudo apt update
sudo apt install -y fontconfig openjdk-21-jre
```

验证：

```bash
java -version
```

:::: tip
不想用 apt 安装 Java，可从 [Adoptium](https://adoptium.net/zh-CN/temurin/releases/) 下载对应版本的 JDK 压缩包手动解压，配置 `JAVA_HOME` 即可。
:::

## 第二步：创建工作目录并下载 WAR 包

```bash
sudo mkdir -p /opt/app/jenkins
```

下载 **Jenkins 最新 LTS**（与 Java 17/21/25 兼容）：

```bash
sudo wget -O /opt/app/jenkins/jenkins.war \
  https://get.jenkins.io/war-stable/latest/jenkins.war
```

> 国内镜像：
> `https://mirrors.tuna.tsinghua.edu.cn/jenkins/war-stable/latest/jenkins.war`

## 第三步：创建 jenkins 系统用户

```bash
sudo useradd -m -d /opt/app/jenkins -s /bin/false jenkins
sudo chown -R jenkins:jenkins /opt/app/jenkins
```

## 第四步：配置 systemd 服务

创建服务文件：

```bash
sudo tee /etc/systemd/system/jenkins.service > /dev/null <<'EOF'
[Unit]
Description=Jenkins CI Server
After=network.target

[Service]
Type=simple
User=jenkins
Environment="JENKINS_HOME=/opt/app/jenkins"
Environment="JAVA_HOME=/opt/app/jenkins/java"
ExecStart=/opt/app/jenkins/java/bin/java -jar /opt/app/jenkins/jenkins.war --httpPort=14808
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF
```

重新加载并启动：

```bash
sudo systemctl daemon-reload
sudo systemctl enable jenkins
sudo systemctl start jenkins
```

查看状态：

```bash
sudo systemctl status jenkins
```

查看启动日志（含初始密码）：

```bash
sudo journalctl -u jenkins.service -f
```

## 第五步：开放防火墙端口

```bash
sudo ufw allow 8080
sudo ufw reload
```

## 第六步：初始化配置

浏览器访问：

`http://<服务器IP>:8080`

获取初始管理员密码：

```bash
sudo cat /opt/app/jenkins/secrets/initialAdminPassword
```

将密码粘贴到页面，按提示完成：

1. 安装推荐插件（Install suggested plugins）
2. 创建管理员账号
3. 配置 Jenkins URL

---

## 常用管理命令

```bash
# 启动
sudo systemctl start jenkins

# 停止
sudo systemctl stop jenkins

# 重启
sudo systemctl restart jenkins

# 实时查看日志
sudo journalctl -u jenkins.service -f
```

## 修改端口

编辑 systemd 服务文件：

```bash
sudo systemctl edit jenkins
```

添加以下内容（以 9090 为例）：

```ini
[Service]
ExecStart=
ExecStart=/opt/app/jenkins/java/bin/java -jar /opt/app/jenkins/jenkins.war --httpPort=9090
```

保存后重启：

```bash
sudo systemctl restart jenkins
```

## 升级 Jenkins

只需替换 WAR 包再重启，数据目录 `/opt/app/jenkins` 不受影响：

```bash
sudo systemctl stop jenkins
sudo wget -O /opt/app/jenkins/jenkins.war \
  https://get.jenkins.io/war-stable/latest/jenkins.war
sudo systemctl start jenkins
```

## 卸载

```bash
sudo systemctl stop jenkins
sudo systemctl disable jenkins
sudo rm /etc/systemd/system/jenkins.service
sudo rm -rf /opt/app/jenkins
sudo userdel -r jenkins
sudo systemctl daemon-reload
```


## 常见问题

### 安装推荐插件失败 / 速度极慢

**原因：** Jenkins 默认插件更新源 `https://updates.jenkins.io` 托管在境外，国内访问极慢甚至超时。

**解决方案：在安装插件前先替换为国内镜像源**

**方式一：修改配置文件（推荐，在安装插件前操作）**

Jenkins 启动后会生成更新源配置文件，先停止服务修改再重启：

```bash
sudo systemctl stop jenkins

# 替换为清华大学镜像源
sudo sed -i 's|https://updates.jenkins.io/update-center.json|https://mirrors.tuna.tsinghua.edu.cn/jenkins/updates/update-center.json|g' \
  /opt/app/jenkins/hudson.model.UpdateCenter.xml

sudo systemctl start jenkins
```

刷新浏览器后重新进入初始化向导安装插件。

**方式二：在管理界面修改**

如果已经进入 Jenkins，依次点击：

`Manage Jenkins` → `Plugins` → `Advanced settings` → `Update Site`

将 URL 改为：

`https://mirrors.tuna.tsinghua.edu.cn/jenkins/updates/update-center.json`

点击 `Submit` 后，回到插件页面点击 `Check now` 刷新插件列表，再重新安装。

**可用的国内镜像源：**

| 镜像 | 地址 |
| --- | --- |
| 清华大学 | `https://mirrors.tuna.tsinghua.edu.cn/jenkins/updates/update-center.json` |
| 腾讯云 | `https://mirrors.cloud.tencent.com/jenkins/updates/update-center.json` |

---

### 使用 mise 安装 Java 时如何配置 systemd 服务

mise 安装的 Java 不在 `/usr/bin/java`，systemd 服务需要指定实际路径。

**① 查询 mise 安装的 Java 路径**

```bash
mise which java
# 输出示例：/root/.local/share/mise/installs/java/21.0.2/bin/java
```

**② 覆盖 systemd 服务的启动命令**

```bash
sudo systemctl edit jenkins
```

填入以下内容（路径替换为你的实际路径）：

```ini
[Service]
Environment="JAVA_HOME=/opt/app/jenkins/java"
ExecStart=
ExecStart=/opt/app/jenkins/java/bin/java -jar /opt/app/jenkins/jenkins.war --httpPort=8080
```

::: warning
`ExecStart=` 空值那行不能省略，用于清除原有启动命令再重新赋值，否则 systemd 会报 `ExecStart 重复定义` 错误。
:::

**③ 重新加载并重启**

```bash
sudo systemctl daemon-reload
sudo systemctl restart jenkins
```

---

### Permission denied：无法执行 mise 安装的 Java

**报错信息：**

<pre class="devtrail-example-output" v-pre><samp>jenkins.service: Failed at step EXEC spawning
/root/.local/share/mise/installs/java/21.0.2/bin/java: Permission denied</samp></pre>

**原因：** mise 将 Java 安装在 `/root/.local/` 下，该目录仅 root 可访问。而 jenkins 服务以 `jenkins` 用户身份运行，没有权限执行该路径下的二进制文件。

**解决方案：将 Java 软链接到系统全局路径**

```bash
sudo ln -sf /root/.local/share/mise/installs/java/21.0.2/bin/java /usr/local/bin/java
```

验证软链接：

```bash
/usr/local/bin/java -version
```

然后更新 systemd 服务，改用软链接路径：

```bash
sudo systemctl edit jenkins
```

填入以下内容：

```ini
[Service]
Environment="JAVA_HOME=/opt/app/jenkins/java"
ExecStart=
ExecStart=/usr/local/bin/java -jar /opt/app/jenkins/jenkins.war --httpPort=8080
```

重新加载并重启：

```bash
sudo systemctl daemon-reload
sudo systemctl restart jenkins
```

---

### status=203/EXEC：软链接仍然 Permission denied

**报错信息：**

<pre class="devtrail-example-output" v-pre><samp>Process: ExecStart=/usr/local/bin/java ... (code=exited, status=203/EXEC)</samp></pre>

**原因：** 软链接本身创建成功，但 `jenkins` 用户跟随软链接时仍需穿越 `/root/` 目录。`/root` 默认权限为 `700`（仅 root 可进入），软链接无法绕过目录权限，因此依然报错。

**解决方案：将 JDK 复制到 jenkins 用户可访问的路径**

```bash
# 复制 JDK 到 /opt/app/jenkins/java/
sudo cp -r /root/.local/share/mise/installs/java/21.0.2/* /opt/app/jenkins/java/
sudo chmod -R a+rX /opt/app/jenkins/java/
```

更新软链接指向新位置：

```bash
sudo ln -sf /opt/app/jenkins/java/bin/java /usr/local/bin/java
```

验证 jenkins 用户是否能正常执行：

```bash
sudo -u jenkins /usr/local/bin/java -version
```

更新 systemd 服务：

```bash
sudo systemctl edit jenkins
```

```ini
[Service]
Environment="JAVA_HOME=/opt/app/jenkins/java"
ExecStart=
ExecStart=/usr/local/bin/java -jar /opt/app/jenkins/jenkins.war --httpPort=14808
```

```bash
sudo systemctl daemon-reload
sudo systemctl restart jenkins
```
