import { navbar } from "vuepress-theme-hope";

export const zhNavbar = navbar([
  {
    text: "知识库",
    icon: "book",
    link: "/articles/",
  },
  {
    text: "学习路线",
    icon: "route",
    link: "/roadmap/",
  },
  {
    text: "算法",
    icon: "binary",
    link: "/algorithms/",
  },
  {
    text: "项目实战",
    icon: "rocket",
    link: "/projects/",
  },
  {
    text: "通用工程实践",
    icon: "blocks",
    link: "/engineering-practice/",
  },
  {
    text: "摄影",
    icon: "camera",
    link: "/photography/",
  },
  {
    text: "产品与团队",
    icon: "handshake",
    children: [
      {
        text: "产品说",
        icon: "lightbulb",
        link: "/product/",
      },
      {
        text: "团队乐",
        icon: "users",
        link: "/team/",
      },
    ],
  },
  {
    text: "架构",
    icon: "network",
    link: "/architecture/",
  },
  {
    text: "数据库",
    icon: "database",
    link: "/database/",
  },
  {
    text: "中间件",
    icon: "boxes",
    link: "/middleware/",
  },
  {
    text: "运维与基础设施",
    icon: "server",
    link: "/ops/",
  },
]);

export const enNavbar = navbar([
  {
    text: "Knowledge Base",
    icon: "book",
    link: "/en/articles/",
  },
  {
    text: "Roadmap",
    icon: "route",
    link: "/en/roadmap/",
  },
  {
    text: "Algorithms",
    icon: "binary",
    link: "/en/algorithms/",
  },
  {
    text: "Projects",
    icon: "rocket",
    link: "/en/projects/",
  },
  {
    text: "General Engineering",
    icon: "blocks",
    link: "/engineering-practice/",
  },
  {
    text: "Photography",
    icon: "camera",
    link: "/en/photography/",
  },
  {
    text: "Product & Team",
    icon: "handshake",
    children: [
      {
        text: "Product",
        icon: "lightbulb",
        link: "/en/product/",
      },
      {
        text: "Team",
        icon: "users",
        link: "/en/team/",
      },
    ],
  },
  {
    text: "Architecture",
    icon: "network",
    link: "/en/architecture/",
  },
  {
    text: "Database",
    icon: "database",
    link: "/en/database/",
  },
  {
    text: "Middleware",
    icon: "boxes",
    link: "/en/middleware/",
  },
  {
    text: "Ops & Infra",
    icon: "server",
    link: "/en/ops/",
  },
]);

export default zhNavbar;
