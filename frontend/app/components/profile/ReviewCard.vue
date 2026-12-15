
<script setup lang="ts">
import type { ReviewViewModel } from "~/types";
import { useMyReviewsStore } from "~/stores/my-reviews";
import { destinationPath } from "~/utils/destination-adapter";

const props = defineProps<{
  review: ReviewViewModel;
}>();

const emit = defineEmits<{ edit: [] }>();

const myReviews = useMyReviewsStore();

const place = computed(() => myReviews.places[props.review.destinationId] ?? null);

const detailPath = computed(() => destinationPath(props.review.destinationId));
</script>
<template>
  <article class="profile-review-card">
    <NuxtLink
      class="profile-review-place"
      :to="detailPath"
    >
      <PlaceImage
        v-if="place"
        :alt="`${place.name} thumbnail`"
        :fallback="`${place.name} photo unavailable`"
        :src="place.photo || undefined"
      />

      <ImagePlaceholder
        v-else
        label="Place photo unavailable"
      />

      <span>
        <small>
          {{ place?.category ?? review.category }}
        </small>

        <strong>{{ review.establishment || "Place unavailable" }}</strong>

        <em>
          {{ place?.location ?? "Location unavailable" }}
        </em>
      </span>
    </NuxtLink>

    <div class="profile-review-content">
      <div class="profile-review-meta">
        <span class="feed-stars">
          <AppIcon
            v-for="index in review.rating"
            :key="index"
            name="star"
            :size="14"
          />
        </span>

        <RatingLabel :label="review.ratingLabel" :group="review.ratingGroup" />

        <small>{{ review.date }}</small>
      </div>

      <p
        v-if="review.verifiedVisit"
        class="review-verification"
      >
        ✓ Verified visit
      </p>

      <h3 class="review-title">{{ review.title }}</h3>
      <p>{{ review.text }}</p>
      <ReviewPhotos :review="review" />
      <ReviewOwnerActions :review="review" @edit="emit('edit')" />
    </div>
  </article>
</template>
