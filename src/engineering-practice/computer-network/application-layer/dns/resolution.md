---
title: " DNS 的全球接力——分布式域名解析"
article: false
---

# DNS 的全球接力——分布式域名解析

## 前言

在前面的章节中，我们已经了解了浏览器如何调用 DNS 解析器，以及解析器如何通过操作系统的网络协议栈向 DNS 服务器发送查询消息。

但是，当 DNS 服务器收到查询消息之后，它是如何处理这些消息的呢？

互联网上存在大量的域名，难道一台 DNS 服务器需要保存所有域名及其对应的 IP 地址吗？

实际上，DNS 采用了一种分布式、层次化的体系结构。全球大量的 DNS 服务器通过相互协作，共同完成域名解析工作。

接下来，我们将从一条 DNS 查询消息开始，逐步了解整个 DNS 系统的工作原理。

## DNS 服务器的基本工作

DNS 服务器的基本工作是接收客户端发送的 DNS 查询消息，根据查询内容查找对应的资源记录，并将查询结果封装成 DNS 响应消息返回给客户端。

```mermaid
flowchart LR
    A["DNS 客户端"]
    B["DNS 服务器"]
    C[("DNS 资源记录")]

    A -->|"DNS 查询消息"| B
    B -->|"查找记录"| C
    C -->|"查询结果"| B
    B -->|"DNS 响应消息"| A
```

当然，如果当前 DNS 服务器没有对应的记录，它也可能需要借助其他 DNS 服务器完成查询。这部分内容将在后续章节中详细介绍。

## DNS 查询内容

DNS 查询消息中的 Question（问题区）主要包含三个字段：

| 字段 | 英文名称 | 作用 |
| --- | --- | --- |
| 域名 | QNAME（Query Name） | 指定需要查询的域名 |
| 查询类别 | QCLASS（Query Class） | 指定查询所属的类别 |
| 查询类型 | QTYPE（Query Type） | 指定需要查询哪种资源记录 |

例如，我们需要查询 `www.example.com` 对应的 IPv4 地址，其查询内容可以表示为：

```text
QNAME:  www.example.com.
QCLASS: IN
QTYPE:  A
```

```mermaid
flowchart TD
    A["DNS 查询问题"]

    A --> B["QNAME"]
    A --> C["QCLASS"]
    A --> D["QTYPE"]

    B --> E["www.example.com."]
    C --> F["IN"]
    D --> G["A"]

    E --> H["查询哪个域名"]
    F --> I["查询所属类别"]
    G --> J["查询哪种记录"]
```

这三个字段共同描述了客户端的查询需求。

### QNAME（域名）

QNAME 用于指定客户端需要查询的域名。

例如：

- `www.example.com`：网站使用的域名。
- `mail.example.com`：可能用于邮件服务器的域名。
- `example.com`：可以用于查询邮件交换记录、名称服务器记录等。

需要注意的是，DNS 并不关心客户端使用这些域名做什么，它只负责根据域名和查询条件查找相应的资源记录。

### QCLASS（查询类别）

在 DNS 最初的设计中，设计者考虑到了 DNS 在不同网络环境中的使用，因此引入了 Class 字段，用于区分不同的资源记录类别。

常见的类别包括：

| 类别 | 数值 | 全称 | 说明 |
| --- | --- | --- | --- |
| IN | 1 | Internet | 互联网类别，最常用 |
| CH | 3 | Chaos | 历史网络类别，也用于部分 DNS 服务信息查询 |
| HS | 4 | Hesiod | 历史命名服务类别 |

在日常的互联网域名解析中，绝大多数查询使用的都是 `IN`。

因此，在现阶段的学习中，我们可以暂时将 QCLASS 理解为固定使用 `IN`，不需要深入研究其他类别。

### QTYPE（查询类型）

DNS 并不仅仅用于查询域名对应的 IP 地址，它还可以保存和查询其他类型的信息。

QTYPE 用于告诉 DNS 服务器，客户端希望查询哪种类型的资源记录。

