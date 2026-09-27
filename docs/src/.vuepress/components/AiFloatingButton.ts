import { Teleport, h, onBeforeUnmount, onMounted, ref } from "vue";

type Message = {
  role: "assistant" | "user";
  content: string;
};

export default {
  name: "AiFloatingButton",
  setup() {
    const isOpen = ref(false);
    const input = ref("");
    const messages = ref<Message[]>([
      {
        role: "assistant",
        content: "你好，我是 DevTrail AI。你可以问我文章内容、代码问题或学习路线。",
      },
    ]);

    const openPanel = () => {
      isOpen.value = true;
    };

    const closePanel = () => {
      isOpen.value = false;
    };

    const handleKeydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closePanel();
    };

    onMounted(() => {
      window.addEventListener("keydown", handleKeydown);
    });

    onBeforeUnmount(() => {
      window.removeEventListener("keydown", handleKeydown);
    });

    const sendMessage = () => {
      const content = input.value.trim();
      if (!content) return;

      messages.value.push({ role: "user", content });
      messages.value.push({
        role: "assistant",
        content: "我已经收到你的问题，后续接入 AI 服务后会在这里返回回答。",
      });
      input.value = "";
    };

    const renderPanel = () =>
      h(
        Teleport,
        { to: "body" },
        h("section", { class: "devtrail-ai-chat", "aria-label": "AI 助手" }, [
          h("div", { class: "devtrail-ai-panel__header" }, [
            h("div", { class: "devtrail-ai-panel__title-wrap" }, [
              h("span", { class: "devtrail-ai-panel__avatar", "aria-hidden": "true" }, "AI"),
              h("h2", { class: "devtrail-ai-panel__title" }, "AI 助手"),
            ]),
            h("div", { class: "devtrail-ai-panel__actions" }, [
              h(
                "button",
                {
                  class: "devtrail-ai-panel__icon-button",
                  type: "button",
                  "aria-label": "新建对话",
                  title: "新建对话",
                  onClick: () => {
                    messages.value = [
                      {
                        role: "assistant",
                        content: "新的对话已经开始。",
                      },
                    ];
                    input.value = "";
                  },
                },
                "+",
              ),
              h(
                "button",
                {
                  class: "devtrail-ai-panel__icon-button",
                  type: "button",
                  "aria-label": "关闭 AI 助手",
                  title: "关闭",
                  onClick: closePanel,
                },
                "×",
              ),
            ]),
          ]),
          h(
            "div",
            { class: "devtrail-ai-chat__body" },
            messages.value.map((message) =>
              h("div", { class: `devtrail-ai-chat__row devtrail-ai-chat__row--${message.role}` }, [
                message.role === "assistant"
                  ? h("span", { class: "devtrail-ai-chat__bot", "aria-hidden": "true" }, "AI")
                  : null,
                h("p", { class: "devtrail-ai-chat__bubble" }, message.content),
              ]),
            ),
          ),
          h("form", {
            class: "devtrail-ai-chat__composer",
            onSubmit: (event: Event) => {
              event.preventDefault();
              sendMessage();
            },
          }, [
            h("textarea", {
              class: "devtrail-ai-chat__input",
              value: input.value,
              rows: 2,
              placeholder: "输入你的问题...",
              onInput: (event: Event) => {
                input.value = (event.target as HTMLTextAreaElement).value;
              },
              onKeydown: (event: KeyboardEvent) => {
                if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
                  event.preventDefault();
                  sendMessage();
                }
              },
            }),
            h(
              "button",
              {
                class: "devtrail-ai-chat__send",
                type: "button",
                "aria-label": "发送",
                title: "发送",
                onClick: sendMessage,
              },
              "➤",
            ),
          ]),
        ]),
      );

    return () =>
      h("div", { class: "devtrail-ai" }, [
        h(
          "button",
          {
            class: "devtrail-ai-button",
            type: "button",
            "aria-label": "打开 AI 助手",
            title: "AI 助手",
            onClick: openPanel,
          },
          [
            h(
              "span",
              { class: "devtrail-ai-button__icon", "aria-hidden": "true" },
              [
                h("span", { class: "devtrail-ai-button__spark devtrail-ai-button__spark--one" }),
                h("span", { class: "devtrail-ai-button__spark devtrail-ai-button__spark--two" }),
                h("span", { class: "devtrail-ai-button__bubble" }),
              ],
            ),
            h("span", { class: "devtrail-ai-button__text" }, "Ask"),
          ],
        ),
        isOpen.value ? renderPanel() : null,
      ]);
  },
};
