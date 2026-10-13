import { defineComponent, h } from "vue";

export default defineComponent({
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