| 记录类型 | 数值 | 作用 |
| --- | --- | --- |
| A | 1 | 查询域名对应的 IPv4 地址 |
| AAAA | 28 | 查询域名对应的 IPv6 地址 |
| CNAME | 5 | 查询域名对应的规范名称 |
| MX | 15 | 查询负责接收该域邮件的邮件服务器 |
| NS | 2 | 查询负责该域的权威名称服务器 |
| TXT | 16 | 查询文本记录 |
| PTR | 12 | 常用于根据 IP 地址反向查询域名 |
| SOA | 6 | 查询 DNS 区域的管理信息 |
| SRV | 33 | 查询指定服务的主机、端口等信息 |

即使查询的是同一个域名，只要 QTYPE 不同，DNS 服务器返回的内容也可能不同。

```mermaid
flowchart TD
    A["example.com"]

    A --> B["A 记录"]
    A --> C["AAAA 记录"]
    A --> D["MX 记录"]
    A --> E["NS 记录"]
    A --> F["TXT 记录"]

    B --> G["IPv4 地址"]
    C --> H["IPv6 地址"]
    D --> I["邮件服务器"]
    E --> J["权威名称服务器"]
    F --> K["文本信息"]
```

## DNS 资源记录（Resource Record）

DNS 服务器中保存的域名相关信息，称为资源记录（Resource Record，简称 RR）。

一条资源记录主要包含以下信息：

| 字段 | 说明 |
| --- | --- |
| NAME | 资源记录所属的域名 |
| TYPE | 资源记录类型 |
| CLASS | 资源记录类别 |
| TTL | 资源记录允许被缓存的时间，单位为秒 |
| RDLENGTH | 资源数据的长度 |
| RDATA | 资源记录的具体数据 |

例如，一条 A 记录可以使用以下文本形式表示：

```text
www.example.com.  300  IN  A  192.0.2.10
```

其含义如下：

| 字段 | 值 |
| --- | --- |
| NAME | www.example.com. |
| TTL | 300 秒 |
| CLASS | IN |
| TYPE | A |
| RDATA | 192.0.2.10 |

当 DNS 服务器收到以下查询时：

```text
QNAME:  www.example.com.
QCLASS: IN
QTYPE:  A
```

如果服务器拥有匹配的资源记录，就可以将相应的记录作为查询结果返回给客户端。

## 实践：使用 dig 查看 DNS 查询结果

在 Ubuntu 中，可以通过安装 dnsutils 软件包获取 dig 命令。

```bash
sudo apt update
sudo apt install -y dnsutils
```

查询域名对应的 IPv4 地址：

```bash
dig example.com A
```

查询 IPv6 地址：

```bash
dig example.com AAAA
```

查询邮件服务器：

```bash
dig example.com MX
```

查询权威名称服务器：

```bash
dig example.com NS
```

指定 DNS 服务器进行查询：

```bash
dig @8.8.8.8 example.com A
```

dig 的输出结果中通常可以看到以下几个部分：

| 部分 | 说明 |
| --- | --- |
| HEADER | DNS 消息头部信息 |
| QUESTION SECTION | 客户端的查询内容 |
| ANSWER SECTION | 查询结果 |
| AUTHORITY SECTION | 权威服务器相关信息 |
| ADDITIONAL SECTION | 附加信息 |
| SERVER | 本次查询使用的 DNS 服务器 |
| Query time | 查询耗时 |

不同查询的输出内容可能有所不同，并不是每次查询都会包含上述所有部分。

## 为什么需要全球 DNS 服务器相互协作

到目前为止，我们已经了解了 DNS 服务器如何根据域名、查询类别和查询类型查找对应的资源记录。

但是，互联网中的域名数量非常庞大，而且域名对应的资源记录还会不断发生变化。

如果将所有域名记录都集中保存在一台 DNS 服务器上，就会面临性能瓶颈、单点故障、数据维护困难以及扩展性不足等问题。

因此，DNS 并没有采用单一的集中式服务器，而是将域名空间按照层次进行划分，并将不同域名的管理职责分配给不同的 DNS 服务器。

当客户端发起一次域名查询时，可能需要多个 DNS 服务器相互协作才能获得最终结果。

这就是 DNS 的全球接力。、




## 域名的层次结构



### 域名是如何组成的

以 `www.lab.glasscom.com` 为例，我们可以发现，域名由多个使用点（`.`）分隔的字符串组成。

