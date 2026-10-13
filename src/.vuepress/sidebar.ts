import {sidebar} from "vuepress-theme-hope";

const roadmapChildren = [
    {text: "TypeScript", link: "typescript"},
    {text: "Python", link: "python"},
    {text: "SQL", link: "sql"},
    {text: "Linux", link: "linux"},
    {text: "Git", link: "git"},
    {text: "Docker", link: "docker"},
    {text: "Kubernetes", link: "kubernetes"},
    {text: "MySQL", link: "mysql"},
    {text: "Redis", link: "redis"},
    {text: "Nginx", link: "nginx"},
    {text: "Spring Boot", link: "spring-boot"},
    {text: "React", link: "react"},
    {text: "Vue", link: "vue"},
    {text: "数据结构与算法", link: "data-structures-algorithms"},
    {text: "计算机网络", link: "computer-network"},
    {text: "操作系统", link: "operating-system"},
    {text: "数据库原理", link: "database-principles"},
    {text: "设计模式", link: "design-patterns"},
    {text: "系统设计", link: "system-design"},
    {text: "微服务", link: "microservices"},
    {text: "DevOps", link: "devops"},
    {text: "AI / LLM", link: "ai-llm"},
    {text: "数学基础", link: "math-foundation"},
    {text: "软件工程", link: "software-engineering"},
    {text: "架构设计", link: "architecture-design"},
    {text: "Java", link: "java"},
    {text: "Go", link: "go"},
    {text: "Rust", link: "rust"},
    {text: "JavaScript", link: "javascript"},
];

// 产品与团队共享侧边栏，切换页面时保留两个栏目入口。
const productTeamSidebar = [
    {text: "产品说", icon: "lightbulb", link: "/product/"},
    {text: "团队乐", icon: "users", link: "/team/"},
];

