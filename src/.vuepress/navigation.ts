export const navigation = [
  {
    id: "knowledge",
    text: "知识体系",
    activeMatch: "^/(articles/|algorithms/|architecture/|database/|middleware/|ops/|engineering-practice/computer-network/)",
    children: [
      {
        text: "基础",
        children: [
          { text: "知识库", link: "/articles/" },
          { text: "仿真", link: "/articles/simulation/" },
          { text: "算法与数据结构", link: "/algorithms/" },
          { text: "计算机基础", link: "/engineering-practice/computer-network/" },
          { text: "编程语言", link: "/articles/rust/" },
        ],
      },
      {
        text: "数据与服务",
        children: [
          { text: "数据库", link: "/database/" },
          { text: "中间件", link: "/middleware/" },
        ],
      },
      {
        text: "架构与运行",
        children: [
          { text: "架构设计", link: "/architecture/" },
          { text: "运维与基础设施", link: "/ops/" },
        ],
      },
    ],
  },
  {
    id: "engineering",
    text: "工程实践",
    activeMatch: "^/(projects/|engineering-practice/(?!computer-network/)|architecture/distributed-system-architecture/|ops/observability-troubleshooting/)",
    children: [
      {
        text: "项目与协作",
        children: [
          { text: "项目实战", link: "/projects/" },
          { text: "通用工程实践", link: "/engineering-practice/" },
        ],
      },
      {
        text: "设计与方案",
        children: [
          { text: "系统设计", link: "/architecture/distributed-system-architecture/" },
          { text: "技术方案", link: "/engineering-practice/enterprise-auth/" },
        ],
      },
      {
        text: "诊断与交付",
        children: [
          { text: "问题排查", link: "/ops/observability-troubleshooting/troubleshooting.html" },
          { text: "最佳实践", link: "/engineering-practice/design-patterns/" },
        ],
      },
    ],
  },
  {
    id: "source",
    text: "源码探索",
    activeMatch: "^/(source/|articles/frontend/browser\\.html$)",
    children: [
      {
        text: "操作系统内核",
        children: [
          { text: "xv6", link: "/source/xv6.html" },
          { text: "MINIX 3", link: "/source/minix.html" },
          { text: "Linux Kernel", link: "/source/linux-kernel.html" },
        ],
      },
      {
        text: "浏览器与网络",
        children: [
          { text: "浏览器与 Chromium", link: "/articles/frontend/browser.html" },
          { text: "Nginx", link: "/source/nginx.html" },
        ],
      },
      {
        text: "数据与中间件",
        children: [
          { text: "数据库源码 · Redis", link: "/source/redis.html" },
          { text: "中间件源码 · Kafka", link: "/source/kafka.html" },
        ],
      },
      {
        text: "工作流与开源",
        children: [
          { text: "流程引擎 · Temporal", link: "/source/temporal.html" },
          { text: "经典开源项目", link: "/source/" },
        ],
      },
    ],
  },
  {
    id: "product",
    text: "产品与商业",
    activeMatch: "^/(product/|team/|business/|articles/figma/)",
    children: [
      {
        text: "产品",
        children: [
          { text: "产品设计", link: "/product/" },
          { text: "交互设计", link: "/articles/figma/b-end-design/" },
        ],
      },
      {
        text: "组织",
        children: [
          { text: "团队管理", link: "/team/" },
          { text: "组织协作", link: "/business/management-organization/netflix-culture.html" },
        ],
      },
      {
        text: "商业",
        children: [
          { text: "商业知识", link: "/business/" },
          { text: "创业与经营", link: "/business/startup-growth/lean-startup.html" },
        ],
      },
    ],
  },
  {
    id: "life",
    text: "生活",
    activeMatch: "^/(photography/|about/)",
    children: [
      {
        text: "摄影与记录",
        children: [
          { text: "我的相册与生活记录", link: "/photography/my-life/" },
          { text: "摄影知识", link: "/photography/" },
        ],
      },
      {
        text: "关于",
        children: [
          { text: "关于我", link: "/about/" },
        ],
      },
    ],
  },
];
