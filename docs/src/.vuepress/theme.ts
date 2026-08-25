import { hopeTheme } from "vuepress-theme-hope";

import { enNavbar, zhNavbar } from "./navbar.js";
import { enSidebar, zhSidebar } from "./sidebar.js";

export default hopeTheme({
  hostname: "https://devtrail.example.com",

  author: {
    name: "DevTrail",
  },

  logo: "/logo.svg",

  docsDir: "src",

  navbar: zhNavbar,

  navbarLayout: {
    start: ["Brand", "Links"],
    center: [],
    end: ["Search", "AboutLink", "LocaleLink", "Outlook", "GithubLink"],
  },

  sidebar: zhSidebar,

  breadcrumb: false,
  pageInfo: false,
  titleIcon: false,

  footer: "DevTrail",
  displayFooter: true,

  metaLocales: {
    editLink: "编辑此页",
  },

  locales: {
    "/en/": {
      navbar: enNavbar,
      sidebar: enSidebar,
      footer: "DevTrail",
      metaLocales: {
        editLink: "Edit this page",
      },
    },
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
