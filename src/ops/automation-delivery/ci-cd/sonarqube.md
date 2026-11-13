---
title: 代码质量管理与 SonarQube 实践指南
---

# 代码质量管理与 SonarQube 实践指南

本文面向 GitLab、Jenkins、Java 8、Spring Boot 2.7.x、Maven 3.9.x，以及 Linux + Docker Compose 环境。生产分支为 `production`，紧急修复分支为 `hotfix/*`，所有生产变更通过 Merge Request（MR）提交，至少一名独立审核人批准。

目标是形成“提交有检查、合并有门禁、问题有责任人、例外可追溯”的质量治理闭环。

> 示例是一套需要在团队测试环境验收的参考实现，并非已经在你的服务器部署。域名、镜像、凭据、项目 ID、JDK 路径都必须替换为实际值。版本与授权能力核对日期：2026-11-02。

## 代码质量管理基础

### 什么是代码质量

代码质量是软件满足业务正确性、安全性、可理解性、可测试性和可演进性要求的程度。代码能够编译，只代表满足语法与类型约束；接口返回成功，也不能证明事务、权限和异常路径正确。

例如，一个订单接口在正常请求下工作，但并发重试会重复扣款：它可能通过静态检查，仍需要幂等设计、并发测试和人工评审。因此，质量管理需要自动化工具与工程判断共同参与。

### 为什么需要质量管理

质量管理解决三类问题：缺陷发现过晚、团队标准不一致、风险缺少可见性。

| 开发场景 | 缺少治理时的后果 | 治理措施 |
| --- | --- | --- |
| 重构支付异常处理 | 空指针、资源泄漏进入生产 | 静态分析、异常路径单测 |
| 多人修改相同模块 | 重复逻辑、风格冲突 | 统一规则、Code Review |
| 赶工提交热修复 | 跳过测试、隐藏安全风险 | 自动门禁、例外审批 |
| 老系统不断加功能 | 修改成本增加，没人知道债务规模 | 新代码治理、债务清单和趋势 |

质量标准的作用是给变更建立底线，而不是用一个分数评价开发人员绩效。

### 静态分析、动态分析与人工审查

| 方法 | 原理 | 解决的问题 | 局限 | 实例 |
| --- | --- | --- | --- | --- |
| 静态分析 | 不运行业务程序，分析源码、字节码和数据流 | 提前发现可识别的缺陷模式 | 有误报、漏报，无法理解全部业务约束 | SQL 拼接注入、未关闭资源 |
| 动态测试/分析 | 执行程序，观察结果、覆盖和运行状态 | 验证实际行为 | 受测试输入与环境限制 | JUnit 验证退款，压测发现线程池耗尽 |
| 人工 Code Review | 审查需求、设计、实现和变更影响 | 发现业务、架构和运维风险 | 依赖经验与精力 | 幂等键设计、事务边界、数据迁移 |

开发者先在 IDE 与本地测试中消除低成本问题；CI 保证检查一致执行；审核者重点判断业务正确性与设计取舍。

下图把质量检查理解为三张互补的“安全网”：静态分析寻找代码中的风险模式，动态测试验证运行行为，人工审查判断业务与设计。任意一层通过，都不能替代其他层。

```mermaid
flowchart LR
  CODE[一次订单接口变更] --> STATIC[静态分析：寻找危险模式]
  CODE --> TEST[动态测试：执行并验证行为]
  CODE --> REVIEW[人工审查：判断业务与设计]
  STATIC --> S[示例：空指针、SQL 拼接]
  TEST --> T[示例：退款金额、异常回滚]
  REVIEW --> R[示例：幂等设计、权限边界]
  S --> EVIDENCE[汇合检查证据]
  T --> EVIDENCE
  R --> EVIDENCE
  EVIDENCE --> DECIDE[按门禁和审批规则决定是否合并]
```

### 问题类型与质量维度

| 概念 | 含义与解决的问题 | 实际场景 |
| --- | --- | --- |
| Bug | 可能导致错误行为的代码问题，影响可靠性 | 对可空结果直接调用方法 |
| 漏洞 | 可被攻击者利用的安全缺陷 | 不可信输入流入危险 SQL 执行点 |
| 安全热点 | 安全敏感操作，需要人工确认是否安全 | 加密算法、Cookie 配置、命令执行 |
| 代码异味 | 增加理解、修改和测试成本的结构问题 | 超长方法、多层条件、重复实现 |
| 技术债务 | 为未来维护留下的成本与风险 | 复制订单校验逻辑，改规则时遗漏一处 |
| 可靠性 | 系统按预期运行的能力 | 超时、异常和边界输入能被正确处理 |
| 安全性 | 防止未授权访问、泄露和破坏的能力 | 权限检查、输入验证和密钥保护 |
| 可维护性 | 理解、测试和修改代码的难易程度 | 将复杂计算拆成职责明确的函数 |

安全热点不是已经证实的漏洞，必须留下评审依据；“标记安全”不等于关闭一条普通漏洞。SonarQube 的传统 Standard Experience 使用 Bug/Vulnerability/Code Smell 分类，MQR 模式按软件质量影响组织问题；切换模式后严重程度、评级和指标键可能变化，不能机械对照。

### 覆盖率、重复率与复杂度

- **覆盖率**：衡量测试执行触达了多少可覆盖代码。行覆盖率约为已覆盖可执行行 / 可执行行；条件覆盖率衡量条件真假路径。SonarQube 的组合覆盖率同时考虑行和条件，不能简单用已执行行数替代。覆盖率高不代表断言有效，例如只调用方法但不检查结果。
- **重复率**：重复代码行数 / 有效代码行数。用于发现复制粘贴导致的维护风险；Java 重复识别基于语句序列，不能靠修改变量名规避。重复的税费逻辑通常应抽取，外观相似但业务含义不同的代码不一定需要合并。
- **圈复杂度**：独立控制流路径数量，简单函数从 1 开始，分支增加路径。复杂度高提示测试组合和理解成本增加。例如把十几个条件塞入一个订单状态方法，应考虑拆分或状态建模；它不等于实际需要的全部测试用例数。
- **认知复杂度**：关注嵌套等结构带来的理解负担，与圈复杂度用途不同。门禁应结合热点方法，而不是仅压低全项目总数。

