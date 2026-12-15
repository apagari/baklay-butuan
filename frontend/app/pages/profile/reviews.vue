<script setup lang="ts">
import type { ReviewViewModel } from "~/types";

useHead({ title: "My Reviews · Baklay Butuan" });

const {
  myReviews,
  reviewsLoading,
  reviewsError,
  refreshReviews,
} = useMyActivity();

const { isClient } = useSession();

const editing = ref<ReviewViewModel | null>(null);
</script>

<template>
  <div>
    <div class="profile-section-heading">
      <div>
        <p class="eyebrow">YOUR TRAVEL DIARY</p>
        <h2>My Reviews</h2>
      </div>

      <span>
        {{
          reviewsLoading || reviewsError
            ? "—"
            : myReviews.length
        }}
        {{ myReviews.length === 1 && !reviewsLoading && !reviewsError ? "review" : "reviews" }}
      </span>
    </div>

    <div
      v-if="reviewsLoading"
      class="no-results compact-empty"
      role="status"
    >
      <h3>Loading your reviews...</h3>
    </div>

    <div
      v-else-if="reviewsError"
      class="no-results compact-empty"
      role="alert"
    >
      <h3>Unable to load reviews</h3>

      <p>{{ reviewsError }}</p>

      <AppButton @click="refreshReviews">
        Try Again
      </AppButton>
    </div>

    <div
      v-else-if="myReviews.length"
      class="profile-review-list"
    >
      <ProfileReviewCard
        v-for="review in myReviews"
        :key="review.id"
        :review="review"
        @edit="editing = review"
      />
    </div>

    <div v-else class="no-results compact-empty">
      <h3>No reviews yet</h3>

      <template v-if="isClient">
        <p>
          Places you mark as visited in Saved Places
          are ready for a review.
        </p>

        <AppButton to="/profile/saved">
          Go to Saved Places
        </AppButton>
      </template>

      <p v-else>
        Only client accounts can submit reviews.
      </p>
    </div>

    <ReviewModal
      v-if="editing"
      :review="editing"
      @close="editing = null"
    />
  </div>
</template>
