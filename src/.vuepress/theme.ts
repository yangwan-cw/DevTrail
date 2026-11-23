import { hopeTheme } from "vuepress-theme-hope";

import navbar from "./navbar.js";
import { tokenizeSearchText } from "./search.js";
import sidebar from "./sidebar.js";

export default hopeTheme({
  hostname: "https://devtrail.example.com",

  author: {
    name: "DevTrail",
  },

  logo: "https://dev-trail-1321525377.cos.ap-guangzhou.myqcloud.com/devtrail-logo.svg",

  docsDir: "src",

  navbar,

  navbarLayout: {
    start: ["Brand"],
    center: ["ResponsiveNavbarLinks"],
    end: ["Search", "Outlook"],
  },

  sidebar,

  breadcrumb: false,
  pageInfo: false,
  lastUpdated: false,
  contributors: false,
  titleIcon: false,

  footer:
    'DevTrail · <a class="devtrail-beian-link" href="http://beian.miit.gov.cn" target="_blank" rel="noopener noreferrer">赣ICP备2026019998号</a>',
  displayFooter: true,

  metaLocales: {
    editLink: "编辑此页",
  },


  markdown: {
    highlighter: {
      type: "shiki",
      theme: "dracula",
    },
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
    sandpack: true,
  },

  plugins: {
    // 相册及正文图片使用现有 PhotoSwipe 灯箱，预览时不直接跳转原图。
    photoSwipe: {
      download: false,
      fullscreen: true,
      scrollToClose: false,
    },
    copyCode: {
      showInMobile: true,
      locales: {
        "/": { copy: "复制", copied: "已复制" },
      },
    },
    icon: {
      prefix: "lucide:",
    },
    slimsearch: {
      hotKeys: [
        { key: "k", meta: true },
        { key: "k", ctrl: true },
        { key: "/", ctrl: true },
      ],
      indexContent: true,
      indexOptions: {
        tokenize: tokenizeSearchText,
      },
      locales: {
        "/": {
          placeholder: "搜索内容",
        },
      },
    },
  },
}, { custom: true });
