import { navbar } from "vuepress-theme-hope";

export default navbar([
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
    text: "商业",
    icon: "chart-no-axes-combined",
    link: "/business/",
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
  {
    text: "源码",
    icon: "github",
    link: "https://github.com/yangwan-cw/DevTrail",
  },
  {
    text: "关于",
    icon: "info",
    link: "/about/",
  },
]);
