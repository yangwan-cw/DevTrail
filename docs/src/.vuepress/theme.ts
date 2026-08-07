import { hopeTheme } from "vuepress-theme-hope";

import navbar from "./navbar.js";
import sidebar from "./sidebar.js";

export default hopeTheme({
  hostname: "https://devtrail.example.com",

  author: {
    name: "DevTrail",
  },

  logo: "/logo.svg",

  docsDir: "src",

  navbar,

  navbarLayout: {
    start: ["Brand", "Links"],
    center: [],
    end: ["Search", "Outlook", "GithubLink", "LoginButton"],
  },

  sidebar,

  footer: "DevTrail",
  displayFooter: true,

  metaLocales: {
    editLink: "编辑此页",
  },

  markdown: {
    align: true,
    attrs: true,
    codeTabs: true,
    figure: true,
    gfm: true,
    imgLazyload: true,
    imgSize: true,
    mark: true,
    tabs: true,
    tasklist: true,
  },

  plugins: {
    copyCode: true,
    icon: {
      prefix: "fa6-solid:",
    },
    slimsearch: {
      indexContent: true,
      locales: {
        "/": {
          placeholder: "搜索内容",
        },
      },
    },
  },
});
