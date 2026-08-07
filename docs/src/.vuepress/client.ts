import { defineClientConfig } from "vuepress/client";
import { h, onBeforeUnmount, onMounted, ref } from "vue";

export default defineClientConfig({
  enhance({ app }) {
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
            isOpen.value
              ? h(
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
                        "登录功能后续接入，这里先保留弹框入口。",
                      ),
                      h("div", { class: "devtrail-login-modal__actions" }, [
                        h(
                          "button",
                          {
                            class: "devtrail-login-modal__submit",
                            type: "button",
                          },
                          "继续登录",
                        ),
                      ]),
                    ]),
                  ],
                )
              : null,
          ]);
      },
    });
  },
});
