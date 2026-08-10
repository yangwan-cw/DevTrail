import { defineUserConfig } from "vuepress";

import theme from "./theme.js";

export default defineUserConfig({
  base: "/",

  lang: "zh-CN",
  title: "DevTrail",
  description: "开发者学习路线与项目实战内容站",

  locales: {
    "/": {
      lang: "zh-CN",
      title: "DevTrail",
      description: "开发者学习路线与项目实战内容站",
    },
    "/en/": {
      lang: "en-US",
      title: "DevTrail",
      description: "A developer learning roadmap, articles, and project practice site.",
    },
  },

  theme,
});