这些字符串并不是随意排列的，而是分别代表域名空间中的不同层级。

一个完整的域名实际上是：

```text
www.lab.glasscom.com.
```

末尾的 `.` 表示根域，只是在日常使用中通常会将其省略。

域名的层级关系是从右向左展开的，越靠右，层级越高。

```mermaid
flowchart TD
    A["根域（.）"]
    B["顶级域（com）"]
    C["二级域（glasscom）"]
    D["三级域（lab）"]
    E["四级域名（www）"]

    A --> B --> C --> D --> E
```

| 层级 | 名称 | 完整域名 |
| --- | --- | --- |
| 根域 | . | . |
| 顶级域 | com | com. |
| 二级域 | glasscom | glasscom.com. |
| 三级域 | lab | lab.glasscom.com. |
| 四级域名 | www | www.lab.glasscom.com. |

每一个下级域都属于其上一级域的命名空间。

例如：

- `glasscom.com` 属于 `com` 域。
- `lab.glasscom.com` 属于 `glasscom.com` 域。
- `www.lab.glasscom.com` 属于 `lab.glasscom.com` 域。


### DNS 域名空间

如果将互联网上的所有域名按照这种层级关系组织起来，就会形成一棵倒置的树形结构，这种结构称为 DNS 域名空间（DNS Namespace）。

```mermaid
flowchart TD
    Root["根域（.）"]

    Root --> COM["com"]
    Root --> ORG["org"]
    Root --> CN["cn"]
    Root --> NET["net"]

    COM --> Google["google"]
    COM --> Glasscom["glasscom"]
    COM --> Example["example"]

    ORG --> Wikipedia["wikipedia"]

    CN --> ExampleCN["example"]

    Glasscom --> Lab["lab"]
    Glasscom --> Mail["mail"]

    Lab --> WWW["www"]
    Lab --> API["api"]
```

这种树形结构具有以下特点：

- 整个域名空间只有一个逻辑上的根域。
- 根域下面可以包含多个顶级域。
- 每个域下面可以继续划分多个子域。
- 不同分支可以独立管理和扩展。
- 同一个父域下的子域名称不能重复，但不同父域下可以使用相同的名称。
例如，`www.google.com` 和 `www.example.com` 都包含 `www`，但由于它们所属的父域不同，因此不会产生命名冲突。


### 根域（Root Domain）

根域位于 DNS 域名空间的最顶层，使用一个点（`.`）表示。

根域是整个 DNS 层次结构的起点，根域之下包含 `com`、`org`、`net`、`cn` 等顶级域。

负责根区域的 DNS 服务器称为根域名服务器（Root DNS Server）。

根域名服务器并不保存全球所有网站的 IP 地址，而是主要提供顶级域的委派信息，**帮助递归解析器找到负责相应顶级域的 DNS 服务器**。
### 顶级域（Top-Level Domain）

顶级域简称 TLD，是根域下面的第一层域名。

常见的顶级域可以分为以下几类：

| 分类 | 英文简称 | 示例 |
| --- | --- | --- |
| 通用顶级域 | gTLD | .com、.org、.net |
| 国家和地区代码顶级域 | ccTLD | .cn、.jp、.uk |
| 基础设施顶级域 | Infrastructure TLD | .arpa |

例如：

- `google.com` 使用 `.com` 顶级域。
- `wikipedia.org` 使用 `.org` 顶级域。
- `example.cn` 使用 `.cn` 顶级域。

负责顶级域区域的 DNS 服务器称为顶级域名服务器（TLD DNS Server）。

### 二级域（Second-Level Domain）

二级域位于顶级域之下。

例如：

| 域名 | 顶级域 | 二级域标签 |
| --- | --- | --- |
| google.com | com | google |
| baidu.com | com | baidu |
| wikipedia.org | org | wikipedia |
| glasscom.com | com | glasscom |

企业、组织或个人通常可以通过域名注册服务获得相应域名的使用权，并管理其 DNS 记录。

需要注意的是，并不是所有可注册域名都位于二级域。例如 `example.co.uk` 就位于更深的层级。

### 子域（Subdomain）

