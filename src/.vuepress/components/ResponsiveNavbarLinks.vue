<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute } from "vuepress/client";
import { navigation } from "../navigation.js";

const route = useRoute();
const nav = ref<HTMLElement>();
const open = ref<string>();
const active = computed(() =>
  navigation.findLast((section) => new RegExp(section.activeMatch).test(route.path))?.id,
);

function dismissOutside(event: PointerEvent) {
  if (event.target instanceof Node && !nav.value?.contains(event.target)) {
    open.value = undefined;
  }
}

function dismissOnBlur(event: FocusEvent) {
  if (!(event.relatedTarget instanceof Node) || !nav.value?.contains(event.relatedTarget)) {
    open.value = undefined;
  }
}

async function dismissOnEscape(event: KeyboardEvent) {
  if (!open.value) return;
  const trigger = nav.value?.querySelector<HTMLButtonElement>('[aria-expanded="true"]');
  event.stopPropagation();
  open.value = undefined;
  await nextTick();
  trigger?.focus();
}

watch(() => route.fullPath, () => { open.value = undefined; });
onMounted(() => document.addEventListener("pointerdown", dismissOutside));
onBeforeUnmount(() => document.removeEventListener("pointerdown", dismissOutside));
</script>

<template>
  <nav ref="nav" class="devtrail-responsive-nav" aria-label="主导航"
    @keydown.esc="dismissOnEscape" @focusout="dismissOnBlur">
    <div v-for="section in navigation" :key="section.id">
      <button
        :id="`nav-trigger-${section.id}`"
        class="devtrail-nav-trigger"
        :class="{ 'is-current': active === section.id }"
        type="button"
        :aria-expanded="open === section.id"
        :aria-controls="`nav-panel-${section.id}`"
        @click="open = open === section.id ? undefined : section.id"
      >{{ section.text }}</button>
      <div
        v-show="open === section.id"
        :id="`nav-panel-${section.id}`"
        class="devtrail-nav-panel"
        :aria-labelledby="`nav-trigger-${section.id}`"
        role="group"
      >
        <section v-for="column in section.children" :key="column.text" class="devtrail-nav-column">
          <h2>{{ column.text }}</h2>
          <ul>
            <li v-for="entry in column.children" :key="entry.link">
              <RouterLink :to="entry.link" @click="open = undefined">{{ entry.text }}</RouterLink>
            </li>
          </ul>
        </section>
      </div>
    </div>
  </nav>
</template>
