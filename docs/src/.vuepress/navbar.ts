import { navbar } from "vuepress-theme-hope";

export const zhNavbar = navbar([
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
    icon: "rocket",
    link: "/projects/",
  },
  {
    text: "关于",
    icon: "circle-info",
    link: "/about/",
  },
]);

export const enNavbar = navbar([
  {
    text: "Articles",
    icon: "book-open",
    link: "/en/articles/",
  },
  {
    text: "Roadmap",
    icon: "route",
    link: "/en/roadmap/",
  },
  {
    text: "Projects",
    icon: "rocket",
    link: "/en/projects/",
  },
  {
    text: "About",
    icon: "circle-info",
    link: "/en/about/",
  },
]);

export default zhNavbar;