在一个域名下面，还可以继续划分出多个子域。

假设我们拥有一个域名 `example.com`，可以根据不同的业务需求创建不同的子域名。

```mermaid
flowchart TD
    A["example.com"]

    A --> B["www.example.com"]
    A --> C["api.example.com"]
    A --> D["mail.example.com"]
    A --> E["dev.example.com"]
    A --> F["uat.example.com"]

    E --> G["api.dev.example.com"]
    F --> H["api.uat.example.com"]
```

| 子域名 | 用途示例 |
| --- | --- |
| www.example.com | 官方网站 |
| api.example.com | API 服务 |
| mail.example.com | 邮件服务 |
| dev.example.com | 开发环境 |
| uat.example.com | 测试环境 |
| api.uat.example.com | 测试环境 API 服务 |

通过子域名，可以在同一个域名空间下组织不同的业务系统和服务。

### 完全限定域名（FQDN）

FQDN（Fully Qualified Domain Name，完全限定域名）是指能够在 DNS 域名空间中明确表示一个名称完整位置的域名。

例如：

```text
www.lab.glasscom.com.
```

它包含从当前名称一直到根域的完整路径。

```mermaid
flowchart LR
    A["www"] --- B["lab"]
    B --- C["glasscom"]
    C --- D["com"]
    D --- E["."]

    E -.-> F["根域"]
    D -.-> G["顶级域"]
    C -.-> H["二级域"]
```

在 DNS 查询中，末尾带有 `.` 的域名明确表示一个绝对域名，不需要再拼接本地配置的搜索域。

### 为什么 DNS 采用层次化结构

DNS 采用层次化结构，并不仅仅是为了让域名更加容易组织，更重要的是为了实现分布式管理。

假设我们需要管理 `glasscom.com` 域名。

负责 `com` 区域的 DNS 服务器不需要保存 `glasscom.com` 下所有网站的 IP 地址，而是可以将 `glasscom.com` 的管理职责委派给其他 DNS 服务器。

同样，`glasscom.com` 的管理者也可以进一步将 `lab.glasscom.com` 的管理职责委派给其他 DNS 服务器。

```mermaid
flowchart TD
    A["根区域"]
    B["com 区域"]
    C["glasscom.com 区域"]
    D["lab.glasscom.com 区域"]

    A -->|"委派"| B
    B -->|"委派"| C
    C -->|"可进一步委派"| D
```

通过这种逐级委派的方式，不同的 DNS 服务器可以分别负责不同的区域，而不需要由一台服务器管理整个互联网的域名记录。

需要注意的是，域名的层次结构与 DNS 服务器的部署结构并不是一一对应的。并不是每一级域名都必须拥有独立的 DNS 服务器，只有发生委派时，才会形成新的区域管理边界。

这种将下级域的管理职责交给其他 DNS 服务器的机制，称为 DNS 域名委派（DNS Delegation）。

域名委派是 DNS 实现分布式管理和全球接力查询的重要基础。



## DNS 域名委派机制

前面我们了解到，DNS 域名空间采用树形的层次结构，不同的域可以由不同的 DNS 服务器负责管理。

但是，互联网中存在大量的 DNS 服务器，当我们需要查询一个域名时，如何知道应该向哪一台 DNS 服务器发起查询呢？

显然，我们不可能逐一访问所有 DNS 服务器。

为了解决这个问题，DNS 引入了域名委派（DNS Delegation）机制。

所谓域名委派，就是将某个下级域的管理职责交给指定的权威 DNS 服务器，并在上级区域中保存相应的委派信息。

例如，我们需要查询以下域名：

```text
www.lab.glasscom.com.
```

假设其中的 `com`、`glasscom.com` 和 `lab.glasscom.com` 分别由不同的 DNS 服务器负责管理。

```mermaid
flowchart TD
    A["根域 DNS 服务器"]
    B["com DNS 服务器"]
    C["glasscom.com DNS 服务器"]
    D["lab.glasscom.com DNS 服务器"]
    E["www.lab.glasscom.com 的 A 记录"]

    A -->|"保存 com 的委派信息"| B
    B -->|"保存 glasscom.com 的委派信息"| C
    C -->|"保存 lab.glasscom.com 的委派信息"| D
    D -->|"保存目标资源记录"| E
```

