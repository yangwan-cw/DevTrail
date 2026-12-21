import {defineComponent, h, nextTick, onBeforeUnmount, onMounted, ref, watch} from "vue";
import {onContentUpdated, useRoute} from "vuepress/client";

type PanelKey = "chat" | "download" | "support";

type ToolbarItem = {
    label: string;
    icon: string;
    tone?: "green" | "cyan" | "pink" | "gray";
    panel?: PanelKey;
    active?: () => boolean;
    onClick?: () => void;
};

const icons: Record<string, string[]> = {
    fullscreen: [
        "M8 3H5a2 2 0 0 0-2 2v3",
        "M16 3h3a2 2 0 0 1 2 2v3",
        "M8 21H5a2 2 0 0 1-2-2v-3",
        "M16 21h3a2 2 0 0 0 2-2v-3",
    ],
    chat: [
        "M7 10h.01",
        "M12 10h.01",
        "M17 10h.01",
        "M21 11.5a8.4 8.4 0 0 1-9 8.4 9.7 9.7 0 0 1-4.1-.9L3 20l1.2-4A8.1 8.1 0 0 1 3 11.5a8.6 8.6 0 0 1 9-8.4 8.6 8.6 0 0 1 9 8.4Z",
    ],
    download: ["M12 3v11", "m7 10 5 5 5-5", "M5 21h14"],
    heart: ["M19.5 12.6 12 20l-7.5-7.4A5 5 0 0 1 12 6a5 5 0 0 1 7.5 6.6Z"],
    focus: ["M8 3H5a2 2 0 0 0-2 2v3", "M16 3h3a2 2 0 0 1 2 2v3", "M8 21H5a2 2 0 0 1-2-2v-3", "M16 21h3a2 2 0 0 0 2-2v-3", "M12 8v8", "M8 12h8"],
};

const panelContent: Record<
    PanelKey,
    { eyebrow?: string; title: string; highlight?: string; suffix?: string; footer: string }
> = {
    chat: {
        title: "扫码加入技术交流圈",
        footer: "一起讨论学习路线和项目实践",
    },
    download: {
        eyebrow: "扫描公众号，回复",
        title: "",
        highlight: "资料",
        suffix: "下载 10GB++ 精资料「无任何套路」",
        footer: "公号：小烊队长",
    },
    support: {
        title: "觉得内容有帮助，欢迎",
        highlight: "支持我",
        footer: "1. 路漫漫，愿你我都能成为更好的自己 \n 2. 不忘初心，方得始终",
    },
};

const renderIcon = (name: string) =>
    h(
        "svg",
        {
            class: "devtrail-toc-toolbar__icon",
            viewBox: "0 0 24 24",
            fill: "none",
            stroke: "currentColor",
            "stroke-width": "2",
            "stroke-linecap": "round",
            "stroke-linejoin": "round",
            "aria-hidden": "true",
        },
        icons[name].map((d) => h("path", {d})),
    );

const qrAssets: Record<PanelKey, { src: string; alt: string }> = {
    chat: {
        src: "https://dev-trail-1321525377.cos.ap-guangzhou.myqcloud.com/images-chat-wechat-group.jpg",
        alt: "流浪法师交流群二维码",
    },
    download: {
        src: "https://dev-trail-1321525377.cos.ap-guangzhou.myqcloud.com/images-download-wechat-official-account.jpg",
        alt: "Java全栈知识体系公众号二维码",
    },
    support: {
        src: "https://dev-trail-1321525377.cos.ap-guangzhou.myqcloud.com/images-support-reward-code.jpg",
        alt: "炀婉的赞赏码",
    },
};

const renderQr = (panel: PanelKey) => h("img", {
    class: "devtrail-toc-toolbar-popover__image",
    loading: "lazy",
    ...qrAssets[panel],
});

