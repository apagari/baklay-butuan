<script setup lang="ts">
import { destinationPath } from "~/utils/destination-adapter";

// The newest review on the site, from the same feed as the Community page.
// The card stays hidden until there is a real review to show.
const { reviews, load } = useCommunityFeed();
onMounted(() => load({}));

const latest = computed(() => reviews.value[0] ?? null);
const excerpt = computed(() => {
  const text = latest.value?.text ?? "";
  return text.length > 120 ? `${text.slice(0, 117).trimEnd()}…` : text;
});
</script>

<template>
  <section id="community" class="community-section">
    <div class="community-intro">
      <p class="eyebrow">SHARED BY LOCALS</p>
      <h2>Discover Together</h2>
      <p>Real stories, helpful tips, and new favorites—shared by people who know and love Butuan.</p>
      <AppButton to="/community">Join the Community <AppIcon name="arrow" :size="18" /></AppButton>
    </div>
    <article v-if="latest" class="review-card">
      <PlaceImage
        :alt="latest.photoUrls[0] ? `Photo from a review of ${latest.establishment}` : 'Agusan River waterfront and red bridge in Butuan City'"
        fallback="Community review photo"
        :src="latest.photoUrls[0] || '/images/home/community-review-photo.webp'"
      />
      <div class="review-content">
        <div class="review-meta">
          <UserAvatar :image="latest.avatarUrl" :name="latest.name" />
          <span>
            <strong>{{ latest.name }}</strong>
            <small><NuxtLink :to="destinationPath(latest.destinationId)">{{ latest.establishment }}</NuxtLink> · {{ latest.date }}</small>
          </span>
          <span class="review-rating" role="img" :aria-label="`${latest.rating} out of 5 stars`">
            <AppIcon name="star" :size="14" /> {{ latest.rating }}
          </span>
        </div>
        <blockquote>“{{ excerpt }}”</blockquote>
      </div>
    </article>
  </section>
</template>