在这种结构下，上级 DNS 服务器不需要保存下级域中的所有资源记录，只需要提供负责下级域的权威 DNS 服务器的信息。

这样，查询者就可以从根域开始，逐级找到负责目标域名的 DNS 服务器。

### 委派信息是如何保存的

DNS 主要通过 NS 记录保存域名的委派信息。

假设 `glasscom.com` 由以下 DNS 服务器负责管理：

```text
ns1.glasscom.com.
ns2.glasscom.com.
```

那么，在 `com` 区域中可以存在以下委派记录：

```text
glasscom.com.    IN    NS    ns1.glasscom.com.
glasscom.com.    IN    NS    ns2.glasscom.com.
```

但是，这里又出现了一个问题。

如果我们只知道 DNS 服务器的域名，而不知道它的 IP 地址，那么又该如何向它发送 DNS 查询消息呢？

为了解决这种情况下的循环依赖问题，上级区域还可以提供相应的地址记录。

```text
ns1.glasscom.com.    IN    A    192.0.2.53
ns2.glasscom.com.    IN    A    192.0.2.54
```

这些由父区域提供、用于帮助查询者到达被委派名称服务器的地址记录，称为 Glue Record（胶水记录）。

```mermaid
flowchart TD
    A["com DNS 服务器"]
    B["NS 记录"]
    C["Glue Record"]
    D["ns1.glasscom.com"]
    E["192.0.2.53"]
    F["向目标 DNS 服务器发送查询"]

    A --> B
    A --> C

    B --> D
    C --> E

    D --> F
    E --> F
```

简单来说：

- NS 记录告诉查询者，应该向哪一个名称服务器进行查询。
- Glue Record 在需要时提供该名称服务器的 IP 地址，帮助查询者继续查询。

并不是所有委派都需要提供 Glue Record。如果名称服务器的地址能够通过其他途径独立解析，就不一定需要胶水记录。

## 根域名服务器

通过域名委派机制，我们已经知道可以从上级 DNS 服务器找到下级 DNS 服务器。

但是，整个查询过程应该从哪里开始呢？

答案就是根域名服务器（Root DNS Server）。

根域位于整个 DNS 域名空间的最顶层，使用 `.` 表示。

```mermaid
flowchart TD
    Root["根域（.）"]

    Root --> COM["com"]
    Root --> ORG["org"]
    Root --> NET["net"]
    Root --> CN["cn"]
    Root --> JP["jp"]

    COM --> A["glasscom.com"]
    COM --> B["example.com"]
    CN --> C["example.cn"]
```

根域名服务器主要保存各个顶级域的委派信息。

例如：

- com 顶级域的名称服务器信息。
- org 顶级域的名称服务器信息。
- cn 顶级域的名称服务器信息。
- jp 顶级域的名称服务器信息。

因此，只要能够访问根域名服务器，就可以获得继续向下查询所需要的信息。

### 根域名服务器的数量

全球 DNS 根服务器系统使用 13 个逻辑根服务器标识，分别以 A 到 M 命名。

```text
a.root-servers.net.
b.root-servers.net.
c.root-servers.net.
...
m.root-servers.net.
```

需要注意的是，这并不意味着全球只有 13 台物理根域名服务器。

实际上，每个逻辑根服务器标识都可以由分布在不同国家和地区的多个服务器实例共同提供服务。

这些服务器通常采用 Anycast（任播）技术，使多个服务器实例能够使用相同的服务 IP 地址。

```mermaid
flowchart TD
    A["逻辑根服务器<br/>a.root-servers.net"]

    A --> B["服务器实例 A"]
    A --> C["服务器实例 B"]
    A --> D["服务器实例 C"]
    A --> E["服务器实例 D"]
```

这种设计可以提高 DNS 根服务器系统的可用性、扩展性和访问性能。

## DNS 服务器如何知道根服务器的 IP 地址

前面我们了解到，客户端通过 DHCP 或手动网络配置获得 DNS 服务器的 IP 地址。

那么，负责执行完整递归解析的 DNS 服务器，又是如何知道根域名服务器的 IP 地址的呢？

