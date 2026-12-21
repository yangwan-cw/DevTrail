<script setup lang="ts">
import {computed, ref} from "vue";

const example = [
  "location = /health",
  "location /",
  "location ^~ /api/",
  "location /api/users/",
  String.raw`location ~ ^/images/.*\.jpg$`,
  String.raw`location ~* \.jpg$`,
].join("\n");

const cases = ["/health?id=1", "/api/test.jpg", "/api/users/100", "/api/users/a.jpg", "/images/logo.JPG"];
const rulesText = ref(example);
const request = ref(cases[0]);

const result = computed(() => {
  const path = request.value.trim().split("?", 1)[0];
  const rules = [];
  const seen = new Set<string>();
  try {
    if (!path.startsWith("/") || path.includes("#")) {
      throw new Error("请输入以 / 开头的请求路径，例如 /api/users?page=2。");
    }
    for (const [index, raw] of rulesText.value.split("\n").entries()) {
      const line = raw.trim();
      if (!line || line.startsWith("#")) continue;
      const parts = /^location\s+(?:(=|\^~|~\*|~)\s+)?(.+)$/.exec(line);
      if (!parts) throw new Error(`第 ${index + 1} 行应写成 location [修饰符] 路径。`);
      const [, modifier = "", pattern] = parts;
      const regex = modifier === "~" || modifier === "~*";
      if (!regex && !pattern.startsWith("/")) {
        throw new Error(`第 ${index + 1} 行需要以 / 开头的路径。命名位置不参与 URI 匹配。`);
      }
      const key = `${modifier === "=" ? "=" : "prefix"}:${pattern}`;
      if (!regex && seen.has(key)) throw new Error(`第 ${index + 1} 行重复声明了同一个位置。`);
      if (!regex) seen.add(key);
      let matcher: RegExp | null = null;
      if (regex) {
        try {
          matcher = new RegExp(pattern, modifier === "~*" ? "i" : "");
        } catch {
          throw new Error(`第 ${index + 1} 行的正则无法在浏览器中运行。`);
        }
      }
      rules.push({modifier, pattern, matcher, line});
    }
  } catch (error) {
    return {path, error: (error as Error).message, steps: [], winner: ""};
  }

  const steps: string[] = [];
  const finish = (winner = "") => ({path, error: "", steps, winner});
  const exact = rules.find((rule) => rule.modifier === "=" && rule.pattern === path);
  if (exact) {
    steps.push("精确匹配成功，结束搜索。");
    return finish(exact.line);
  }
  steps.push("没有精确匹配。");

  const prefixes = rules
      .filter((rule) => !rule.matcher && rule.modifier !== "=" && path.startsWith(rule.pattern))
      .sort((left, right) => right.pattern.length - left.pattern.length);
  const longest = prefixes[0];
  if (longest) {
    steps.push(`匹配的前缀（从长到短）：${prefixes.map((rule) => rule.pattern).join("、")}。`);
    if (longest.modifier === "^~") {
      steps.push(`最长前缀 ${longest.pattern} 带 ^~，跳过同层正则。`);
      return finish(longest.line);
    }
  } else {
    steps.push("没有匹配的前缀。");
  }

  for (const rule of rules) {
    if (!rule.matcher) continue;
    const matched = rule.matcher.test(path);
    steps.push(`${rule.line} → ${matched ? "命中，结束正则检查" : "未命中"}。`);
    if (matched) return finish(rule.line);
  }
  steps.push(longest ? "没有正则命中，采用最长前缀。" : "没有匹配到任何显式 location。");
  return finish(longest?.line);
});
</script>

<template>
  <section class="location-simulator" aria-label="Location 匹配模拟器">
    <label class="field">
      <span>请求 URI</span>
      <input v-model="request" type="text" spellcheck="false" maxlength="512">
    </label>
    <div class="examples">
      <button v-for="uri in cases" :key="uri" type="button" @click="request = uri">{{ uri }}</button>
    </div>

    <label class="field">
      <span>Location 规则</span>
      <textarea v-model="rulesText" rows="7" spellcheck="false" maxlength="3000"/>
    </label>
    <p class="note">每行写一条 <code>location</code> 声明，省略花括号和处理指令。使用已规范化的路径，查询参数会自动忽略。模拟器只比较同层规则，正则使用浏览器语法，实际
      Nginx 使用 PCRE。</p>
    <button type="button" @click="rulesText = example; request = cases[0]">恢复示例</button>

    <div class="output" aria-live="polite">
      <p v-if="result.error">{{ result.error }}</p>
      <template v-else>
        <p>参与匹配的路径 <code>{{ result.path }}</code></p>
        <p><strong>最终命中</strong> <code>{{ result.winner || "无显式 location" }}</code></p>
        <ol>
          <li v-for="(step, index) in result.steps" :key="index">{{ step }}</li>
        </ol>
      </template>
    </div>
  </section>
</template>

<style scoped>
.location-simulator {
  margin: 1rem 0 1.5rem;
  padding: 1rem;
  border: 1px solid var(--vp-c-border, #7894b6);
  border-radius: 0.8rem;
  background: var(--vp-c-bg-alt, transparent);
}

.field {
  display: grid;
  gap: 0.4rem;
  font-weight: 600;
}

.field span {
  display: block;
}

input, textarea, button {
  box-sizing: border-box;
  padding: 0.4rem 0.65rem;
  border: 1px solid var(--vp-c-border, #7894b6);
  border-radius: 0.4rem;
  background: var(--vp-c-bg, transparent);
  color: inherit;
}

input, textarea {
  width: 100%;
  font: 0.9rem/1.55 ui-monospace, monospace;
}

textarea {
  resize: vertical;
}

button {
  font: inherit;
  font-size: 0.85rem;
  cursor: pointer;
  overflow-wrap: anywhere;
}

button:hover {
  border-color: var(--vp-c-accent, #487ab2);
}

.examples {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin: 0.6rem 0 1rem;
}

.note {
  font-size: 0.88rem;
}

.output {
  margin-top: 1rem;
  padding-top: 0.6rem;
  border-top: 1px solid var(--vp-c-border, #7894b6);
  overflow-wrap: anywhere;
}

.output p {
  margin: 0.4rem 0;
}
</style>
