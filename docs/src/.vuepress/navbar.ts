import { navbar } from "vuepress-theme-hope";

export default navbar([
  "/",
  {
    text: "技术文章",
    icon: "book-open",
    link: "/articles/",
  },
  {
    text: "学习路线",
    icon: "route",
    link: "/roadmap/",
  },
  {
    text: "项目实战",
    icon: "briefcase",
    link: "/projects/",
  },
]);
