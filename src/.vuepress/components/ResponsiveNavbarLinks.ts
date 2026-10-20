import { computed, defineComponent, h, onBeforeUnmount, onMounted, ref, watch, nextTick } from "vue";
import AutoLink from "@theme-hope/components/base/AutoLink";
import NavbarDropdown from "@theme-hope/components/navbar/NavbarDropdown";
import { useNavbarItems } from "@theme-hope/composables/navbar/useNavbarItems";
import "vuepress-theme-hope/styles/navbar/navbar-links.scss";

export default defineComponent({
  name: "ResponsiveNavbarLinks",
  setup() {
    const items = useNavbarItems();
    const nav = ref<HTMLElement>();
    const probe = ref<HTMLElement>();
    const visibleCount = ref(0);
    let observer: ResizeObserver | undefined;
    let frame = 0;
    let disposed = false;

    const more = computed(() => ({
      text: "更多",
      children: items.value.slice(visibleCount.value),
    }));
    const renderItem = (config: (typeof items.value)[number]) =>
      "children" in config
        ? h(NavbarDropdown, { config })
        : h(AutoLink, { config, iconSizing: "height" });

    const measure = () => {
      if (!nav.value || !probe.value || !nav.value.clientWidth) return;
      const widths = Array.from(probe.value.children, (child) => {
        const style = getComputedStyle(child);
        return child.getBoundingClientRect().width +
          parseFloat(style.marginLeft) + parseFloat(style.marginRight);
      });
      const available = nav.value.clientWidth - 2; // 留出小数像素的取整余量。
      const total = widths.slice(0, -1).reduce((sum, width) => sum + width, 0);
      let count = items.value.length;
      if (total > available) {
        count = 0;
        let used = widths.at(-1) ?? 0;
        while (count < items.value.length && used + widths[count] <= available) {
          used += widths[count++];
        }
      }
      visibleCount.value = count;
    };
    const schedule = () => {
      if (disposed) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    onMounted(() => {
      observer = new ResizeObserver(schedule);
      if (nav.value) observer.observe(nav.value);
      if (probe.value) observer.observe(probe.value);
      window.addEventListener("resize", schedule);
      void document.fonts.ready.then(schedule);
      schedule();
    });
    watch(items, async () => {
      await nextTick();
      schedule();
    });
    onBeforeUnmount(() => {
      disposed = true;
      observer?.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", schedule);
    });

    return () => h("nav", {
      ref: nav,
      class: "vp-nav-links devtrail-responsive-nav",
      "aria-label": "主导航",
    }, [
      ...items.value.slice(0, visibleCount.value).map((config) =>
        h("div", { class: "vp-nav-item", key: config.text }, renderItem(config))),
      visibleCount.value < items.value.length
        ? h("div", { class: "vp-nav-item devtrail-nav-more", key: "overflow-menu" }, h(NavbarDropdown, { config: more.value }))
        : null,
      // 独立测量完整导航，避免隐藏栏目后宽度变化导致反复折叠/展开。
      h("div", { ref: probe, key: "measurement", class: "devtrail-nav-probe", "aria-hidden": "true", inert: true }, [
        ...items.value.map((config) => h("div", { class: "vp-nav-item", key: config.text }, renderItem(config))),
        h("div", { class: "vp-nav-item" }, h(NavbarDropdown, { config: { text: "更多", children: [] } })),
      ]),
    ]);
  },
});
