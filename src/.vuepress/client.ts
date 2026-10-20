import { defineClientConfig } from "vuepress/client";
import { defineSearchConfig } from "@vuepress/plugin-slimsearch/client";
import { onBeforeUnmount, onMounted } from "vue";
import GithubLink from "./components/GithubLink.js";
import AiFloatingButton from "./components/AiFloatingButton.js";
import { splitSearchQuery } from "./search.js";
import ResponsiveNavbarLinks from "./components/ResponsiveNavbarLinks.js";
import TocToolbar from "./components/TocToolbar.js";

defineSearchConfig({
  combineWith: "and",
  querySplitter: splitSearchQuery,
});

export default defineClientConfig({
  rootComponents: [TocToolbar, AiFloatingButton],

  setup() {
    const jumpToSearchResult = (event: KeyboardEvent) => {
      const target = event.target;

      if (
        event.key !== "Enter" ||
        event.isComposing ||
        !(target instanceof HTMLInputElement) ||
        target.id !== "search-pro"
      ) {
        return;
      }

      const activeResult = document.querySelector<HTMLElement>(
        ".slimsearch-result-list-item.active .slimsearch-result-item.active",
      );
      const firstResult = document.querySelector<HTMLElement>(
        ".slimsearch-result-list .slimsearch-result-item",
      );
      const result = activeResult ?? firstResult;

      if (!result) return;

      // SlimSearch 默认回车会优先处理搜索建议，这里改成直接进入结果。
      event.preventDefault();
      event.stopImmediatePropagation();
      result.click();
    };

    onMounted(() => {
      document.addEventListener("keydown", jumpToSearchResult, true);
    });

    onBeforeUnmount(() => {
      document.removeEventListener("keydown", jumpToSearchResult, true);
    });
  },

  enhance({ app }) {
    app.component("ResponsiveNavbarLinks", ResponsiveNavbarLinks);
    app.component("GithubLink", GithubLink);
  },
});
