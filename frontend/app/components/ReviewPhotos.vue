<script setup lang="ts">
import type { ReviewViewModel } from "~/types";

// Photos attached to a review, as the API's public image URLs.
defineProps<{ review: ReviewViewModel }>();
</script>

<template>
  <div v-if="review.photoUrls.length" class="review-photo-gallery">
    <img
      v-for="(src, index) in review.photoUrls"
      :key="src"
      :alt="`Photo ${index + 1} from ${review.name}'s review${review.establishment ? ` of ${review.establishment}` : ''}`"
      loading="lazy"
      :src="src"
    />
  </div>
</template>