export default sidebar({
    "/": false,
    "/about/": false,
    "/login/": false,
    "/source/": [
        {
            text: "Spring 源码",
            prefix: "spring/",
            collapsible: true,
            expanded: true,
            children: [
                "beanfactory-applicationcontext",
            ],
        },
        "spring-boot",
        {
            text: "Dify 源码",
            collapsible: true,
            expanded: true,
            children: [
                {text: "总览", link: "dify"},
                {text: "读源码的第一步", link: "dify/first-step"},
            ],
        },
    ],
    "/articles/": [
        {
            text: "前端",
            prefix: "frontend/",
            collapsible: true,
            expanded: true,
            children: [
                "it-career-growth",
                {text: "前端-重新认识", link: "rediscover-frontend"},
                {text: "前端-我准备怎样重新学习前端", link: "relearn-frontend"},
                {text: "前端-浏览器知识", link: "browser"},
            ],
        },
        {
            text: "Figma",
            prefix: "figma/",
            collapsible: true,
            expanded: true,
            children: [

                "b-end-design/what-is-b-end",
                "b-end-design/b-end-process",
                "b-end-design/b-end-product-manager",
                "b-end-design/ux-designer",
                "b-end-design/b-end-experience-designer",
                "b-end-design/b-end-size",
            ],
        },
        {
            text: "微服务实践",
            prefix: "microservices-practice/",
            collapsible: true,
            expanded: true,
            children: [
                "",
                {text: "Spring Boot 基础", link: "chapter-02-spring-boot-basics"},
                {text: "微服务的拆分与编写", link: "chapter-03-service-splitting"},
                {text: "Spring Cloud Alibaba 介绍", link: "chapter-04-spring-cloud-alibaba"},
                {text: "服务发现 Nacos", link: "chapter-05-nacos-discovery"},
                {text: "实现负载均衡 Ribbon", link: "chapter-06-ribbon-load-balancing"},
                {text: "声明式 HTTP 客户端 Feign", link: "chapter-07-feign-client"},
                {text: "服务容错 Sentinel", link: "chapter-08-sentinel"},
                {text: "消息驱动 RocketMQ", link: "chapter-09-rocketmq"},
                {text: "API 网关 Spring Cloud Gateway", link: "chapter-10-gateway"},
                {text: "用户认证与授权", link: "chapter-11-authentication-authorization"},
                {text: "配置管理 Nacos", link: "chapter-12-nacos-config"},
                {text: "调用链监控 Sleuth", link: "chapter-13-sleuth-tracing"},
                {text: "业务功能完善", link: "chapter-14-business-completion"},
                {text: "既有代码优化与改善", link: "chapter-15-code-optimization"},
                {text: "多维度微服务监控", link: "chapter-16-observability"},
                {text: "融合异构微服务", link: "chapter-17-heterogeneous-services"},
                {text: "课程总结", link: "chapter-18-summary"},
            ],
        },
        {
            text: "Rust",
            prefix: "rust/",
            collapsible: true,
            expanded: true,
            children: [
                {text: "Rust-变量", link: "variables"},
                {text: "Rust-数据类型", link: "data-types"},
            ],
        },
        {
            text: "Neovim",
            prefix: "neovim/",
            collapsible: true,
            expanded: true,
            children: [
                "",
                {text: "Neovim-从0到1安装与配置结构", link: "install-structure"},
                {text: "Neovim-基础设置与快捷键", link: "basic-keymaps"},
                {text: "Neovim-文件树与搜索", link: "file-tree-search"},
                {text: "Neovim-界面与编辑增强", link: "ui-editing"},
                {text: "Neovim-LSP、补全、诊断、Rust 与 AI", link: "lsp-completion-rust-ai"},
            ],
        },
        {
            text: "IDEA",
            prefix: "IDEA/",
            collapsible: true,
            expanded: true,
            children: [
                "idea-tips",
                "production-debugging",
                "close-port"
            ],
        },
        {
            text: "故障日记",
            prefix: "heisenbug/",
            collapsible: true,
            expanded: true,
            children: [
                "curl-broken",
            ],
        },
        {
            text: "3D",
            prefix: "3d/",
            collapsible: true,
            expanded: true,
            children: [
                "blender/00-入门",
                "blender/01-操作",
                "blender/02-建模操作",
                "blender/03-第一性原理",
                "blender/04-窗口",
                "blender/05-游标和原点",
                "blender/06-坐标系和轴心点",
            ],
        },
    ],
    "/engineering-practice/": [
        {
            text: "团队开发流程",
            prefix: "team-development-process/",
            collapsible: true,
            expanded: true,
            children: [
                "traditional-development",
                "traditional-development-testing",
                "agile-theory",
                "extreme-programming",
                "scrum",
                "kanban",
                "tdd",
                "ddd",
            ],
        },
        {
            text: "23 种设计模式",
            prefix: "design-patterns/",
            collapsible: true,
            expanded: true,
            children: [
                "behavioral-chain-of-responsibility",
                "behavioral-command",
                "behavioral-interpreter",
                "behavioral-iterator",
                "behavioral-mediator",
                "behavioral-memento",
                "behavioral-observer",
                "behavioral-state",
                "behavioral-strategy",
                "behavioral-template-method",
                "behavioral-visitor",
                "creational-singleton",
                "creational-factory-method",
                "creational-abstract-factory",
                "creational-builder",
                "creational-prototype",
                "structural-adapter",
                "structural-bridge",
                "structural-composite",
                "structural-decorator",
                "structural-facade",
                "structural-flyweight",
                "structural-proxy",
            ],
        },
        {
            text: "企业认证",
            prefix: "enterprise-auth/",
            collapsible: true,
            expanded: true,
            children: [
                "basic-authentication",
                "session-cookie",
                "token-authentication",
                "api-key",
                "jwt",
                "access-token",
                "refresh-token",
                "bearer-token",
                "personal-access-token",
                "oauth-2",
                "authorization-code",
                "authorization-code-pkce",
                "client-credentials",
                "device-authorization-grant",
                "oauth-refresh-token",
                "openid-connect",
                "saml-2",
                "cas",
                "ldap",
                "kerberos",
                "sso",
                "oidc-sso",
                "saml-sso",
                "cas-sso",
                "enterprise-ldap",
                "active-directory",
                "enterprise-kerberos",
                "wecom",
                "dingtalk",
                "lark",
                "mfa",
                "totp",
                "sms-otp",
                "email-otp",
                "recovery-code",
                "passkey",
                "webauthn",
                "fido2",
                "magic-link",
                "rbac",
                "abac",
                "acl",
                "role-permission",
            ],
        },
    ],
    "/roadmap/": [
        ...roadmapChildren,
    ],
    "/algorithms/": false,
    "/projects/": [
        {
            text: "FlowX",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "FlowX-产品文档",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "产品概览", link: "platform-system/flowx"},
                    ],
                },
                {
                    text: "FlowX-技术文档",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "研发设计文档", link: "platform-system/flowx-architecture"},
                    ],
                },
            ],
        },
        {text: "ReleaseX", link: "platform-system/releasex"},
        {text: "RagX", link: "platform-system/rag-knowledge-base"},
        {text: "CodeBoxX", link: "platform-system/codebox"},
        {text: "RemoteX", link: "platform-system/remotex"},
        {text: "AuthX", link: "platform-system/authx-error-code-design"},
        {text: "Flowx-Design", link: "platform-system/flowx-design"},
        {text: "ApiX", link: "platform-system/web-telescope"},
    ],
    // 相册独立展示，摄影理论页保留文章导航。
    "/photography/my-life/": false,
    "/photography/": [
        { text: "摄影知识", icon: "camera", link: "/photography/" },
        { text: "摄像-曝光", icon: "aperture", link: "video-exposure" },
    ],
    "/product/": productTeamSidebar,
    "/team/": productTeamSidebar,
    "/business/": [
        {
            text: "商业基础",
            prefix: "business-basics/",
            collapsible: true,
            expanded: true,
            children: [
                "business-model-generation",
            ],
        },
        {
            text: "战略与竞争",
            prefix: "strategy-competition/",
            collapsible: true,
            expanded: true,
            children: [
                "good-strategy-bad-strategy",
                "competitive-strategy",
            ],
        },
        {
            text: "市场与客户",
            prefix: "market-customer/",
            collapsible: true,
            expanded: true,
            children: [
                "positioning",
                "marketing-management",
            ],
        },
        {
            text: "销售与谈判",
            prefix: "sales-negotiation/",
            collapsible: true,
            expanded: true,
            children: [
                "spin-selling",
                "influence",
                "high-probability-selling",
                "getting-to-yes",
                "secrets-of-power-negotiating",
            ],
        },
        {
            text: "财务与经营",
            prefix: "finance-operation/",
            collapsible: true,
            expanded: true,
            children: [
                "financial-statements",
                "financial-intelligence",
                "warren-buffett-accounting",
            ],
        },
        {
            text: "运营与供应链",
            prefix: "operations-supply-chain/",
            collapsible: true,
            expanded: true,
            children: [
                "the-goal",
                "toyota-production-system",
                "supply-chain-management",
                "operations-management",
            ],
        },
        {
            text: "管理与组织",
            prefix: "management-organization/",
            collapsible: true,
            expanded: true,
            children: [
                "effective-executive",
                "practice-of-management",
                "high-output-management",
                "netflix-culture",
            ],
        },
        {
            text: "创业与增长",
            prefix: "startup-growth/",
            collapsible: true,
            expanded: true,
            children: [
                "zero-to-one",
                "lean-startup",
                "innovators-dilemma",
                "crossing-the-chasm",
            ],
        },
    ],
    "/architecture/": [
        {
            text: "软件架构",
            prefix: "software-architecture/",
            collapsible: true,
            expanded: true,
            children: [
                "monolithic",
                "layered",
                "mvc",
                "modular-monolith",
                "hexagonal",
                "onion",
                "clean-architecture",
                "event-driven",
                "microkernel",
                "microservices",
            ],
        },
        {
            text: "分布式 / 系统架构",
            prefix: "distributed-system-architecture/",
            collapsible: true,
            expanded: true,
            children: [
                "soa",
                "microservices",
                "serverless",
                "event-driven-architecture",
                "cqrs",
                "event-sourcing",
                "actor-model",
                "master-worker",
                "shared-nothing",
            ],
        },
        {
            text: "数据架构",
            prefix: "data-architecture/",
            collapsible: true,
            expanded: true,
            children: [
                "database-replication",
                "database-sharding",
                "read-write-splitting",
                "data-lake",
                "data-warehouse",
                "lakehouse",
                "lambda-architecture",
                "kappa-architecture",
            ],
        },
        {
            text: "部署架构",
            prefix: "deployment-architecture/",
            collapsible: true,
            expanded: true,
            children: [
                "single-node-deployment",
                "cluster-deployment",
                "active-standby",
                "active-active",
                "multi-active",
                "containerized-architecture",
                "kubernetes-architecture",
                "blue-green-deployment",
                "multi-region-deployment",
            ],
        },
        {
            text: "高可用架构",
            prefix: "high-availability-architecture/",
            collapsible: true,
            expanded: true,
            children: [
                "load-balancing",
                "failover",
                "circuit-breaker",
                "rate-limiting",
                "fallback",
                "retry",
                "timeout",
                "disaster-recovery",
                "replicas",
            ],
        },
    ],
    "/database/": [
        {
            text: "MySQL",
            icon: "database",
            collapsible: true,
            expanded: true,
            children: [
                {text: "概览", link: "mysql"},
            ],
        },
        {
            text: "PostgreSQL",
            icon: "database",
            collapsible: true,
            expanded: true,
            children: [
                {text: "概览", link: "postgresql"},
            ],
        },
        {
            text: "MongoDB",
            icon: "database",
            collapsible: true,
            expanded: true,
            children: [
                {text: "概览", link: "mongodb"},
            ],
        },
        {
            text: "数据库版本管理",
            icon: "git-branch",
            collapsible: true,
            expanded: true,
            children: [
                {text: "Flyway", link: "flyway"},
            ],
        },
    ],
    "/middleware/": [
        {
            text: "缓存",
            icon: "database-zap",
            prefix: "cache/",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "Redis",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "redis"},
                    ],
                },
                {
                    text: "Memcached",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "memcached"},
                    ],
                },
            ],
        },
        {
            text: "消息队列",
            icon: "messages-square",
            prefix: "message-queue/",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "RabbitMQ",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "rabbitmq"},
                        {text: "高可用 RabbitMQ 集群", link: "rabbitmq-ha-cluster"},
                        {text: "Docker 部署 RabbitMQ 集群", link: "rabbitmq-docker-cluster"},
                    ],
                },
                {
                    text: "RocketMQ",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "rocketmq"},
                    ],
                },
                {
                    text: "Kafka",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "kafka"},
                    ],
                },
            ],
        },
        {
            text: "搜索",
            icon: "search",
            prefix: "search/",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "Elasticsearch",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "elasticsearch"},
                    ],
                },
                {
                    text: "OpenSearch",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "opensearch"},
                    ],
                },
            ],
        },
        {
            text: "注册发现",
            icon: "network",
            prefix: "service-discovery/",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "Nacos",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "nacos"},
                    ],
                },
                {
                    text: "Consul",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "consul"},
                    ],
                },
                {
                    text: "Eureka",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "eureka"},
                    ],
                },
            ],
        },
        {
            text: "配置中心",
            icon: "settings",
            prefix: "config-center/",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "Nacos",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "nacos"},
                    ],
                },
                {
                    text: "Apollo",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "apollo"},
                    ],
                },
                {
                    text: "Consul",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "consul"},
                    ],
                },
            ],
        },
        {
            text: "API 网关",
            icon: "route",
            prefix: "api-gateway/",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "Nginx",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "nginx"},
                    ],
                },
                {
                    text: "Kong",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "kong"},
                    ],
                },
                {
                    text: "APISIX",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "apisix"},
                    ],
                },
                {
                    text: "Traefik",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "traefik"},
                    ],
                },
            ],
        },
        {
            text: "对象存储",
            icon: "hard-drive",
            prefix: "object-storage/",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "MinIO",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "minio"},
                    ],
                },
                {
                    text: "S3",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "s3"},
                    ],
                },
            ],
        },
        {
            text: "任务调度",
            icon: "calendar-clock",
            prefix: "scheduler/",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "XXL-JOB",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "xxl-job"},
                    ],
                },
                {
                    text: "Quartz",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "quartz"},
                    ],
                },
                {
                    text: "Airflow",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "airflow"},
                    ],
                },
            ],
        },
        {
            text: "分布式协调",
            icon: "workflow",
            prefix: "coordination/",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "ZooKeeper",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "zookeeper"},
                    ],
                },
                {
                    text: "etcd",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "etcd"},
                    ],
                },
            ],
        },
        {
            text: "日志",
            icon: "logs",
            prefix: "logging/",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "Elasticsearch",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "elasticsearch"},
                    ],
                },
                {
                    text: "Loki",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "loki"},
                    ],
                },
                {
                    text: "Fluent Bit",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "fluent-bit"},
                    ],
                },
            ],
        },
        {
            text: "监控",
            icon: "activity",
            prefix: "monitoring/",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "Prometheus",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "prometheus"},
                    ],
                },
                {
                    text: "Grafana",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "grafana"},
                    ],
                },
            ],
        },
        {
            text: "链路追踪",
            icon: "waypoints",
            prefix: "tracing/",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "Jaeger",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "jaeger"},
                    ],
                },
                {
                    text: "SkyWalking",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "skywalking"},
                    ],
                },
                {
                    text: "Zipkin",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "zipkin"},
                    ],
                },
            ],
        },
        {
            text: "服务代理",
            icon: "send",
            prefix: "service-proxy/",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "Envoy",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "envoy"},
                    ],
                },
            ],
        },
        {
            text: "工作流",
            icon: "workflow",
            prefix: "workflow/",
            collapsible: true,
            expanded: true,
            children: [
                {
                    text: "Temporal",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "temporal"},
                    ],
                },
                {
                    text: "Camunda",
                    collapsible: true,
                    expanded: true,
                    children: [
                        {text: "概览", link: "camunda"},
                    ],
                },
            ],
        },
    ],
    "/ops/": [
        {
            text: "软件安装",
            collapsible: true,
            expanded: true,
            children: [
                "software-installation/docker-ubuntu-22-04",
                "software-installation/git-linux",
                "software-installation/jenkins-linux",
                "software-installation/mysql-linux",
                "software-installation/rabbitmq-linux",
                "software-installation/elk-linux",
                "software-installation/mise-linux",
                "software-installation/vmware-workstation-pro",
            ],
        },
        {
            text: "Linux",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/linux",
                "system-basics/linux-docker-log-disk-cleanup",
                "system-basics/linux-time-sync",
            ],
        },
        {
            text: "Windows",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/windows-smb-storage-mount",
            ],
        },
        {
            text: "Docker",
            collapsible: true,
            expanded: true,
            children: [
                "container-orchestration/docker",
            ],
        },
        {
            text: "Kubernetes",
            collapsible: true,
            expanded: true,
            children: [
                {text: "K8s-基础与前言", link: "container-orchestration/kubernetes/basic-intro"},
                {text: "K8s-kubeadm 集群安装", link: "container-orchestration/kubernetes/kubeadm-install"},
                {text: "K8s-二进制集群安装", link: "container-orchestration/kubernetes/binary-install"},
                {text: "K8s-容器编排平台对比", link: "container-orchestration/kubernetes/orchestration-compare"},
                {text: "K8s-架构与核心组件", link: "container-orchestration/kubernetes/architecture-components"},
                {
                    text: "K8s-资源、对象与期望状态",
                    link: "container-orchestration/kubernetes/resource-object-desired-state"
                },
                {text: "K8s-资源作用域", link: "container-orchestration/kubernetes/resources-controllers"},
                {text: "K8s-有状态和无状态服务", link: "container-orchestration/kubernetes/stateful-stateless"},
                {text: "K8s-资源对象", link: "container-orchestration/kubernetes/resources"},
                {text: "K8s-Pod", link: "container-orchestration/kubernetes/pod"},
                {text: "K8s-控制器", link: "container-orchestration/kubernetes/controller"},
                {text: "K8s-StatefulSet", link: "container-orchestration/kubernetes/statefulset"},
                {text: "K8s-DaemonSet、Job 与 CronJob", link: "container-orchestration/kubernetes/daemon-process"},
                {text: "K8s-Service 与 Ingress", link: "container-orchestration/kubernetes/service"},
                {
                    text: "K8s-存储、配置、Downward API 与 RBAC",
                    link: "container-orchestration/kubernetes/storage-config-rbac"
                },
                {text: "K8s-常用命令", link: "container-orchestration/kubernetes/kubectl-common-commands"},
                {text: "K8s-Kubernetes API", link: "container-orchestration/kubernetes/kubernetes-api"},
                {text: "K8s-Pod 基础操作与 YAML 配置", link: "container-orchestration/kubernetes/pod-basic-yaml"},
                {text: "K8s-Pod 探针", link: "container-orchestration/kubernetes/pod-probes"},
                {text: "K8s-深入启动探针", link: "container-orchestration/kubernetes/startup-probe-deep-dive"},
                {text: "K8s-深入存活探针", link: "container-orchestration/kubernetes/liveness-probe-deep-dive"},
                {text: "K8s-深入就绪探针", link: "container-orchestration/kubernetes/readiness-probe-deep-dive"},
                {text: "K8s-Pod 生命周期", link: "container-orchestration/kubernetes/pod-lifecycle"},
                {text: "K8s-深入 PreStop", link: "container-orchestration/kubernetes/prestop-deep-dive"},
                {text: "K8s-标签", link: "container-orchestration/kubernetes/labels"},
                {text: "K8s-常规操作", link: "container-orchestration/kubernetes/common-operations"},
                {text: "K8s-Deployment", link: "container-orchestration/kubernetes/deployment"},
                {text: "K8s-Deployment 滚动更新", link: "container-orchestration/kubernetes/deployment-rolling-update"},
                {text: "K8s-Deployment 回滚", link: "container-orchestration/kubernetes/deployment-rollback"},
                {
                    text: "K8s-Deployment 扩缩容与暂停恢复",
                    link: "container-orchestration/kubernetes/deployment-scale-pause-resume"
                },
                {text: "K8s-HPA", link: "container-orchestration/kubernetes/hpa"},
                {text: "K8s-配置管理", link: "container-orchestration/kubernetes/config-management"},
                {text: "K8s-存储管理", link: "container-orchestration/kubernetes/storage-management"},
                {text: "K8s-cronjob", link: "container-orchestration/kubernetes/cronjob"},
                {text: "K8s-污点与容忍", link: "container-orchestration/kubernetes/taints-tolerations"},
                {text: "K8s-亲和力", link: "container-orchestration/kubernetes/affinity"},
                {text: "K8s-helm", link: "container-orchestration/kubernetes/helm"},
                {text: "K8s-其他", link: "container-orchestration/kubernetes/other"},
                "container-orchestration/kubernetes-operator",
            ],
        },
        {
            text: "OpenShift",
            collapsible: true,
            expanded: true,
            children: [
                "container-orchestration/openshift",
            ],
        },
        {
            text: "Azure",
            collapsible: true,
            expanded: true,
            children: [
                "container-orchestration/virtualization-cloud/azure",
            ],
        },
        {
            text: "VMware vSphere",
            collapsible: true,
            expanded: true,
            children: [
                "container-orchestration/virtualization-cloud/vmware-vsphere",
            ],
        },
        {
            text: "Ansible",
            collapsible: true,
            expanded: true,
            children: [
                "automation-delivery/automation-ops/ansible",
            ],
        },
        {
            text: "Jenkins",
            collapsible: true,
            expanded: true,
            children: [
                "automation-delivery/ci-cd/jenkins",
            ],
        },
        {
            text: "Terraform",
            collapsible: true,
            expanded: true,
            children: [
                "automation-delivery/infrastructure-as-code/terraform",
            ],
        },
        {
            text: "Git",
            collapsible: true,
            expanded: true,
            children: [
                "automation-delivery/version-control/git",
            ],
        },
        {
            text: "Puppet",
            collapsible: true,
            expanded: true,
            children: [
                "automation-delivery/automation-ops/puppet",
            ],
        },
        {
            text: "Chef",
            collapsible: true,
            expanded: true,
            children: [
                "automation-delivery/automation-ops/chef",
            ],
        },
        {
            text: "反向代理",
            collapsible: true,
            expanded: true,
            children: [
                "service-gateway/reverse-proxy",
                "service-gateway/https-tls",
            ],
        },
        {
            text: "Caddy",
            collapsible: true,
            expanded: true,
            children: [
                "service-gateway/caddy",
            ],
        },
        {
            text: "HAProxy",
            collapsible: true,
            expanded: true,
            children: [
                "service-gateway/haproxy",
                "service-gateway/load-balancing",
                "service-gateway/high-availability",
            ],
        },
        {
            text: "Keepalived",
            collapsible: true,
            expanded: true,
            children: [
                "service-gateway/keepalived",
                "service-gateway/high-availability",
            ],
        },
        {
            text: "DNS",
            collapsible: true,
            expanded: true,
            children: [
                "service-gateway/dns",
            ],
        },
        {
            text: "MySQL",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/database-ops/mysql",
                "system-basics/database-ops/mysql-workbench",
            ],
        },
        {
            text: "PostgreSQL",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/database-ops/postgresql",
                "system-basics/database-ops/pgadmin",
            ],
        },
        {
            text: "Wireshark",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/network/wireshark",
            ],
        },
        {
            text: "Nmap",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/network/nmap",
            ],
        },
        {
            text: "PuTTY",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/network/putty",
            ],
        },
        {
            text: "SecureCRT",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/network/securecrt",
            ],
        },
        {
            text: "Veeam Backup",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/storage-backup/veeam-backup",
            ],
        },
        {
            text: "ACL",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/permission-security/acl",
            ],
        },
        {
            text: "Burp Suite",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/permission-security/burp-suite",
            ],
        },
        {
            text: "Fail2ban",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/permission-security/fail2ban",
            ],
        },
        {
            text: "Metasploit",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/permission-security/metasploit",
            ],
        },
        {
            text: "OpenVAS",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/permission-security/openvas",
            ],
        },
        {
            text: "Snort",
            collapsible: true,
            expanded: true,
            children: [
                "system-basics/permission-security/snort",
            ],
        },
        {
            text: "Prometheus",
            collapsible: true,
            expanded: true,
            children: [
                "observability-troubleshooting/monitoring/prometheus",
            ],
        },
        {
            text: "Zabbix",
            collapsible: true,
            expanded: true,
            children: [
                "observability-troubleshooting/monitoring/zabbix",
            ],
        },
        {
            text: "Nagios",
            collapsible: true,
            expanded: true,
            children: [
                "observability-troubleshooting/monitoring/nagios",
            ],
        },
        {
            text: "Grafana",
            collapsible: true,
            expanded: true,
            children: [
                "observability-troubleshooting/visualization/grafana",
            ],
        },
        {
            text: "ELK Stack",
            collapsible: true,
            expanded: true,
            children: [
                "observability-troubleshooting/logging/elk-stack",
            ],
        },
        {
            text: "Graylog",
            collapsible: true,
            expanded: true,
            children: [
                "observability-troubleshooting/logging/graylog",
            ],
        },
        {
            text: "New Relic",
            collapsible: true,
            expanded: true,
            children: [
                "observability-troubleshooting/apm/new-relic",
            ],
        },
        {
            text: "AppDynamics",
            collapsible: true,
            expanded: true,
            children: [
                "observability-troubleshooting/apm/appdynamics",
            ],
        },
        {
            text: "故障排查",
            collapsible: true,
            expanded: true,
            children: [
                "observability-troubleshooting/troubleshooting",
            ],
        },
    ],
});
