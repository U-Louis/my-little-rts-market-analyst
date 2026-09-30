<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";

withDefaults(
  defineProps<{
    align?: "start" | "end";
  }>(),
  { align: "start" },
);

const open = ref(false);
const root = ref<HTMLElement | null>(null);

function toggle(event: MouseEvent): void {
  event.stopPropagation();
  open.value = !open.value;
}

function onDocumentClick(event: MouseEvent): void {
  if (!root.value?.contains(event.target as Node)) {
    open.value = false;
  }
}

function onKey(event: KeyboardEvent): void {
  if (event.key === "Escape") {
    open.value = false;
  }
}

onMounted(() => {
  document.addEventListener("click", onDocumentClick);
  document.addEventListener("keydown", onKey);
});

onBeforeUnmount(() => {
  document.removeEventListener("click", onDocumentClick);
  document.removeEventListener("keydown", onKey);
});
</script>

<template>
  <span ref="root" class="help">
    <button
      type="button"
      class="help-btn"
      :aria-expanded="open"
      aria-label="What is this?"
      @click="toggle"
    >
      ?
    </button>
    <span v-if="open" class="help-pop" :class="align" role="note">
      <slot />
    </span>
  </span>
</template>
