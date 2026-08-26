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
    end: ["Search", "Outlook", "GithubLink"],
  },

  sidebar,

  breadcrumb: false,
  pageInfo: false,
  titleIcon: false,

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
    mermaid: true,
    tabs: true,
    tasklist: true,
  },

  plugins: {
    copyCode: true,
    icon: {
      prefix: "lucide:",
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
