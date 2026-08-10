import { sidebar } from "vuepress-theme-hope";

export const zhSidebar = sidebar({
  "/": false,
  "/about/": false,
  "/login/": false,
  "/articles/": [
    "",
  ],
  "/roadmap/": [
    "",
  ],
  "/projects/": [
    "",
  ],
});

export const enSidebar = sidebar({
  "/en/": false,
  "/en/about/": false,
  "/en/login/": false,
  "/en/articles/": [
    "",
  ],
  "/en/roadmap/": [
    "",
  ],
  "/en/projects/": [
    "",
  ],
});

export default zhSidebar;