答案是 Root Hints（根提示）。

Root Hints 保存了根域名服务器的名称及其 IP 地址，为递归解析器提供初始的查询入口。

例如，根提示信息可以包含以下记录：

```text
.                       IN NS   A.ROOT-SERVERS.NET.
A.ROOT-SERVERS.NET.     IN A    198.41.0.4
A.ROOT-SERVERS.NET.     IN AAAA 2001:503:ba3e::2:30
```

递归解析器可以通过预置的根提示信息联系根服务器，并获取当前的根服务器记录。

```mermaid
flowchart TD
    A["递归 DNS 解析器"]
    B["Root Hints"]
    C["获取根服务器 IP 地址"]
    D["根域名服务器"]
    E["开始逐级查询"]

    A --> B
    B --> C
    C --> D
    D --> E
```

因此，DNS 系统并不存在无限循环的地址查询问题。

| 组件 | 如何获得查询目标的地址 |
| --- | --- |
| 客户端 DNS 解析器 | DHCP、手动配置等 |
| 完整递归解析器 | Root Hints |
| 根域名服务器 | 保存顶级域的委派信息 |
| 顶级域名服务器 | 保存下级区域的委派信息 |
| 权威域名服务器 | 保存其负责区域的资源记录及下级委派信息 |

## DNS 全球接力查询

现在，我们已经具备了理解完整 DNS 查询过程所需要的知识。

假设浏览器需要访问以下网站：

```text
http://www.lab.glasscom.com
```

客户端配置的 DNS 服务器地址为：

```text
8.8.8.8
```

假设客户端和递归解析器均未缓存相关记录，并且 `lab.glasscom.com` 是一个独立委派的 DNS 区域。

### 第一阶段：客户端向递归解析器发起查询

浏览器调用系统 DNS 解析器，系统解析器向配置的递归 DNS 解析器发送查询消息。

查询内容为：

```text
QNAME:  www.lab.glasscom.com.
QTYPE:  A
QCLASS: IN
```

客户端希望递归解析器帮助自己获得最终的查询结果。

### 第二阶段：查询根域名服务器

递归解析器根据 Root Hints 获得根服务器地址，并向根服务器发起查询。

根服务器虽然没有目标网站的 A 记录，但是知道负责 `com` 顶级域的名称服务器。

因此，根服务器返回 `com` 顶级域的委派信息。

### 第三阶段：查询顶级域名服务器

递归解析器根据根服务器返回的信息，向 `com` 顶级域名服务器发起查询。

com DNS 服务器返回负责 `glasscom.com` 的权威名称服务器信息。

### 第四阶段：查询权威域名服务器

递归解析器继续向 `glasscom.com` 的权威 DNS 服务器发起查询。

由于 `lab.glasscom.com` 已经被委派给其他名称服务器，因此当前服务器返回 `lab.glasscom.com` 的委派信息。

### 第五阶段：获得目标 IP 地址

递归解析器向负责 `lab.glasscom.com` 的权威 DNS 服务器发起查询。

该服务器保存了目标域名的 A 记录，因此返回最终查询结果。

```text
www.lab.glasscom.com.    300    IN    A    192.0.2.10
```

### 第六阶段：返回查询结果

递归解析器获得最终的 IP 地址之后，将查询结果返回给客户端，并根据 TTL 等信息进行缓存。

浏览器获得目标 IP 地址之后，就可以与 Web 服务器建立网络连接。

### 完整查询流程

```mermaid
sequenceDiagram
    participant C as 客户端解析器
    participant R as 递归 DNS 解析器
    participant ROOT as 根 DNS
    participant TLD as com DNS
    participant AUTH as glasscom.com DNS
    participant LAB as lab.glasscom.com DNS

    C->>R: 查询 www.lab.glasscom.com 的 A 记录

    Note over R: 缓存未命中

    R->>ROOT: 查询 www.lab.glasscom.com
    ROOT-->>R: 返回 com 的委派信息

    R->>TLD: 查询 www.lab.glasscom.com
    TLD-->>R: 返回 glasscom.com 的委派信息

    R->>AUTH: 查询 www.lab.glasscom.com
    AUTH-->>R: 返回 lab.glasscom.com 的委派信息

    R->>LAB: 查询 www.lab.glasscom.com
    LAB-->>R: 返回 A 记录 192.0.2.10

    Note over R: 缓存查询结果

    R-->>C: 返回 192.0.2.10
```