指标精确定义见 [SonarQube 官方指标说明](https://docs.sonarsource.com/sonarqube-server/user-guide/code-metrics/metrics-definition)。

## 代码质量工具生态

### 职责与组合方式

| 工具 | 核心检查能力 | 优点 | 局限 | 与 SonarQube 的关系 |
| --- | --- | --- | --- | --- |
| SonarQube | 汇总静态分析、质量指标、问题与门禁 | 平台化追踪、趋势、规则治理 | 受语言、版本和授权限制 | 质量平台本体 |
| SonarScanner | 读取项目、运行分析器、上传报告 | 将构建信息与服务端规则连接起来 | 本身不是管理平台，也不执行单元测试 | 使用平台进行 CI 分析时需要 |
| Checkstyle | 命名、导入、格式与编码约定 | 规则明确、反馈快 | 不擅长深层语义漏洞 | 可独立在 Maven 阻断，无需强行导入 |
| PMD | 源码问题模式；CPD 检查重复 | 自定义规则灵活 | 与平台规则可能重叠 | 按实际规则缺口选择 |
| SpotBugs | Java 字节码缺陷模式 | 擅长部分空值、并发、API 误用 | 需要编译结果，存在误报 | 可独立运行，导入取决于插件兼容性 |
| JaCoCo | JVM 测试覆盖采集与 XML 报告 | Maven 集成成熟 | 不判断断言和需求正确性 | 平台读取其 XML，不代替它执行测试 |
| JUnit | 自动化测试框架 | 验证业务、边界和回归 | 测试必须由团队设计 | 与 JaCoCo 配合，提供测试事实 |
| Semgrep | 语法/数据流规则与自定义安全检查 | 适合组织专有危险模式 | 高阶能力与许可因产品而异 | 独立安全门禁，按支持格式导入外部问题 |
| OWASP Dependency-Check | 已知依赖漏洞识别（SCA） | 发现第三方组件风险 | 漏洞库更新、组件识别存在误报 | 独立补充依赖治理，不等同源码扫描 |

平台内置 Java 分析器不要求安装 Checkstyle、PMD 或 SpotBugs 才能发现 Java 问题。外部报告导入不会自动获得原生规则、评级和门禁的全部语义；必须核对当前版本支持的报告格式。

### 推荐最小组合

本团队先采用 **JUnit + JaCoCo + SonarScanner for Maven + SonarQube**；再按需要加入 Checkstyle、Dependency-Check 和组织自定义 Semgrep 规则。相同问题不要同时由多个工具以不同阈值阻断。

工具官方入口：[Checkstyle](https://checkstyle.org/)、[PMD](https://pmd.github.io/)、[SpotBugs](https://spotbugs.github.io/)、[JaCoCo](https://www.jacoco.org/jacoco/)、[JUnit](https://junit.org/)、[Semgrep](https://semgrep.dev/docs/)、[Dependency-Check](https://dependency-check.github.io/DependencyCheck/)。选型时检查工具本身运行 JDK 与目标 Java 8 字节码的兼容性。

## SonarQube 架构与原理

### 组件职责

| 组件 | 负责什么 | 不应误解为 |
| --- | --- | --- |
| SonarQube Server | 包含 Web、后台处理和搜索服务的平台 | Git 仓库或编译服务器 |
| SonarScanner | 在 Jenkins Agent 分析源码、字节码，读取测试报告 | 运行在生产应用内的探针 |
| Web Server | UI、API、认证、接收分析报告 | 执行全部分析的单一进程 |
| Compute Engine（CE） | 异步处理报告、计算度量与门禁 | 上传一完成就必然处理成功 |
| Elasticsearch | 提供问题检索和索引 | 独立的数据备份来源 |
| PostgreSQL | 保存项目、分析结果、配置和问题等持久状态 | 源码仓库替代品 |
| Quality Profile | 决定某语言启用哪些规则与参数 | 决定项目是否允许合并 |
| Quality Gate | 对已计算指标应用阈值 | GitLab 的分支权限配置 |

数据库是恢复的核心；搜索索引可依据官方流程重建。分析报告可能包含代码相关内容，质量平台也需要按源码级别保护访问权限。

### 架构图

```mermaid
flowchart LR
  Dev[开发者] --> GL[GitLab 仓库和 MR]
  GL -->|Webhook| JK[Jenkins Controller]
  JK --> AG[Agent: Maven 和 Scanner]
  AG -->|获取提交| GL
  AG -->|HTTPS 分析报告| WEB[SonarQube Web]
  WEB --> CE[Compute Engine]
  CE --> DB[(PostgreSQL)]
  CE --> ES[(内嵌 Elasticsearch)]
  WEB --> DB
  WEB --> ES
  CE -->|质量结果 Webhook| JK
  JK -->|提交状态| GL
  Dev -->|HTTPS| WEB
```

### 完整生命周期与时序

项目使用稳定的 `sonar.projectKey` 标识。商业版可在同一项目下维护分支、MR；后台任务有自己的 `ceTaskId`，完成后的分析有 `analysisId`。等待门禁必须关联本次任务，不能读取“项目最近一次结果”代替，否则并发构建可能串结果。

```mermaid
sequenceDiagram
  participant G as GitLab
  participant J as Jenkins
  participant S as Scanner
  participant W as SonarQube Web
  participant C as Compute Engine
  participant D as PostgreSQL
  G->>J: 提交或 MR 事件
  J->>G: 当前 SHA 状态 pending
  J->>J: Java 8 编译、测试、生成 XML
  J->>S: 使用扫描 JDK 启动分析
  S->>W: 获取规则与项目配置
  S->>W: 上传分析报告
  W-->>S: ceTaskId
  J->>J: 等待该任务的 Quality Gate
  C->>C: 从队列处理报告并计算指标
  C->>D: 保存分析与门禁结果
  C->>J: Webhook 通知
  J->>W: 查询并确认任务结果
  J->>G: 当前 SHA 状态 success 或 failed
  G->>G: 检查审批与合并规则
```

Scanner 的 `EXECUTION SUCCESS` 只说明扫描阶段成功，不能当作质量门禁通过。任务排队、CE 失败、门禁失败是三个不同状态。

### 数据流图

```mermaid
flowchart TD
  SRC[源码与 Git 历史] --> SC[Scanner 分析器]
  BIN[编译字节码与依赖] --> SC
  TEST[JUnit 测试执行] --> JC[JaCoCo XML]
  TEST --> TR[Surefire 测试报告]
  JC --> SC
  TR --> SC
  RULE[Quality Profile 规则] --> SC
  SC --> REP[分析报告]
  REP --> CE[后台计算]
  BASE[新代码基线] --> CE
  GATE[Quality Gate 条件] --> CE
  CE --> STORE[(分析结果与问题记录)]
  STORE --> UI[总览、问题、趋势与 API]
  CE --> CALLBACK[Jenkins 门禁结果]
```

生命周期依据 [分析概览](https://docs.sonarsource.com/sonarqube-community-build/analyzing-source-code/analysis-overview)。

## SonarQube 安装部署

### 版本基线与资源规划

本文部署基线为 **SonarQube Community Build 26.9.0.129388 + PostgreSQL 16**，镜像固定为 `sonarqube:26.9.0.129388-community`。当前官方数据库矩阵从 Community Build 26.8 起支持 PostgreSQL 15–18，因此本例继续使用 PostgreSQL 16。Docker 镜像自带服务端运行时；项目仍用 Java 8 构建，扫描命令用 JDK 21 执行。

**当前版本只支持主分支分析，不支持原生多分支与 MR 分析。** 本文将 `production` 作为 SonarQube 主分支；合并前由独立 CI 检查和人工审核把关，合并后执行 SonarQube 主分支扫描。后文商业版 Jenkinsfile 仅用于能力对照，不能直接用于当前镜像。

本文针对 26.9，不套用 26.10 新增的三档内置 Quality Profile 和 Anyone 组迁移说明；权限与内置规则以当前实例为准。

| 层级 | 建议起点 | 设计理由 |
| --- | --- | --- |
| 小团队试点单机 | 4 vCPU、12 GB RAM、100 GB SSD | 给 SonarQube、PG 和系统预留空间 |
| SonarQube 容器 | 上限 6 GB、4 CPU | Web、CE、ES 多 JVM 同时消耗内存 |
| PostgreSQL 容器 | 上限 2 GB、2 CPU | 避免与搜索进程争抢全部内存 |
| 生产扩展 | 数据库独立机器、低延迟网络 | 单独备份、监控和扩容 |
| 磁盘 | 预警 70%，严重 80%，保持足够余量 | 避免逼近 ES 水位后无法写入 |

这是容量起点，需按项目代码量、分析频率、并发、数据库增长压测调整。Compose 的 `depends_on` 不提供高可用；宿主机故障仍会导致服务中断。

参考：[Community Build 主机要求](https://docs.sonarsource.com/sonarqube-community-build/server-installation/server-host-requirements)、[数据库要求](https://docs.sonarsource.com/sonarqube-community-build/server-installation/installing-the-database)。

### Docker 与 Linux 准备

在受支持的 Linux 发行版按 [Docker 官方安装步骤](https://docs.docker.com/engine/install/)安装 Engine 与 Compose v2 插件。以下命令用于验证，不在现有服务器盲目覆盖软件源：

```bash
docker version
docker compose version
sudo mkdir -p /opt/sonarqube
sudo chown "$USER":"$(id -gn)" /opt/sonarqube
cd /opt/sonarqube
sudo tee /etc/sysctl.d/99-sonarqube.conf >/dev/null <<'SYSCTL'
vm.max_map_count=524288
fs.file-max=131072
SYSCTL
sudo sysctl --system
sysctl vm.max_map_count fs.file-max
```

`vm.max_map_count` 控制内存映射数量，

`fs.file-max` 是系统文件句柄总量；容器用户的文件、线程限制另由 Compose 的 

`ulimits` 设置。若系统已有更高值，保留更高值。不要关闭 Elasticsearch 启动检查来掩盖错误。依据：[Linux 前置要求](https://docs.sonarsource.com/sonarqube-server/server-installation/pre-installation/linux)。

### 环境变量与 Compose

在 `/opt/sonarqube/.env` 写入：

```dotenv
# SonarQube Community 开源版本
SONAR_IMAGE=sonarqube:26.9.0.129388-community
# SonarQube 对外访问地址
SONAR_PUBLIC_URL=https://sonar.inspirex.top
# SonarQube Web 端口
SONAR_PORT=9000
# PostgreSQL 镜像版本
POSTGRES_IMAGE=postgres:16
# 数据库名称
POSTGRES_DB=sonarqube
# 数据库用户名
POSTGRES_USER=sonar
# 数据库密码由下方命令自动生成并追加，此处不要填写占位值
# 数据库内部端口
POSTGRES_PORT=5432
```

此处使用免费的 Community Build，不需要 Developer 商业许可。保存上面的 `.env` 后，在首次启动数据库前执行下面的命令，自动生成密码并写入文件：

```bash
cd /opt/sonarqube

# 先收紧文件权限，避免写入密码时文件仍可被其他用户读取。
chmod 600 .env

# 已存在配置时保留原值，避免重复追加或意外更换密码。
if grep -qE '^[[:space:]]*POSTGRES_PASSWORD=' .env; then
  echo '.env 已有 POSTGRES_PASSWORD，请确认它是实际密码而非占位值；本次未修改。'
else
  (
    umask 077
    SONAR_DB_PASSWORD=$(openssl rand -hex 32) || exit 1
    test -n "$SONAR_DB_PASSWORD" || exit 1
    printf '\nPOSTGRES_PASSWORD=%s\n' "$SONAR_DB_PASSWORD" >> .env
  )
fi

chmod 600 .env
```

`openssl rand -hex 32` 生成 32 字节随机数据，以 64 个十六进制字符输出；密码不会打印到终端，而是追加到 `.env`。使用十六进制字符可以避免 Compose 对 `$` 等特殊字符的插值处理。`chmod 600` 表示仅文件所有者可读写，`umask 077` 为命令中新建文件设置严格的默认权限。

如果旧 `.env` 中仍有 `POSTGRES_PASSWORD=CHANGE_ME_TO_A_LONG_RANDOM_SECRET`，且数据库尚未首次初始化，先删除该占位配置行，再执行上述命令。`.env` 中应只保留一个有效的 `POSTGRES_PASSWORD`，不要反复直接追加。

**数据库已经初始化后，不要通过重新生成 `.env` 密码来轮换数据库密码。** PostgreSQL 的初始化环境变量不会修改已有数据卷中的角色密码；需要在维护流程中同步修改数据库角色密码和应用连接配置，否则 SonarQube 会认证失败。

环境文件不入 Git。容器环境变量对 Docker 管理员可见，生产可进一步接入组织密钥平台。

创建 `compose.yaml`：

```yaml
services:
  postgres:
    image: ${POSTGRES_IMAGE}
    container_name: sonar-postgres
    restart: unless-stopped

    environment:
      POSTGRES_DB: ${POSTGRES_DB}
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}

    volumes:
      - postgres_data:/var/lib/postgresql/data

    networks:
      - sonar-network

  sonarqube:
    image: ${SONAR_IMAGE}
    container_name: sonarqube
    restart: unless-stopped

    depends_on:
      - postgres

    ports:
      - "${SONAR_PORT}:9000"

    environment:
      SONAR_JDBC_URL: jdbc:postgresql://postgres:${POSTGRES_PORT}/${POSTGRES_DB}
      SONAR_JDBC_USERNAME: ${POSTGRES_USER}
      SONAR_JDBC_PASSWORD: ${POSTGRES_PASSWORD}

    volumes:
      - sonar_data:/opt/sonarqube/data
      - sonar_extensions:/opt/sonarqube/extensions
      - sonar_logs:/opt/sonarqube/logs

    networks:
      - sonar-network

networks:
  sonar-network:
    driver: bridge

volumes:
  postgres_data:
  sonar_data:
  sonar_extensions:
  sonar_logs:
```

数据库不映射宿主机端口；9000 只供同机 Nginx 访问。Jenkins Agent 通过 HTTPS 域名访问平台；容器内 `localhost` 指向容器自身。JVM 堆总和不等于容器实际内存，要为线程、元空间、直接内存和文件缓存留余量。此示例数据库初始化账号拥有该专用库；企业环境可由 DBA 预建非超级用户专用角色与 schema 权限。

```bash
cd /opt/sonarqube
chmod 600 .env
docker compose config --quiet
docker compose pull
docker compose up -d
docker compose ps
docker compose logs --tail=100 sonarqube
curl --fail http://127.0.0.1:9000/api/system/status
```

等待状态 `UP` 再继续。首次启动拉取、初始化和索引会耗时；数据库健康只表示 PG 能接收连接。持久化卷含义见 [Docker 部署官方说明](https://docs.sonarsource.com/sonarqube-server/2025.1/setup-and-upgrade/install-the-server/installing-sonarqube-from-docker)。

### Nginx 与 HTTPS

前提：DNS 已指向主机，证书由组织 CA 或 ACME 签发，证书包含 `sonar.example.com`，Jenkins 和 Scanner 信任该 CA。在宿主机 Nginx 的站点配置中写入：

```nginx
server {
    listen 80;
    server_name sonar.example.com;
    return 301 https://$host$request_uri;
}
server {
    listen 443 ssl;
    server_name sonar.example.com;
    ssl_certificate /etc/nginx/certs/sonar.fullchain.pem;
    ssl_certificate_key /etc/nginx/certs/sonar.key;
    ssl_protocols TLSv1.2 TLSv1.3;
    client_max_body_size 100m;
    location / {
        proxy_pass http://127.0.0.1:9000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 300s;
    }
}
```

```bash
sudo nginx -t
sudo systemctl reload nginx
curl --fail https://sonar.example.com/api/system/status
```

100 MB 是起始上传上限，根据实际报告大小调整；它解决 413，不能解决 CE 排队。使用企业 CA 时同时配置操作系统、Jenkins JVM 与扫描运行时的信任库，不以 `curl -k` 或关闭证书校验作为最终方案。证书自动续期需配置续期后的 Nginx reload，并监控剩余有效期。

### 管理员、Token 与权限初始化

首次用 `admin/admin` 登录并立即修改密码；设置公开 URL，要求用户认证并关闭匿名源码浏览，为项目创建独立扫描身份。优先使用项目分析 Token，只授予目标项目 Execute Analysis；GitLab API 凭据和 Sonar Token 分开管理。

在 Jenkins 保存为 Secret text，记录责任人、用途、到期日与轮换流程。人员账号用于操作，机器人账号用于集成，不把系统管理员 Token 放入流水线。项目分析 Token 未必有全部查询权限，运维 API 查询应使用单独、只读且有相应权限的身份。

### 中文插件

中文包属于社区插件，可能覆盖不完整，并且与 Server/Community Build 的版本兼容关系不同。先查 [中文包仓库及兼容矩阵](https://github.com/SonarQubeCommunity/sonar-l10n-zh)，在测试环境验证后再安装，不下载不明来源 JAR，也不与同一插件的旧 JAR 并存。

1. 若 Administration → Marketplace 提供与当前版本兼容的中文包，按页面安装并重启。
2. 离线安装：下载指定 Release JAR、核验组织记录的 SHA-256，再执行：

```bash
cd /opt/sonarqube
# 本地文件名统一重命名为下列名称，替换旧包前记录旧文件和校验值。
sha256sum ./sonar-l10n-zh-plugin.jar
docker compose cp ./sonar-l10n-zh-plugin.jar \
  sonarqube:/opt/sonarqube/extensions/plugins/sonar-l10n-zh-plugin.jar
docker compose restart sonarqube
docker compose logs --tail=100 sonarqube
```

如目标目录不可写，通过受控镜像构建或修复卷权限部署，不把整个服务改为 root 运行。升级不兼容时先移除该非必需插件再启动；中文包不影响规则是否能够分析中文项目。

### 备份与恢复

备份内容包括 PostgreSQL、精确镜像 digest、Compose、密钥的受控副本、插件 JAR 与校验值、Nginx 配置。不要只备份 `sq_data` 索引卷。建议每日备份、异机加密存储、至少每季度恢复演练；试点目标可设 RPO 24 小时、RTO 4 小时，再按业务收紧。

以下使用维护窗口停应用写入，再做逻辑备份；不能直接复制运行中的 PG 数据目录。

```bash
cd /opt/sonarqube
mkdir -p backups
chmod 700 backups
STAMP=$(date +%Y%m%d-%H%M%S)
docker compose stop sonarqube
if docker compose exec -T db pg_dump -U sonar -d sonarqube -Fc \
    > "backups/sonarqube-$STAMP.dump"; then
  sha256sum "backups/sonarqube-$STAMP.dump" > "backups/sonarqube-$STAMP.sha256"
else
  docker compose start sonarqube
  exit 1
fi
docker compose start sonarqube
```

恢复必须先在隔离环境验证，目标 SonarQube 版本应与备份匹配。下面命令会删除目标数据库，只允许在已确认的恢复环境执行：

```bash
cd /opt/sonarqube
BACKUP=backups/sonarqube-REPLACE_TIMESTAMP.dump
# 先确认文件存在和校验通过，再停止服务。
test -s "$BACKUP" || exit 1
docker compose stop sonarqube
docker compose exec -T db dropdb -U sonar --if-exists sonarqube
docker compose exec -T db createdb -U sonar -O sonar sonarqube
docker compose exec -T db pg_restore -U sonar -d sonarqube \
  --no-owner --exit-on-error < "$BACKUP"
# 恢复失败时不得启动应用；检查退出码后继续。
```

数据库恢复成功后，使用匹配版本与干净搜索索引启动；索引重建按目标版本官方恢复步骤操作。禁止直接写业务表“修复”问题。恢复验收检查项目、权限、历史、最新分析及一次真实扫描。

### 升级与回滚

升级前记录现版本、插件列表、许可证、数据库版本、镜像 digest 和基线分析；检查目标版本规定的升级路径，有些跨版本必须经过中间 LTA。先在数据库副本上演练迁移和插件兼容，再在维护窗口停写备份、切换镜像，按需要访问 `/setup` 完成迁移。

回滚不是把镜像标签改回去：旧版本不能读取已经升级过的数据库。失败时停止新服务，恢复升级前数据库、旧镜像、旧插件与配置，按旧版本流程重建索引。不要让旧容器连接迁移后的数据库。PostgreSQL 主版本升级是独立变更，不能直接将 `postgres:16` 改为 `17` 后复用旧数据目录。

## SonarQube Web 管理

### 从总览到修复

| 页面/能力 | 观察内容 | 实际处理方式 |
| --- | --- | --- |
| 项目 Overview | 当前分支/MR、新代码和整体代码门禁 | 先确认分析时间和提交 SHA，再判断是否为本次变更 |
| Issues：Bug/可靠性 | 规则、严重程度、位置、数据流 | 重现异常路径，补回归测试后修复 |
| Vulnerabilities/安全性 | 输入来源、危险调用、传播路径 | 确认可利用性，优先修复外部可达高风险问题 |
| Security Hotspots | 安全敏感点和评审状态 | 查看上下文，记录“安全”或需修复的理由 |
| Code Smells/可维护性 | 重复、复杂度、职责和规范问题 | 按模块热度与修改频率安排重构 |
| Measures：Duplications | 重复块、比例、关联文件 | 判断是否共享业务语义，再抽取公共逻辑 |
| Measures：Coverage | 未覆盖行、条件与模块差异 | 补有断言的边界测试；确认 XML 正确导入 |
| Activity/历史 | 质量变化、版本事件、分析趋势 | 对齐发布、规则调整和基线变化解释异常 |
| Background Tasks | 排队、运行、失败详情 | 区分扫描上传成功和服务端处理失败 |

修复流程：定位问题 → 阅读规则理由 → 检查业务上下文 → 修改并补测试 → 同一分支重新分析 → 确认问题消失。误报只能由有权限且了解上下文的人确认，必须备注；“接受问题”是风险决策，不应当用于刷绿门禁。页面名称会随版本和分析模式变化。

下面以一次发现空指针风险的分析为例，展示从“看到红色指标”到“验证修复”的闭环。只有后续分析确认修复，才说明代码状态已经变化；手工改变问题状态需要独立依据。

```mermaid
flowchart TD
  ISSUE[发现空指针风险] --> LOCATE[核对提交、文件和问题位置]
  LOCATE --> CONTEXT[阅读规则和业务上下文]
  CONTEXT --> REAL{是否为真实问题?}
  REAL -->|是| FIX[修复空值处理并补回归测试]
  FIX --> RUN[同一分支重新构建和分析]
  RUN --> VERIFY{测试通过且问题消失?}
  VERIFY -->|否| CONTEXT
  VERIFY -->|是| DONE[形成可追溯的修复记录]
  REAL -->|否| REVIEW[授权人员复核并记录误报依据]
  REVIEW --> DONE
```

### Quality Profile 与 Quality Gate

Quality Profile 是“查什么”：按语言选择规则、严重程度和参数。以当前实例的 Sonar way 为基础建立团队 Profile，先在代表性项目试点新规则，再推广；尽量利用继承机制，避免长期维护无法跟随升级的大量复制规则。

Quality Gate 是“达到什么才通过”：创建团队 Gate，为新代码配置可靠性、安全性、覆盖率、重复率等条件，并绑定项目。新代码定义是“比较谁”：商业版长期分支可参照 `production`，MR 以目标分支计算；主分支可按上一个发布版本或指定分析设置基线。每次发布才更新项目版本，不要每次构建都生成新的 `sonar.projectVersion`，否则基线会不断漂移。

修改规则、Gate、排除范围或基线应记录变更原因、审批人和生效项目；先重跑代表性项目评估影响。部分 Gate 指标和小变更豁免因版本不同而不同，必须查看实际实例可配置项。

### 用户、角色与权限

- 开发者：浏览其负责项目、执行修复；一般不授予修改全局门禁与规则的权限。
- 项目管理员：维护项目配置、受控处理问题状态；定期审查排除配置。
- 质量管理员：管理团队 Profile、Gate、新代码策略与例外登记。
- 系统管理员：升级、认证、插件和全局权限；至少保留一个受控应急管理员。
- CI 身份：仅扫描指定项目；只读审计身份负责报告导出和健康查询。

使用组和权限模板为新项目赋权，避免逐人授权遗漏。离职撤权、Token 到期和权限审计纳入运维流程。

## Jenkins 与 SonarQube 集成

### 插件与连接准备

安装并固定经验证的 Jenkins 插件版本：Pipeline、Git、Credentials Binding、JUnit、SonarQube Scanner for Jenkins；GitLab 事件可使用与团队版本兼容的 GitLab Branch Source，另装 HTTP Request 用于本文状态回传。插件与 Jenkins Controller JDK 兼容性独立核验。

在 Manage Jenkins → Tools 配置 `jdk8`、`jdk21`、`maven-3.9`；工具目录必须在 Agent 可用，JDK 8 使用组织维护的安全补丁版本。在 System → SonarQube servers 添加名称 `sonarqube`、URL `https://sonar.example.com` 和 Secret text 凭据 `sonar-analysis-token`。

本例使用 Maven Scanner 插件，无需另装 CLI Scanner。全局 Scanner CLI 安装配置只适用于实际调用 `sonar-scanner` 的任务。

| Credentials ID | 类型 | 用途 |
| --- | --- | --- |
| `sonar-analysis-token` | Secret text | SonarQube 项目分析 |
| `sonar-webhook-secret` | Secret text | 校验质量结果回调 |
| `gitlab-status-token` | Secret text | GitLab 项目机器人 API Token，仅目标项目 |
| Git checkout credential | SSH key/项目读凭据 | 由 Multibranch SCM 配置使用 |

GitLab Token 通常需要 API scope，使用专用项目身份及最低可用角色，避免个人管理员凭据。不要向来自不可信 fork 的任意 Jenkinsfile 暴露这些凭据；生产应将质量流水线放在受保护共享库或受信任配置中，避免开发者修改 Jenkinsfile 跳过 Gate。

### Java 8 构建与扫描 JDK 分离

Java 8 是项目源码与运行环境要求，不意味着 SonarQube Server、Jenkins 或 Scanner 必须运行在 Java 8。

| 任务 | 本文运行时 | 原因 |
| --- | --- | --- |
| 编译、单测、打包 | JDK 8 + Maven 3.9.x | 保持与现有应用运行行为一致 |
| Maven 扫描调用 | JDK 21 | 满足新扫描器运行时要求 |
| Scanner 理解项目标准库 | `sonar.java.jdkHome=JDK8路径` | 避免按 JDK 21 API 错判 Java 8 代码 |
| SonarQube Docker | 镜像自带运行时 | 不使用宿主机项目 JAVA_HOME |
| Jenkins Controller/Agent | 对应 Jenkins 支持的 JDK | 与 shell 内执行 Maven 的 JDK 分开 |

Maven Scanner 5.x 支持自动 JRE provisioning。本文显式设置 `sonar.scanner.skipJreProvisioning=true`，让组织配置的 JDK 21 执行扫描，便于统一证书和离线环境管理。升级时核对固定插件版本与 Server 是否兼容，不使用无版本的插件调用。官方说明：[Maven Scanner](https://docs.sonarsource.com/sonarqube-server/analyzing-source-code/scanners/sonarscanner-for-maven)、[扫描运行时要求](https://docs.sonarsource.com/sonarqube-server/analyzing-source-code/scanners/scanner-environment/general-requirements)。

下图展示同一份提交在两种 JDK 下的职责分工。构建阶段留下字节码和覆盖率文件，扫描阶段读取这些产物；切换扫描 JDK 不会把应用运行环境升级为 Java 21。

```mermaid
flowchart LR
  COMMIT[同一提交和工作区] --> BUILD[JDK 8：Maven clean verify]
  BUILD --> BYTE[Java 8 字节码]
  BUILD --> XML[JaCoCo XML 与测试报告]
  BYTE --> SCAN[JDK 21：Maven sonar]
  XML --> SCAN
  API[JDK 8 标准库] -->|sonar.java.jdkHome| SCAN
  SCAN --> SERVER[SonarQube 后台计算]
  SERVER --> GATE[本次任务的 Quality Gate]
```

### Maven 与 JaCoCo 配置

以下片段合并到现有单模块 Spring Boot 2.7.x POM，不要覆盖项目原有依赖。Spring Boot 父 POM 继续使用团队已验证的 2.7.x 补丁版本。所有版本都是固定参考值，正式使用前按漏洞与兼容策略更新。

```xml
<properties>
    <java.version>1.8</java.version>
    <maven.compiler.source>1.8</maven.compiler.source>
    <maven.compiler.target>1.8</maven.compiler.target>
    <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
</properties>

<!-- 若已有 spring-boot-starter-test，通常不需要重复声明。 -->
<dependencies>
    <dependency>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-test</artifactId>
        <scope>test</scope>
    </dependency>
</dependencies>

<build>
    <plugins>
        <plugin>
            <groupId>org.apache.maven.plugins</groupId>
            <artifactId>maven-surefire-plugin</artifactId>
            <version>3.2.5</version>
            <configuration>
                <failIfNoTests>true</failIfNoTests>
            </configuration>
        </plugin>
        <plugin>
            <groupId>org.jacoco</groupId>
            <artifactId>jacoco-maven-plugin</artifactId>
            <version>0.8.12</version>
            <executions>
                <execution>
                    <id>coverage-agent</id>
                    <goals><goal>prepare-agent</goal></goals>
                </execution>
                <execution>
                    <id>coverage-report</id>
                    <phase>verify</phase>
                    <goals><goal>report</goal></goals>
                </execution>
            </executions>
        </plugin>
    </plugins>
</build>
```

`prepare-agent` 为测试 JVM 注入覆盖采集器；`verify` 阶段生成 `target/site/jacoco/jacoco.xml`。若已有自定义 Surefire `argLine`，使用 JaCoCo 文档要求的延迟替换方式保留 agent 参数，不能覆盖它。不要关闭测试 fork 后还期待 agent 正常采集。

集成测试另配 Failsafe 的 `integration-test` 和 `verify`，使失败能够阻断构建。多模块项目先 `clean install`，再在同一工作区扫描；覆盖率用各模块 XML 或单独 `report-aggregate` 模块生成聚合 XML，并指向真实路径，不能把单模块示例直接套用。

### Webhook 设置

在 SonarQube Administration → Configuration → Webhooks 创建：

```text
Name: jenkins-quality
URL: https://jenkins.example.com/sonarqube-webhook/
Secret: 与 Jenkins sonar-webhook-secret 完全一致
```

末尾 `/` 必须保留。如果 Jenkins 部署在 `/jenkins` 上下文，URL 必须包含该前缀。Webhook 由 SonarQube 服务端发往 Jenkins，测试方向不能只检查 Jenkins 能否访问 SonarQube。代理与认证策略要允许插件端点接收回调，并校验共享密钥。配置依据：[Jenkins pipeline pause](https://docs.sonarsource.com/sonarqube-server/2025.2/analyzing-source-code/ci-integration/jenkins-integration/pipeline-pause)。

### 当前 Community Build 的扫描配置

在 SonarQube 项目中将主分支名称设置为 `production`。下面阶段放在同一 Agent、同一工作区的 Java 8 `clean verify` 成功之后；仅在 production 分支执行，MR 与 hotfix 分支不向同一项目上传分析。工具名称和凭据沿用本章前述配置。

```groovy
stage('Community production scan') {
    when {
        allOf {
            branch 'production'
            not { changeRequest() }
        }
    }
    steps {
        script {
            def scannerJdk = tool(name: 'jdk21', type: 'hudson.model.JDK')
            def projectJdk = tool(name: 'jdk8', type: 'hudson.model.JDK')
            def mavenHome = tool(name: 'maven-3.9', type: 'hudson.tasks.Maven$MavenInstallation')
            withEnv(["JAVA_HOME=${scannerJdk}", "PROJECT_JDK=${projectJdk}",
                     "PATH+SCAN=${scannerJdk}/bin:${mavenHome}/bin"]) {
                withSonarQubeEnv('sonarqube') {
                    withCredentials([string(credentialsId: 'sonar-analysis-token', variable: 'SONAR_TOKEN')]) {
                        sh '''
                            set +x
                            test -s target/site/jacoco/jacoco.xml
                            mvn -B -ntp \
                              org.sonarsource.scanner.maven:sonar-maven-plugin:5.0.0.4389:sonar \
                              -Dsonar.projectKey=team:order-service \
                              "-Dsonar.host.url=$SONAR_HOST_URL" \
                              "-Dsonar.java.jdkHome=$PROJECT_JDK" \
                              -Dsonar.scanner.skipJreProvisioning=true \
                              -Dsonar.coverage.jacoco.xmlReportPaths=target/site/jacoco/jacoco.xml
                        '''
                    }
                }
            }
        }
    }
}
stage('Community production gate') {
    when {
        allOf {
            branch 'production'
            not { changeRequest() }
        }
    }
    steps {
        timeout(time: 15, unit: 'MINUTES') {
            script {
                def gate = waitForQualityGate(webhookSecretId: 'sonar-webhook-secret')
                if (gate.status != 'OK') {
                    error("production Quality Gate 未通过：${gate.status}")
                }
            }
        }
    }
}
```

这两个阶段不传 `sonar.branch.name` 或 `sonar.pullrequest.*`。`when` 条件在扫描和等待阶段必须一致，避免 MR 未扫描却等待不存在的任务。production Gate 失败应阻止后续发布，但它无法撤销已经完成的合并。

MR 流水线应单独运行单元测试、覆盖率阈值检查与团队选定的静态/依赖扫描，再回传这些检查的真实状态。不要直接删除下方商业版示例的扫描阶段后仍把 MR 成功标注为“SonarQube Gate 通过”。若必须在合并前执行 SonarQube 原生 MR Gate，需要支持该功能的商业版。

### 商业版参考 Jenkinsfile：分支与 MR 分析

前提：受信任的 GitLab Multibranch Pipeline，Agent 标签 `java-quality`，完整 Git 历史，`CHANGE_ID` 为 MR IID，`CHANGE_BRANCH` 为源分支，`CHANGE_TARGET` 为目标分支。本例分析源分支 HEAD；SCM 必须配置为构建 MR 源提交，不能把临时合并提交的结果冒充源 SHA。若采用 merged-result 构建，需要另外传递真实源 SHA，并绑定对应 GitLab MR pipeline。

以下 `GITLAB_PROJECT_ID` 是 GitLab 数字项目 ID；`SONAR_PROJECT_KEY` 应先在平台创建并将主分支设置为 `production`。只在商业版运行下列分支/MR 参数。HTTP Request 插件发送状态，非 2xx 会失败；示例不包含部署阶段，发布任务应另行绑定合并后的 `production` 提交。

```groovy
// 单仓库、受信任 Multibranch Pipeline 参考实现。
// GitLab 多流水线场景应额外绑定 pipeline_id，详见“GitLab 分支管理与质量门禁”章节。
def reportGitLab(String state) {
    withCredentials([string(credentialsId: 'gitlab-status-token', variable: 'GL_TOKEN')]) {
        def ref = env.CHANGE_BRANCH ?: env.BRANCH_NAME
        def fields = [state: state, name: 'jenkins/quality', ref: ref,
                      target_url: env.BUILD_URL, description: 'Build, tests and quality gate']
        def body = fields.collect { k, v ->
            "${k}=" + java.net.URLEncoder.encode(v.toString(), 'UTF-8')
        }.join('&')
        httpRequest(
            url: "${env.GITLAB_URL}/api/v4/projects/${env.GITLAB_PROJECT_ID}/statuses/${env.COMMIT_SHA}",
            httpMode: 'POST', contentType: 'APPLICATION_FORM', requestBody: body,
            customHeaders: [[name: 'PRIVATE-TOKEN', value: env.GL_TOKEN, maskValue: true]],
            validResponseCodes: '200:299', consoleLogResponseBody: false, timeout: 30
        )
    }
}

pipeline {
    agent none
    options {
        skipDefaultCheckout(true)
        disableConcurrentBuilds()
        timestamps()
        timeout(time: 45, unit: 'MINUTES')
    }
    environment {
        GITLAB_URL = 'https://gitlab.example.com'
        GITLAB_PROJECT_ID = '123'
        SONAR_PROJECT_KEY = 'team:order-service'
    }
    stages {
        stage('Build, test and scan') {
            agent { label 'java-quality' }
            steps {
                deleteDir()
                checkout scm
                script {
                    env.COMMIT_SHA = sh(script: 'git rev-parse HEAD', returnStdout: true).trim()
                    if (sh(script: 'git rev-parse --is-shallow-repository', returnStdout: true).trim() == 'true') {
                        error('SCM 必须配置完整克隆；请关闭 shallow clone 后重试')
                    }
                    env.BUILD_JDK = tool(name: 'jdk8', type: 'hudson.model.JDK')
                    env.SCAN_JDK = tool(name: 'jdk21', type: 'hudson.model.JDK')
                    env.MAVEN_HOME = tool(name: 'maven-3.9', type: 'hudson.tasks.Maven$MavenInstallation')
                    reportGitLab('pending')
                    withEnv(["JAVA_HOME=${env.BUILD_JDK}",
                             "PATH+QUALITY=${env.BUILD_JDK}/bin:${env.MAVEN_HOME}/bin"]) {
                        sh 'java -version && mvn -version && mvn -B -ntp clean verify'
                    }
                    sh 'test -s target/site/jacoco/jacoco.xml'
                    withEnv(["JAVA_HOME=${env.SCAN_JDK}",
                             "PATH+QUALITY=${env.SCAN_JDK}/bin:${env.MAVEN_HOME}/bin"]) {
                        withSonarQubeEnv('sonarqube') {
                            // Token 只经环境注入，避免放进命令行参数。
                            withCredentials([string(credentialsId: 'sonar-analysis-token', variable: 'SONAR_TOKEN')]) {
                                sh '''
                                    set +x
                                    set --
                                    if [ -n "${CHANGE_ID:-}" ]; then
                                      set -- "-Dsonar.pullrequest.key=$CHANGE_ID" \
                                        "-Dsonar.pullrequest.branch=$CHANGE_BRANCH" \
                                        "-Dsonar.pullrequest.base=$CHANGE_TARGET"
                                    else
                                      set -- "-Dsonar.branch.name=$BRANCH_NAME"
                                    fi
                                    mvn -B -ntp \
                                      org.sonarsource.scanner.maven:sonar-maven-plugin:5.0.0.4389:sonar \
                                      "-Dsonar.projectKey=$SONAR_PROJECT_KEY" \
                                      "-Dsonar.host.url=$SONAR_HOST_URL" \
                                      "-Dsonar.java.jdkHome=$BUILD_JDK" \
                                      -Dsonar.scanner.skipJreProvisioning=true \
                                      -Dsonar.coverage.jacoco.xmlReportPaths=target/site/jacoco/jacoco.xml \
                                      "$@"
                                '''
                            }
                        }
                    }
                }
            }
            post {
                always {
                    junit testResults: '**/target/surefire-reports/TEST-*.xml', allowEmptyResults: false
                    archiveArtifacts artifacts: '**/target/site/jacoco/**', allowEmptyArchive: true
                }
            }
        }
        stage('Quality Gate') {
            steps {
                timeout(time: 15, unit: 'MINUTES') {
                    script {
                        def gate = waitForQualityGate(webhookSecretId: 'sonar-webhook-secret')
                        if (gate.status != 'OK') {
                            error("Quality Gate 未通过：${gate.status}")
                        }
                    }
                }
            }
        }
        stage('Return success') {
            agent { label 'java-quality' }
            steps {
                script { reportGitLab('success') }
            }
        }
    }
    post {
        unsuccessful {
            script {
                if (env.COMMIT_SHA) {
                    node('java-quality') {
                        reportGitLab(currentBuild.currentResult == 'ABORTED' ? 'canceled' : 'failed')
                    }
                }
            }
        }
    }
}
```

关键设计：

1. 同一 Agent 工作区内先用 Java 8 `clean verify`，再切换 JDK 执行 `sonar`；扫描阶段不能再次 `clean`，否则字节码与覆盖率报告被删除。
2. 测试失败立即退出，JUnit 报告仍归档；没有测试或没有 XML 也失败，防止空报告被误认为成功。
3. Gate 等待阶段没有分配 Agent；依靠 `withSonarQubeEnv` 关联本次 CE 任务，通过 Webhook 恢复等待。
4. 只在所有阶段通过后发布 success；错误、取消、超时都不允许变绿。不要用 `catchError` 吞掉门禁失败后继续部署。
5. `disableConcurrentBuilds` 仅限制当前分支 Job；MR Job 和分支 Job 仍可能重复扫描，需配置分支发现策略消除重复并在 GitLab 层绑定正确 pipeline。
6. 初始 checkout 或状态 API 失败时，可能无法写入 failed；GitLab 的“必须存在并成功的有效流水线”必须保持关闭式失败，不能把状态缺失当通过。

扫描结果通过两个路径展示：SonarQube Web 展示问题与趋势；Jenkins 将质量检查成功/失败回传 GitLab。MR 详细装饰还需要 SonarQube 的 GitLab ALM 连接、项目绑定和独立集成 Token，不能只配 Jenkins 扫描 Token 就期待 MR 中出现详情。

## GitLab 分支管理与质量门禁

> 当前 26.9 Community Build 使用“MR 独立 CI 检查 → 审批合并 → production SonarQube 扫描 → 发布门禁”。下方合并前 SonarQube Gate 流程图属于商业版目标流程。

### 推荐流程

```mermaid
flowchart TD
  A[创建 feature 或 hotfix 分支] --> B[提交代码并创建 MR 到 production]
  B --> C[GitLab Webhook 触发 Jenkins]
  C --> D[绑定当前源 SHA 并回传 pending]
  D --> E[编译、测试、覆盖率、静态分析]
  E --> F{质量门禁通过?}
  F -->|否| X[failed，修复后提交新 SHA]
  X --> D
  F -->|是| G[当前有效流水线 success]
  G --> H{独立审批至少一人且讨论解决?}
  H -->|否| I[保持不可合并]
  H -->|是| J[GitLab 允许合并 production]
  J --> K[production 再构建与分析]
  K --> L[发布审批与部署]
```

审批可以与构建并行进行，但合并必须同时满足所有条件。分析源提交通过，不证明与最新目标分支组合后一定正确；高风险仓库采用 rebase 后重跑、merged-result pipeline 或 merge train，并核对 GitLab 许可。

### GitLab 配置与防绕过

| 控制项 | 推荐配置 | 解决的问题 |
| --- | --- | --- |
| Protected Branch：production | Allowed to push and merge/直接 push 权限设为 No one，合并授予受控角色 | 防止直接推送绕过 MR |
| 强推 | 关闭 force push | 保留提交与审计历史 |
| MR 目标 | `production`，禁止作者自行完成全部审批 | 独立审核 |
| Approval Rules | 至少 1 名独立审批，禁止覆盖规则，新增提交后重置审批 | 防止审查旧代码后换入新提交 |
| Merge checks | Pipelines must succeed；不可将 skipped 当成功；要求讨论解决 | 检查失败或未执行时阻断 |
| Webhook | Push、MR 事件，配置 secret 与重试/去重 | 保证新 SHA 必定触发 |
| CI 配置保护 | Jenkinsfile/共享库和状态凭据由平台团队控制 | 防止自行移除扫描步骤 |
| 审计 | 记录审批、SHA、Gate、构建 URL、例外工单 | 追踪谁在何种证据下合并 |

保护分支规则有通配符交叠时，必须检查最终有效权限；管理员依然能够修改设置，组织级防绕过还依赖角色分离和审计。

**GitLab 版本与授权是前提。** Free 有外部提交状态能力，但不能据此推断能强制“一人审批”；原生 required Approval Rules 需要 Premium/Ultimate。Free 版中只写团队规范无法实现强制审批；需要升级授权，或让唯一有合并权限的受控机器人在核验独立审核证据后合并。机器人方案需要额外实现与审计，本文 Jenkinsfile不实现自动合并。[审批规则](https://docs.gitlab.com/user/project/merge_requests/approvals/rules/)、[外部提交状态](https://docs.gitlab.com/ci/ci_cd_for_external_repos/external_commit_statuses/)。

### Pipeline Status 不等于任意一个绿色徽标

Jenkins 写入 Commit Status 后，GitLab 会将外部任务关联到已有流水线或创建外部流水线。若同一 SHA 同时有 branch、MR、外部流水线，状态可能落在 MR 实际不采用的流水线上；“界面有绿色 Jenkins 图标”不能证明合并门禁完整。

生产必须选择并验收以下一种路径：

- **单外部流水线路径**：Jenkins 是唯一 CI 来源，关闭重复的 GitLab CI pipeline，验证外部流水线与当前 MR 关联；检查未触发、pending、failed、canceled 和无状态时都不能合并。本文 Jenkinsfile 的直接 API 示例针对这一试点路径。
- **明确 pipeline ID 路径**：平台受信任的 GitLab MR 流水线创建后，将其 `pipeline_id`、项目 ID、源 SHA、ref 可信地传给 Jenkins；状态回写 API 同时传 `pipeline_id`，最终桥接任务在同一流水线中等待 Jenkins 结果且 `allow_failure: false`。桥接不能触发后立即成功，也不能占用一个 Runner 再让 Jenkins等待该 Runner。
- **External status check 路径**：GitLab Ultimate 可配置专用外部检查并要求成功；按当前 MR 最新源 SHA 调用对应 API。此功能不同于普通 Commit Status，Jenkinsfile 的 `/statuses/:sha` 调用不会自动满足它。

如果选择直接 API 路径，上线前先证明失败确实阻断合并；验证不通过就改用明确 pipeline ID 或受控合并服务，不通过取消“Pipelines must succeed”来解决关联问题。参考：[外部状态检查](https://docs.gitlab.com/user/project/merge_requests/status_checks/)、[状态检查 API](https://docs.gitlab.com/api/status_checks/)。

### SonarQube 免费与商业能力

| 能力 | Community Build 参考能力 | Server Developer 及以上 |
| --- | --- | --- |
| 单一主分支分析 | 支持，将主分支设置为 production | 支持 |
| 同项目多分支分析 | 当前版本不支持 | 支持，核对版本和许可 |
| MR 分析、差异结果与装饰 | 本文不作为免费方案依赖 | 支持，需配置 GitLab 项目绑定 |
| 使用 branch/pullrequest 参数 | 不支持的版本会报错 | 按受支持参数使用 |
| 合并前风险控制 | 本地工具/CI 独立检查 + 人审 | MR 分析 + Gate + 人审 |

Community Build 功能会演进，最终以安装版本的 [官方对照表](https://docs.sonarsource.com/sonarqube-community-build/feature-comparison-table)为准，不能把 Community Build、旧 Community Edition 和 Cloud 免费套餐混为一谈。

免费路线：MR 阶段使用 JUnit、JaCoCo check、Checkstyle/PMD/SpotBugs、安全扫描等独立 CI 门禁，回传 Jenkins 最终状态；合并后仅对 `production` 执行 SonarQube 分析，移除全部 `sonar.branch.*` 与 `sonar.pullrequest.*` 参数。**这不能提供等价的合并前 SonarQube MR Gate**。若团队硬性要求合并前 SonarQube 差异门禁，应选择具备该能力的许可。不要让所有热修复轮流覆盖同一个主分支分析，也不要把每个分支建成项目后宣称等价 MR 分析。

### 热修复与失败处理

从最新 `production` 创建 `hotfix/工单号-简述`，只提交最小必要修复；创建目标为 `production` 的 MR，执行相同测试、扫描和至少一人独立审批。通过后合并，针对合并后的生产提交构建不可变制品并发布，再把修复同步到其他活跃分支。

失败分三类：真实代码问题由开发者修复并重跑；平台故障由 CI 管理员恢复且保持阻断；确需带风险发布的紧急事件执行“企业落地实践”章节例外程序。紧急不等于删除 Gate、放开生产分支 push 或把 failed 手工改成 success。

### 必须通过的合并验收

1. 故意制造一条阻断问题：Jenkins failed，MR 不可合并。
2. 单测失败、无覆盖报告、Token 失效：均不可合并。
3. SonarQube 停机或 Webhook 丢失：等待超时，不可合并。
4. 在已通过 MR 上再推一个坏提交：旧 SHA 的 success 不得放行新 SHA。
5. 无人审批、作者自批、直接 push、强推：按团队规则被拒绝。
6. 验证分支流水线成功不能覆盖失败的 MR 流水线；晚到的旧任务结果不影响当前提交。
7. 修改 Jenkinsfile 尝试跳过检查：受信任策略仍执行必需检查。

## 质量标准设计

### 可落地的初始指标

以下是团队建议起点，不是 SonarQube 所有版本的默认门禁。选用 Standard 或 MQR 后，按实例实际可用条件配置；无法直接配置的条件由 Jenkins 独立检查，并纳入最终状态。

| 指标 | 定义/计算方式 | 建议阈值 | 使用场景与执行位置 |
| --- | --- | --- | --- |
| 新增阻断级问题 | 新代码范围内严重程度为 Blocker 的问题计数；按当前模式定义 | 0 | 高风险缺陷底线；Gate 可用条件或受控 API 检查 |
| 新增严重漏洞 | 新代码中达到团队高风险等级的已确认漏洞计数 | 0 | 安全底线；不要把 Hotspot 直接算漏洞 |
| 新代码覆盖率 | SonarQube 对新可执行行和条件的组合覆盖计算 | ≥80%，支付等关键模块建议 ≥90% | Gate；关键业务另检查断言与场景 |
| 新代码重复率 | 新代码重复行 / 新代码有效行 | ≤3% | Gate，防止复制业务逻辑 |
| 单元测试通过率 | 成功测试 / 实际执行测试；skipped 单列 | 100%，失败/错误为 0，禁止无测试假通过 | Maven/Jenkins 阻断，不能只依赖 Sonar Gate |
| 新代码可靠性评级 | 当前模式对新可靠性问题的严重程度映射 | A | Gate，不把低优先级 Bug 当然视为可放行 |
| 新代码安全性评级 | 当前模式对新安全问题的严重程度映射 | A | Gate，仍需 SCA 和权限审查 |
| 新代码可维护性评级 | 按新代码债务比率映射 A–E | A | Gate；审查复杂热点 |
| 新安全热点评审率 | 已评审新热点 / 新热点总数 | 100% | Gate 支持时启用，保留评审证据 |

无测试时通过率无定义，不能算 100%。对没有可覆盖代码或没有热点的变更，遵循实际平台“不适用”语义，并通过 MR 审核确认原因。

### 评级与计算边界

Standard Experience 的可靠性与安全性评级通常由最严重的 Bug/漏洞决定：无问题 A，Minor B，Major C，Critical D，Blocker E。MQR 则使用对相应软件质量的影响严重程度：Info 仍可为 A，Low B，Medium C，High D，Blocker E。模式切换后必须重验 Gate，不能将传统 Critical 与新 High 直接视为完全等价。

可维护性债务比率为：估计修复成本 / 估计开发成本；开发成本通常按有效代码行数乘每行配置成本估计。默认 A 档约为债务比率不超过 5%；后续 B、C、D、E 档随比例升高。边界、度量键和可配置项以当前实例为准。它是工具估计，不是可直接用于排期的真实人天。

例如 100 行新代码，按每行 30 分钟估算开发成本为 3000 分钟；规则估计修复成本 90 分钟，债务比率为 3%。评级可能为 A，但一个影响资金正确性的复杂分支依然需要人工重点审查。

小变更可能因平台的少量新代码豁免不参与覆盖率/重复率门禁。验收时检查具体阈值和配置，不能用增加小提交绕过测试。`coverage exclusions` 只排除覆盖度量，`sonar.exclusions` 会排除分析；两者均需受控，不能把业务包整体排除。

### 新增与历史代码分治

- 新项目：从第一天启用 Gate、单测和至少一人审批，建立生产主分支首次分析。
- 存量项目：先冻结基线，保证新增代码达标；历史严重漏洞仍按风险优先修复，不能因“不属于新增”而永久搁置。
- 历史治理：按外部暴露面、业务影响、修改频率、事故关联排优先级，每个迭代安排容量。
- 发布治理：长期分支基线与发布事件一致；不要为变绿不断重置基线，也不要用日期窗口掩盖逾期问题。

## 运维管理与故障排查

### 监控与定位入口

监控宿主机和容器 CPU、RSS、OOM、磁盘、inode、PG 库大小与连接数；应用层观察 HTTP 可用性、CE 队列长度、任务失败率、处理时长、Webhook 成功率和证书有效期。JVM/Prometheus 集成因版本和授权而异，先使用官方受支持的 API 与基础设施监控，不随意安装未知 exporter 插件。

在 `/opt/sonarqube` 执行：

```bash
docker compose ps
docker stats --no-stream
df -h
df -i
docker compose logs --since=30m sonarqube
docker compose logs --since=30m db
docker compose exec sonarqube sh -c \
  'tail -n 100 /opt/sonarqube/logs/sonar.log /opt/sonarqube/logs/web.log /opt/sonarqube/logs/ce.log /opt/sonarqube/logs/es.log'
docker compose exec -T db psql -U sonar -d sonarqube -c \
  'SELECT pg_size_pretty(pg_database_size(current_database()));'
```

`sonar.log` 看进程生命周期，`web.log` 看启动、认证和数据库连接，`ce.log` 看后台计算，`es.log` 看搜索索引与资源问题。日志需轮转、集中采集并脱敏；不要长期启用 DEBUG。

### 现象 → 原因 → 定位 → 解决

| 现象 | 常见原因 | 定位命令/入口 | 解决方案 |
| --- | --- | --- | --- |
| 容器反复重启 | JVM 启动失败、系统参数不足 | `docker compose logs --tail=200 sonarqube`，`sysctl vm.max_map_count` | 修正前置参数、权限或镜像配置，保留启动检查 |
| ES 启动报 mmap/句柄不足 | 宿主机映射数或 ulimit 不足 | `docker compose exec sonarqube sh -c 'ulimit -n; ulimit -u'` | 提升宿主机与容器限制，重建容器验证 |
| 容器 exit 137 | OOM 或外部 SIGKILL | `docker inspect --format '{{.State.OOMKilled}} {{.State.ExitCode}}' "$(docker compose ps -aq sonarqube)"` | 区分宿主机/容器 OOM，按进程实测调整内存 |
| ES 写入失败/索引异常 | 磁盘水位、I/O 或索引损坏 | `df -h`、`df -i`、`es.log` | 扩容或按保留策略清理日志，必要时按官方流程重建索引 |
| PG 连接失败 | 密码、网络、连接数、库不可用 | `docker compose logs db`，`docker compose exec db pg_isready -U sonar -d sonarqube` | 校验实际数据库密码和连接配置，排查连接上限 |
| 改 .env 密码后认证失败 | PG 已有卷，初始化变量不再修改库内密码 | `web.log` 的认证错误、检查变更记录 | 受控修改 PG 角色密码并同步配置，不删除数据卷 |
| 数据库存储持续增长 | 分析频率、历史保留、分支和日志积累 | 下方 PG 查询、平台历史清理配置 | 调整 housekeeping 与非活跃分支清理，监控增长，不直接删业务表 |
| 扫描越来越慢 | 重复全量构建、依赖下载、浅克隆、资源争用 | Jenkins 阶段耗时、Scanner 日志、`docker stats` | 缓存 Maven/Scanner 下载、保留完整 Git 历史、合理排除生成代码 |
| Jenkins 无法连接平台 | DNS、代理、TLS、错误 localhost | 从实际 Agent 执行 `curl --fail https://sonar.example.com/api/system/status` | 修复对应网络方向和 CA，核对地址 |
| Scanner 401/403 | Token 过期、错误项目、缺分析权限 | 凭据记录、扫描日志、项目 Execute Analysis 权限 | 轮换 Token 并校验项目；不要输出 Token |
| Webhook 失败 | 错路径、缺末尾斜杠、代理拦截、密钥不符 | SonarQube Webhook 最近投递详情、Jenkins 日志 | 验证 Sonar 服务端到 Jenkins 的连通和签名 |
| Gate 一直等待 | CE 排队、回调丢失、任务 ID 未关联 | `report-task.txt`、Background Tasks、`ce.log` | 按本次 ceTaskId 定位，修复回调，保留等待超时 |
| Scanner 成功但后台失败 | CE 内存、数据库、插件错误 | Background Tasks 的错误详情、`ce.log` | 先修复平台原因，再重扫同一 SHA，不读取上次 Gate 代替 |
| 安装插件后不能启动 | API/版本不兼容、重复 JAR | `web.log`、插件目录与兼容矩阵 | 停服务，移除新插件，恢复已验证版本 |
| 覆盖率为 0/缺失 | 未运行测试、XML 路径错、字节码不匹配 | `test -s target/site/jacoco/jacoco.xml`，扫描导入日志 | 同一工作区先 verify 后 scan，修复 agent 参数和路径 |
| 扫描 UnsupportedClassVersionError | Scanner 或某 Maven 插件运行 JDK 太旧 | `java -version`、`mvn -version`、错误栈 | 分离 Java 8 构建与受支持扫描 JDK |

容器 PID/ID 命令中的命令替换仅获取本 Compose 服务标识，不应在日志中拼接秘密。PG 大表与连接定位：

```bash
docker compose exec -T db psql -U sonar -d sonarqube -c \
  "SELECT relname, pg_size_pretty(pg_total_relation_size(relid)) AS size
   FROM pg_catalog.pg_statio_user_tables
   ORDER BY pg_total_relation_size(relid) DESC LIMIT 10;"
docker compose exec -T db psql -U sonar -d sonarqube -c \
  'SELECT state, count(*) FROM pg_stat_activity GROUP BY state;'
```

### 用任务 ID 定位门禁

从 Jenkins 保留的 `report-task.txt` 找到 `ceTaskId` 和 `ceTaskUrl`；Maven 默认输出目录可能随 Scanner 版本变化，可查 `target/sonar` 或 `.scannerwork`，也可以从控制台任务 URL 定位。不要把后台任务“成功”与 Gate “OK”混为一谈。

```bash
# 在运维 shell 中以只读身份输入，避免将 Token 写入历史。
read -r -s -p 'Sonar read token: ' SONAR_READ_TOKEN
printf '\n'
export SONAR_READ_TOKEN
CE_TASK_ID=REPLACE_WITH_CURRENT_TASK_ID
curl --fail --silent --show-error \
  -H "Authorization: Bearer $SONAR_READ_TOKEN" \
  "https://sonar.example.com/api/ce/task?id=$CE_TASK_ID"
# 从 SUCCESS 响应取出 analysisId，再查该分析，而非仅按 projectKey 查最新结果。
ANALYSIS_ID=REPLACE_WITH_ANALYSIS_ID
curl --fail --silent --show-error \
  -H "Authorization: Bearer $SONAR_READ_TOKEN" \
  "https://sonar.example.com/api/qualitygates/project_status?analysisId=$ANALYSIS_ID"
unset SONAR_READ_TOKEN
```

这是交互运维示例，Header 仍可能对同机高权限进程可见；CI 使用受控凭据与插件，禁止 shell trace。API 与权限以实例 `/web_api` 文档为准。

### 性能与维护策略

先记录“编译、测试、扫描、排队、后台处理”各段耗时，再决定优化对象。依赖下载慢就优化仓库与缓存，CE 排队慢就治理触发频率与后台能力，不通过跳测试或忽略 Gate 缩短耗时。

每日检查服务、磁盘、备份、失败任务；每周检查 CE 积压、Token 到期、数据库增长；每月评估补丁、插件、权限和误报率；每季度恢复演练并重新评估容量。缓存不应包含跨信任边界可执行的未校验产物，构建仍保留 `clean` 防止旧覆盖率混入。

## 企业落地实践

### 分阶段实施

| 阶段 | 主要行动 | 完成标准 |
| --- | --- | --- |
| 第 1 阶段：建立事实 | 选 1–2 个代表性项目，部署平台、固定版本、建立基线 | 能关联提交、测试和分析；备份可恢复 |
| 第 2 阶段：新增代码门禁 | 启用新代码标准，完善凭据与 MR 规则 | “GitLab 分支管理与质量门禁”章节负向验收全部通过 |
| 第 3 阶段：推广与债务治理 | 分批接入项目、安排高风险债务清理 | 项目有责任人、规则一致、例外可追溯 |
| 第 4 阶段：持续改进 | 复盘逃逸缺陷、误报、等待时间和使用成本 | 根据证据调整规则，避免指标形式化 |

### 新项目准入与存量治理

新项目准入要求：仓库归属明确、项目 Key 稳定、受保护 `production`、必需检查与独立审批、测试与覆盖报告、负责人和备份恢复责任人、最小权限 CI 身份、禁止不受控排除。

存量项目先盘点代码规模、严重漏洞、事故热点、规则噪声与测试能力。把历史问题分成“立即修复的风险”“随业务改动治理的债务”“确认为误报的问题”，为每项记录负责人、期限和验证方式。高风险问题不能仅靠一张整体 A 评级结案。

### 职责分工

| 角色 | 必须承担的责任 | 交付证据 |
| --- | --- | --- |
| 研发人员 | 写测试、修复新增问题、解释风险和排除项 | MR、测试报告、修复提交 |
| 代码审核人员 | 审查业务、权限、事务、兼容和回滚 | 独立批准与问题解决记录 |
| CI/CD 管理员 | 维护可信流水线、凭据、Webhook、状态关联 | 流水线配置、负向验收记录 |
| 平台运维 | 容量、补丁、日志、备份恢复和故障响应 | 监控、恢复演练、变更单 |
| 质量/安全负责人 | 维护规则和阈值，审核误报与高风险例外 | 规则变更、风险接受记录 |
| 项目负责人 | 为债务安排容量并跟踪整改 | 迭代计划、逾期升级记录 |

### 质量例外处理

例外仅用于有明确业务必要性的情况，不能成为日常绕过流程。申请必须包含工单、精确提交 SHA、受影响服务、失败规则与原因、风险评估、补偿测试、回滚方案、整改责任人与到期日。由独立技术负责人批准；安全风险增加安全负责人审批，生产紧急事件关联事故编号。

技术实现优先使用单独受控的例外审批/发布路径，保留原始失败结果并附例外证据。不得修改全局 Gate、删除问题、永久排除目录，或回传虚假的 success。若 GitLab 需特殊合并操作，由受控角色执行并记录审计；例外合并后立即建立补偿任务，到期未修复升级处理。

### 债务与指标持续改进

每个迭代保留明确治理容量，按“风险 × 暴露面 × 变更频率”排序，而不是按最容易关闭的异味数量排序。修复要有测试与新分析验证；避免将重构和大规模业务变更混在一个难以审查的 MR。

团队每月关注：新增高风险问题、生产逃逸缺陷、门禁失败原因、误报率、构建/排队耗时、例外频次与逾期率、关键模块测试能力。规则升级导致的问题数量增加要单独解释，不能当作团队质量突然下降。

团队基础规范：生产改动必须经 MR；至少一人独立审批；必需检查针对最新提交；失败与状态缺失保持阻断；Token 不入库；规则、排除和基线受控；例外有期限；发布制品关联生产提交；人工审查不以绿色门禁代替。

### 上线验收清单

- 部署：HTTPS、匿名权限、持久卷、资源限制、健康监控、证书续期完成验证。
- 扫描：Java 8 构建与扫描 JDK 分离正确，字节码、XML、提交 SHA 一致。
- 门禁：故意失败样例、无测试、平台停机、超时均阻断，旧 SHA 不放行新提交。
- 合并：分支保护、独立审批、可信 CI、正确流水线关联生效。
- 运维：数据库备份可恢复，升级回滚经过演练，插件和 Token 有维护责任人。
- 治理：存量基线、风险清单、例外审批与技术债务计划已建立。