export default defineComponent({
    name: "TocToolbar",
    setup() {
        const route = useRoute();
        const hasToc = ref(false);
        const activePanel = ref<PanelKey | null>(null);
        const isFocusMode = ref(false);
        const toolbarRef = ref<HTMLElement>();
        let updateTimer: number | undefined;

        const updateHasToc = () => {
            hasToc.value = Boolean(document.querySelector(".theme-container.has-toc #toc"));
        };

        const scheduleUpdateHasToc = () => {
            void nextTick(() => {
                updateHasToc();

                requestAnimationFrame(() => {
                    updateHasToc();
                    window.clearTimeout(updateTimer);
                    updateTimer = window.setTimeout(updateHasToc, 120);
                });
            });
        };

        const closePanel = () => {
            activePanel.value = null;
        };

        const toggleFullscreen = () => {
            if (document.fullscreenElement) {
                void document.exitFullscreen();
            } else {
                void document.documentElement.requestFullscreen();
            }
        };

        const toggleFocusMode = () => {
            isFocusMode.value = !isFocusMode.value;
            document.body.classList.toggle("devtrail-focus-mode", isFocusMode.value);
        };

        const handleDocumentClick = (event: MouseEvent) => {
            if (!toolbarRef.value?.contains(event.target as Node)) closePanel();
        };

        const handleKeydown = (event: KeyboardEvent) => {
            if (event.key === "Escape") closePanel();
        };

        const items: ToolbarItem[] = [
            {label: "全屏看", icon: "fullscreen", onClick: toggleFullscreen},
            {label: "专注", icon: "focus", tone: "gray", active: () => isFocusMode.value, onClick: toggleFocusMode},
            {label: "交流圈", icon: "chat", tone: "green", panel: "chat"},
            {label: "下资料", icon: "download", tone: "cyan", panel: "download"},
            {label: "支持我", icon: "heart", tone: "pink", panel: "support"},
        ];

        const renderPopover = () => {
            if (!activePanel.value) return null;

            const content = panelContent[activePanel.value];

            return h(
                "section",
                {
                    class: ["devtrail-toc-toolbar-popover", `is-${activePanel.value}`],
                    role: "dialog",
                    "aria-label": content.title || content.highlight,
                },
                [
                    h("button", {
                        class: "devtrail-toc-toolbar-popover__close",
                        type: "button",
                        "aria-label": "关闭弹层",
                        onClick: closePanel,
                    }),
                    h("p", {class: "devtrail-toc-toolbar-popover__title"}, [
                        content.eyebrow ? h("span", content.eyebrow) : null,
                        content.title,
                        content.highlight ? h("strong", content.highlight) : null,
                        content.suffix ? h("span", content.suffix) : null,
                    ]),
                    renderQr(activePanel.value),
                    h("p", {class: "devtrail-toc-toolbar-popover__footer"}, content.footer),
                ],
            );
        };

        onMounted(() => {
            scheduleUpdateHasToc();
            document.addEventListener("click", handleDocumentClick);
            window.addEventListener("keydown", handleKeydown);
        });

        onContentUpdated(scheduleUpdateHasToc);

        onBeforeUnmount(() => {
            window.clearTimeout(updateTimer);
            document.removeEventListener("click", handleDocumentClick);
            window.removeEventListener("keydown", handleKeydown);
            document.body.classList.remove("devtrail-focus-mode");
            hasToc.value = false;
        });

        watch(() => route.fullPath, scheduleUpdateHasToc);

        return () =>
            h(
                "nav",
                {
                    ref: toolbarRef,
                    class: ["devtrail-toc-toolbar", {"is-visible": hasToc.value}],
                    "aria-label": "页面工具栏",
                    onMouseleave: closePanel,
                },
                [
                    renderPopover(),
                    items.map((item) =>
                        h(
                            "button",
                            {
                                class: [
                                    "devtrail-toc-toolbar__item",
                                    item.tone ? `is-${item.tone}` : "",
                                    item.panel && activePanel.value === item.panel ? "is-active" : "",
                                    item.active?.() ? "is-active" : "",
                                ],
                                type: "button",
                                title: item.label,
                                "aria-label": item.label,
                                "aria-expanded": item.panel ? activePanel.value === item.panel : undefined,
                                onMouseenter: () => {
                                    activePanel.value = item.panel ?? null;
                                },
                                onFocus: () => {
                                    activePanel.value = item.panel ?? null;
                                },
                                onClick: item.panel ? undefined : item.onClick,
                            },
                            [renderIcon(item.icon), h("span", {class: "devtrail-toc-toolbar__label"}, item.label)],
                        ),
                    ),
                ],
            );
    },
});