这就是 DNS 的全球接力查询过程。

## 递归查询与迭代查询

在上述查询过程中，实际上存在两种不同的查询方式。

### 递归查询（Recursive Query）

客户端将查询任务交给 DNS 服务器，希望服务器返回最终的查询结果，或者明确的失败信息。

客户端不需要关心 DNS 服务器内部如何完成查询。

```mermaid
sequenceDiagram
    participant C as 客户端
    participant R as 递归 DNS 解析器

    C->>R: 请帮我查询目标域名
    Note over R: 负责完成后续查询
    R-->>C: 返回最终查询结果
```

### 迭代查询（Iterative Query）

当 DNS 服务器无法直接提供最终答案时，可以返回其他名称服务器的委派信息，由查询者继续向其他服务器发起查询。

```mermaid
sequenceDiagram
    participant R as 递归 DNS 解析器
    participant A as 根 DNS
    participant B as 顶级域 DNS
    participant C as 权威 DNS

    R->>A: 查询目标域名
    A-->>R: 请向顶级域 DNS 查询

    R->>B: 查询目标域名
    B-->>R: 请向权威 DNS 查询

    R->>C: 查询目标域名
    C-->>R: 返回最终记录
```

### 两种查询方式的区别

| 对比项 | 递归查询 | 迭代查询 |
| --- | --- | --- |
| 英文名称 | Recursive Query | Iterative Query |
| 查询职责 | 被请求方负责完成解析 | 查询方负责继续查询 |
| 返回内容 | 最终结果或失败信息 | 已知答案、委派信息或错误信息 |
| 常见场景 | 客户端与递归解析器之间 | 递归解析器与权威 DNS 服务器之间 |

在传统的完整 DNS 解析过程中，客户端通常向递归解析器发起递归查询，而递归解析器通过多次迭代查询获得最终结果。





## 通过缓存加速

前面我们了解到，在一次完整的 DNS 域名解析过程中，递归解析器可能需要依次查询根域名服务器、顶级域名服务器以及权威域名服务器。

如果每次域名解析都需要重复这一过程，不仅会增加查询耗时，还会给 DNS 服务器带来大量的请求压力。

为了解决这个问题，DNS 引入了缓存机制（DNS Cache）。

当递归解析器获得查询结果后，会将相应的资源记录保存在缓存中。当再次收到相同的查询请求时，如果缓存仍然有效，就可以直接返回查询结果，而不需要重新执行完整的查询过程。

```mermaid
flowchart TD
    A["客户端发起 DNS 查询"]
    B["递归解析器检查缓存"]
    C{"缓存是否命中且有效？"}
    D["直接返回查询结果"]
    E["向其他 DNS 服务器发起查询"]
    F["获得查询结果"]
    G["更新缓存"]

    A --> B --> C
    C -->|是| D
    C -->|否| E
    E --> F --> G --> D
```

### TTL（Time To Live）

由于域名对应的 IP 地址可能发生变化，因此 DNS 缓存不能永久保存。

每条 DNS 资源记录都包含一个 TTL（Time To Live，生存时间）字段，用于规定该记录可以被缓存的时间，单位为秒。

例如：

```text
www.example.com.    300    IN    A    192.0.2.10
```

这里的 TTL 为 300 秒，表示该记录通常可以被缓存 5 分钟。缓存过期后，再次收到查询请求时，需要重新获取有效的记录。

DNS 不仅可以缓存最终的 IP 地址，还可以缓存 NS 记录、委派信息等。因此，即使没有缓存目标域名的 IP 地址，也不一定需要重新从根域名服务器开始查询。

### DNS 缓存的作用

- 减少域名解析耗时。
- 减少重复的网络请求。
- 降低各级 DNS 服务器的负载。
- 提高整个 DNS 系统的查询效率。

除了递归解析器，浏览器和操作系统也可能维护自己的 DNS 缓存，从而进一步减少 DNS 查询次数。