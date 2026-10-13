import { defineClientConfig } from "vuepress/client";
import { defineSearchConfig } from "@vuepress/plugin-slimsearch/client";
import { Teleport, h, onBeforeUnmount, onMounted, ref } from "vue";
import AiFloatingButton from "./components/AiFloatingButton.js";
import { splitSearchQuery } from "./search.js";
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
    app.component("GithubLink", {
      name: "GithubLink",
      setup() {
        return () =>
          h(
            "a",
            {
              class: "devtrail-github-link",
              href: "https://github.com/yangwan-cw/DevTrail",
              target: "_blank",
              rel: "noopener noreferrer",
              "aria-label": "GitHub",
              title: "GitHub",
            },
            h(
              "svg",
              {
                class: "devtrail-github-link__icon",
                viewBox: "0 0 24 24",
                fill: "none",
                stroke: "currentColor",
                "stroke-width": "2",
                "stroke-linecap": "round",
                "stroke-linejoin": "round",
                "aria-hidden": "true",
              },
              [
                h("path", {
                  d: "M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5a10.5 10.5 0 0 0-5.5 0C8.5 2 7.5 2 7.5 2c-.3 1.15-.3 2.35 0 3.5a5.4 5.4 0 0 0-1 3.5c0 3.5 3 5.5 6 5.5a4.8 4.8 0 0 0-1 3.5v4",
                }),
                h("path", {
                  d: "M9 18c-4.5 2-5-2-7-2",
                }),
              ],
            ),
          );
      },
    });

    app.component("LoginButton", {
      name: "LoginButton",
      setup() {
        const isOpen = ref(false);

        const openModal = () => {
          isOpen.value = true;
        };

        const closeModal = () => {
          isOpen.value = false;
        };

        const handleKeydown = (event: KeyboardEvent) => {
          if (event.key === "Escape") closeModal();
        };

        onMounted(() => {
          window.addEventListener("keydown", handleKeydown);
        });

        onBeforeUnmount(() => {
          window.removeEventListener("keydown", handleKeydown);
        });

        const renderModal = () =>
          h(
            Teleport,
            { to: "body" },
            h(
              "div",
              {
                class: "devtrail-login-modal",
                role: "dialog",
                "aria-modal": "true",
                "aria-labelledby": "devtrail-login-title",
              },
              [
                h("button", {
                  class: "devtrail-login-modal__backdrop",
                  type: "button",
                  "aria-label": "关闭登录弹框",
                  onClick: closeModal,
                }),
                h("section", { class: "devtrail-login-modal__panel" }, [
                  h("div", { class: "devtrail-login-modal__header" }, [
                    h(
                      "h2",
                      {
                        id: "devtrail-login-title",
                      },
                      "登录",
                    ),
                    h(
                      "button",
                      {
                        class: "devtrail-login-modal__close",
                        type: "button",
                        "aria-label": "关闭",
                        onClick: closeModal,
                      },
                      "×",
                    ),
                  ]),
                  h(
                    "p",
                    { class: "devtrail-login-modal__desc" },
                    "使用微信扫码登录 DevTrail",
                  ),
                  h("div", { class: "devtrail-login-modal__qr" }, [
                    h("div", { class: "devtrail-login-modal__qr-grid" }),
                    h("div", { class: "devtrail-login-modal__qr-mark" }, [
                      h("span"),
                      h("span"),
                      h("span"),
                    ]),
                  ]),
                  h(
                    "p",
                    { class: "devtrail-login-modal__hint" },
                    "二维码接入后会在这里显示，扫码确认后自动完成登录。",
                  ),
                ]),
              ],
            ),
          );

        return () =>
          h("div", { class: "devtrail-login" }, [
            h(
              "button",
              {
                class: "devtrail-login-button",
                type: "button",
                onClick: openModal,
              },
              "登录",
            ),
            isOpen.value ? renderModal() : null,
          ]);
      },
    });
  },
});
