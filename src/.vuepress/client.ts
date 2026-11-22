import { defineClientConfig } from "vuepress/client";
import { defineSearchConfig } from "@vuepress/plugin-slimsearch/client";
import { useSearchResultKeyboard } from "./composables/useSearchResultKeyboard.js";
import { splitSearchQuery } from "./search.js";
import ResponsiveNavbarLinks from "./components/ResponsiveNavbarLinks.vue";
import TocToolbar from "./components/TocToolbar.js";

defineSearchConfig({
  combineWith: "and",
  querySplitter: splitSearchQuery,
});

export default defineClientConfig({
  rootComponents: [TocToolbar],

  setup: useSearchResultKeyboard,

  enhance({ app }) {
    app.component("ResponsiveNavbarLinks", ResponsiveNavbarLinks);
  },
});
