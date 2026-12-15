<script setup lang="ts">
// The meaning of a star rating: 1–2 are bad, 3–5 are good.
defineProps<{ label: string; group: "good" | "bad" }>();
</script>

<template>
  <span :class="['rating-label', `rating-label--${group}`]">{{ label }}</span>
</template>
