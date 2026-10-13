import { navbar } from "vuepress-theme-hope";

export default navbar([
  {
    text: "知识库",
    icon: "book",
    link: "/articles/figma/b-end-design/what-is-b-end.html",
    activeMatch: "^/articles/",
  },
  {
    text: "学习路线",
    icon: "route",
    link: "/roadmap/typescript.html",
    activeMatch: "^/roadmap/",
  },
  {
    text: "算法与数据结构",
    icon: "binary",
    link: "/algorithms/",
  },
  {
    text: "项目实战",
    icon: "rocket",
    link: "/projects/platform-system/flowx.html",
    activeMatch: "^/projects/",
  },
  {
    text: "通用工程实践",
    icon: "blocks",
    link: "/engineering-practice/team-development-process/traditional-development.html",
    activeMatch: "^/engineering-practice/",
  },
  {
    text: "我的相册",
    icon: "images",
    link: "/photography/my-life/",
    activeMatch: "^/photography/my-life/",
  },
  {
    text: "摄影知识",
    icon: "camera",
    link: "/photography/",
    activeMatch: "^/photography/(?!my-life(?:/|$))",
  },
  {
    text: "产品与团队",
    icon: "handshake",
    link: "/product/",
    activeMatch: "^/(product|team)/",
  },
  {
    text: "商业",
    icon: "chart-no-axes-combined",
    link: "/business/business-basics/business-model-generation.html",
    activeMatch: "^/business/",
  },
  {
    text: "架构",
    icon: "network",
    link: "/architecture/software-architecture/monolithic.html",
    activeMatch: "^/architecture/",
  },
  {
    text: "数据库",
    icon: "database",
    link: "/database/mysql.html",
    activeMatch: "^/database/",
  },
  {
    text: "中间件",
    icon: "boxes",
    link: "/middleware/cache/redis.html",
    activeMatch: "^/middleware/",
  },
  {
    text: "运维与基础设施",
    icon: "server",
    link: "/ops/software-installation/docker-ubuntu-22-04.html",
    activeMatch: "^/ops/",
  },
  {
    text: "源码",
    icon: "file-code-2",
    link: "/source/spring/beanfactory-applicationcontext.html",
    activeMatch: "^/source/",
  },
  {
    text: "关于",
    icon: "info",
    link: "/about/",
  },
]);
