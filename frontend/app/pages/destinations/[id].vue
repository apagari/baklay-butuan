<script setup lang="ts">
import type {
  DestinationViewModel,
  ReviewViewModel,
} from "~/types";

import type { Destination } from "~/types/destination";
import type { Review, ReviewSort } from "~/types/review";
import { useDestinationService } from "~/services/destination.service";
import { useReviewService } from "~/services/review.service";
import { toReviewViewModel } from "~/utils/review-adapter";

import {
  toDestinationViewModel,
  toDestinationViewModels,
} from "~/utils/destination-adapter";

import { apiErrorMessage, apiErrorStatus } from "~/utils/api-error";

type GalleryVariant =
  | "bood"
  | "balangay"
  | "almont"
  | "margies";

const galleryVariants: Record<string, GalleryVariant> = {
  "Bood Promontory Eco Park": "bood",
  "Balangay Boat / Maritime Heritage": "balangay",
  "Almont Inland Resort": "almont",
  "Margie's Kitchen": "margies",
};

const route = useRoute();
const router = useRouter();

const destinationService = useDestinationService();

const reviewService = useReviewService();

const { user, isClient, isAuthenticated } = useSession();

// Reviews of this place, newest first, a page at a time.
const reviewRecords = ref<Review[]>([]);
const reviewSort = ref<ReviewSort>("newest");
const reviewsPage = ref(0);
const reviewsTotalPages = ref(0);
const reviewsTotal = ref(0);
const reviewsLoading = ref(false);
const reviewsError = ref<string | null>(null);
const editingReview = ref<ReviewViewModel | null>(null);
const detail = ref<Destination | null>(null);
let reviewsVersion = 0;

async function refreshReviews(append = false) {
  const id = place.value?.id;
  if (!id) return;
  const version = ++reviewsVersion;
  reviewsLoading.value = true;
  reviewsError.value = null;
  try {
    const result = await reviewService.listForPlace(id, {
      page: append ? reviewsPage.value + 1 : 1,
      limit: 10,
      sort: reviewSort.value,
    });
    if (version !== reviewsVersion) return;
    reviewRecords.value = append
      ? [...reviewRecords.value, ...result.items.filter(item => !reviewRecords.value.some(known => known.id === item.id))]
      : result.items;
    reviewsPage.value = result.page;
    reviewsTotalPages.value = result.totalPages;
    reviewsTotal.value = result.total;
  } catch (caught) {
    if (version === reviewsVersion) {
      reviewsError.value = apiErrorMessage(caught, "Failed to load reviews.");
    }
  } finally {
    if (version === reviewsVersion) reviewsLoading.value = false;
  }
}

watch(reviewSort, () => refreshReviews());

const place = ref<DestinationViewModel | null>(null);
const allPlaces = ref<DestinationViewModel[]>([]);

const loading = ref(true);
const error = ref<string | null>(null);

const galleryIndex = ref(0);
const reviewOpen = ref(false);
const actionModal = ref<"booking" | "inquiry" | null>(null);
const canContact = computed(() => {
  const id = place.value?.establishmentId;
  return isAuthenticated.value && !!user.value && isClient.value &&
    typeof id === "string" && !!id.trim() && id === id.trim() && id !== "." && id !== "..";
});
const canBook = computed(() => canContact.value && place.value?.isBookable === true);
function openAction(action: "booking" | "inquiry") {
  if (actionModal.value || reviewOpen.value || !(action === "booking" ? canBook.value : canContact.value)) return;
  actionModal.value = action;
}
watch([user, isClient, isAuthenticated, () => route.params.id, () => place.value?.establishmentId], () => {
  actionModal.value = null;
}, { flush: "sync" });

let requestVersion = 0;

const routeId = computed(() =>
  String(route.params.id ?? ""),
);

async function loadDestination() {
  const version = ++requestVersion;
  const requestedId = routeId.value;

  loading.value = true;
  error.value = null;
  place.value = null;
  detail.value = null;
  reviewRecords.value = [];
  reviewsTotal.value = 0;
  editingReview.value = null;
  allPlaces.value = [];
  galleryIndex.value = 0;
  reviewOpen.value = false;
  actionModal.value = null;

  // Only numeric ids exist in the API; anything else is not found.
  if (!/^[1-9]\d*$/.test(requestedId)) {
    loading.value = false;
    return;
  }

  try {
    const destination =
      await destinationService.getDestinationById(requestedId);

    if (version !== requestVersion) return;

    detail.value = destination;
    place.value = toDestinationViewModel(destination);
    void refreshReviews();

    // Related places are optional: a failure here leaves the list empty.
    const related = await destinationService
      .listDestinations({ categoryId: destination.categoryId, limit: 4 })
      .catch(() => null);

    if (version !== requestVersion) return;

    allPlaces.value = related
      ? toDestinationViewModels(related.items)
      : [];
  } catch (caught) {
    if (version !== requestVersion) return;

    // A listing that doesn't exist shows "Place not found".
    if (apiErrorStatus(caught) !== 404) {
      error.value = apiErrorMessage(
        caught,
        "Failed to load destination details.",
      );
    }
  } finally {
    if (version === requestVersion) {
      loading.value = false;
    }
  }
}

watch(routeId, loadDestination);

// "How was it?" links here with ?review=1 to open the review form.
onMounted(async () => {
  await loadDestination();
  if (route.query.review === "1" && place.value && isClient.value) {
    await openReview();
  }
});

onBeforeUnmount(() => {
  requestVersion++;
});

const variant = computed(() =>
  place.value
    ? galleryVariants[place.value.name]
    : undefined,
);

const hasHeaderFavorite = computed(
  () =>
    variant.value === "bood" ||
    variant.value === "balangay",
);

useHead(() => ({
  title: loading.value
    ? "Loading destination · Baklay Butuan"
    : place.value
      ? `${place.value.name} · Baklay Butuan`
      : "Destination · Baklay Butuan",
}));

const score = computed(() => ({
  rating: Number(place.value?.rating ?? 0),
}));

const reviewCountLabel = computed(() => {
  const count = place.value?.reviews ?? 0;
  if (!count) return "No reviews yet";
  return `${count} ${count === 1 ? "review" : "reviews"}`;
});

const placeReviews = computed(() =>
  reviewRecords.value.map((review) =>
    toReviewViewModel(review, place.value),
  ),
);

const myReviewId = computed(() => detail.value?.myReviewId ?? null);

// Opens the form: a new review, or the client's own review to edit.
async function openReview() {
  if (!isClient.value || actionModal.value) return;
  editingReview.value = null;
  if (myReviewId.value) {
    const own =
      placeReviews.value.find((review) => review.id === myReviewId.value) ??
      (await reviewService.get(myReviewId.value).then(
        (review) => toReviewViewModel(review, place.value),
        () => null,
      ));
    if (!own) return;
    editingReview.value = own;
  }
  reviewOpen.value = true;
}

function closeReview() {
  reviewOpen.value = false;
  editingReview.value = null;
}

// A new, edited or deleted review changes the rating and the list.
async function afterReviewChange() {
  const id = place.value?.id;
  if (!id) return;
  try {
    const fresh = await destinationService.getDestinationById(id);
    if (place.value?.id !== id) return;
    detail.value = fresh;
    place.value = toDestinationViewModel(fresh);
  } catch {
    // The list below still refreshes.
  }
  await refreshReviews();
}

const galleryLabels = computed(() => {
  if (!place.value) return [];

  const name = place.value.name;

  return place.value.photos.length
    ? place.value.photos.map(
        (_, index) => `${name} · view ${index + 1}`,
      )
    : [
        `${name} · main view`,
        `${name} · visitor perspective`,
        `${name} · interior or grounds`,
      ];
});

const thumbnailIndexes = computed(() => {
  if (!place.value) return [];

  if (
    variant.value === "almont" ||
    variant.value === "margies"
  ) {
    return place.value.photos
      .map((_, index) => index)
      .filter(
        (index) => index !== galleryIndex.value,
      );
  }

  return galleryLabels.value.map(
    (_, index) => index,
  );
});

const related = computed(() =>
  place.value
    ? allPlaces.value
        .filter(
          (item) =>
            item.category === place.value!.category &&
            item.id !== place.value!.id,
        )
        .slice(0, 3)
    : [],
);

</script>

<template>
  <main v-if="loading" class="directory-page">
    <div
      class="page-width detail-not-found no-results"
      role="status"
    >
      <h1>Loading destination...</h1>
      <p>Retrieving destination information.</p>
    </div>
  </main>

  <main v-else-if="error" class="directory-page">
    <div
      class="page-width detail-not-found no-results"
      role="alert"
    >
      <h1>Unable to load destination</h1>
      <p>{{ error }}</p>

      <AppButton @click="loadDestination">
        Try Again
      </AppButton>

      <AppButton to="/explore" variant="secondary">
        Browse establishments
      </AppButton>
    </div>
  </main>

  <main v-else-if="!place" class="directory-page">
    <div class="page-width detail-not-found no-results">
      <h1>Place not found</h1>
      <p>This destination is not available.</p>

      <AppButton to="/explore">
        Browse establishments
      </AppButton>
    </div>
  </main>

  <main v-else class="directory-page detail-page">
    <section
      :class="[
        'detail-header page-width',
        { 'detail-header--bood': variant === 'bood', 'detail-header--balangay': variant === 'balangay' },
      ]"
    >
      <button class="back-button" type="button" @click="router.back()">← Back</button>
      <div class="detail-heading">
        <div>
          <p class="eyebrow">{{ place.category.toUpperCase() }}</p>
          <h1>{{ place.name }}</h1>
          <p class="detail-location">{{ place.location }}</p>
        </div>
        <div class="detail-actions">
          <FavoriteButton
            :class="{
              'favorite-button--bood-header': hasHeaderFavorite
            }"
            :destination-id="place.id"
            :place-name="place.name"
          />
          <div class="detail-rating" role="img" :aria-label="`${score.rating.toFixed(1)} out of 5 stars, ${reviewCountLabel}`">
            <AppIcon name="star" :size="20" />
              <strong>{{ score.rating.toFixed(1) }}</strong>
              <span>{{ reviewCountLabel }}</span>
          </div>
        </div>
      </div>
    </section>

    <section :class="['detail-gallery page-width', variant ? `detail-gallery--${variant}` : '']">
      <PlaceImage
        :alt="
          place.photos[galleryIndex]
            ? `${place.name}, photo ${galleryIndex + 1}`
            : `${place.name} gallery image unavailable`
        "
        :class="{ 'balangay-main': variant === 'balangay' }"
        eager
        :fallback="galleryLabels[galleryIndex] ?? ''"
        :src="place.photos[galleryIndex]"
      />
      <FavoriteButton
        v-if="hasHeaderFavorite"
        class="favorite-button--bood-gallery"
        :destination-id="place.id"
        :place-name="place.name"
      />
      <div class="gallery-thumbnails" role="group" aria-label="Photo gallery">
        <button
          v-for="index in thumbnailIndexes"
          :key="galleryLabels[index]"
          :aria-label="`Show ${galleryLabels[index]}`"
          :class="{ 'is-active': galleryIndex === index }"
          :aria-pressed="galleryIndex === index"
          type="button"
          @click="galleryIndex = index"
        >
          <PlaceImage
            :alt="
              place.photos[index]
                ? `Show photo ${index + 1} of ${place.name}`
                : `${place.name} photo ${index + 1} unavailable`
            "
            :fallback="`Photo ${index + 1} unavailable`"
            :src="place.photos[index]"
          />
        </button>
      </div>
    </section>

    <section class="detail-content page-width">
      <div class="detail-main">
        <p class="eyebrow">ABOUT THIS PLACE</p>
        <h2>A Butuan place worth discovering</h2>
        <p v-if="place.description">{{ place.description }}</p>
        <p>
          Details are kept up to date by the establishment.
          Send them an inquiry if you need to confirm anything
          before visiting.
        </p>
      </div>
      <aside class="place-info-card">
        <h3>Visitor information</h3>
        <dl>
          <div>
            <dt>Address</dt>
            <dd>{{ place.location }}</dd>
          </div>
          <div>
            <dt>Opening hours</dt>
            <dd>{{ place.openingHours || "Not listed" }}</dd>
          </div>
          <div>
            <dt>Contact</dt>
            <dd>{{ place.contactNumber || "Not listed" }}</dd>
          </div>
          <div>
            <dt>Location</dt>
            <dd>Butuan City, Agusan del Norte</dd>
          </div>
        </dl>
        <div v-if="canContact" class="place-actions">
          <AppButton v-if="canBook" @click="openAction('booking')">Request a Booking</AppButton>
          <AppButton variant="secondary" @click="openAction('inquiry')">Send an Inquiry</AppButton>
        </div>
      </aside>
    </section>

    <section id="reviews" class="detail-reviews page-width">
      <div class="detail-section-heading">
        <div>
          <p class="eyebrow">COMMUNITY FEEDBACK</p>

          <h2>Reviews of {{ place.name }}</h2>

          <small v-if="!reviewsError">
            {{ reviewsTotal }}
            {{ reviewsTotal === 1 ? "review" : "reviews" }}
          </small>
        </div>

        <div class="detail-review-controls">
          <SelectField
            v-if="reviewsTotal > 1"
            v-model="reviewSort"
            label="Sort"
            :options="[
              { value: 'newest', label: 'Newest' },
              { value: 'highest', label: 'Highest rated' },
              { value: 'lowest', label: 'Lowest rated' },
            ]"
          />

          <AppButton
            v-if="isClient"
            :disabled="!!actionModal"
            @click="openReview"
          >
            {{ myReviewId ? "Edit Your Review" : "Write a Review" }}
          </AppButton>

          <small v-else>
            Only clients can submit reviews.
          </small>
        </div>
      </div>

      <div
        v-if="reviewsLoading && !placeReviews.length"
        class="no-results compact-empty"
        role="status"
      >
        <h3>Loading reviews...</h3>
      </div>

      <div
        v-else-if="reviewsError && !placeReviews.length"
        class="no-results compact-empty"
        role="alert"
      >
        <h3>Unable to load reviews</h3>

        <p>{{ reviewsError }}</p>

        <AppButton @click="refreshReviews()">
          Try Again
        </AppButton>
      </div>

      <div
        v-else-if="placeReviews.length"
        class="place-review-grid"
      >
        <article
          v-for="review in placeReviews"
          :key="review.id"
          class="place-review"
        >
          <div class="feed-user">
            <ReviewAvatar :review="review" />

            <span>
              <strong>{{ review.name }}</strong>
              <small>{{ review.date }}</small>
            </span>

            <span class="feed-stars" role="img" :aria-label="`${review.rating} out of 5 stars`">
              <AppIcon
                v-for="index in review.rating"
                :key="index"
                name="star"
                :size="14"
              />
            </span>
          </div>

          <div class="review-badges">
            <RatingLabel :label="review.ratingLabel" :group="review.ratingGroup" />
            <span v-if="review.verifiedVisit" class="review-verification">
              ✓ Verified visit
            </span>
          </div>

          <h3 class="review-title">{{ review.title }}</h3>
          <p>{{ review.text }}</p>

          <ReviewPhotos :review="review" />

          <ReviewOwnerActions
            :review="review"
            @edit="editingReview = review; reviewOpen = true"
            @deleted="afterReviewChange"
          />
        </article>
      </div>

      <div v-else class="no-results compact-empty">
        <h3>No reviews yet</h3>

        <p>
          Been here? Be the first to tell others how it was.
        </p>
      </div>

      <div
        v-if="reviewsPage < reviewsTotalPages && placeReviews.length"
        class="back-actions"
      >
        <AppButton
          variant="secondary"
          :disabled="reviewsLoading"
          @click="refreshReviews(true)"
        >
          {{ reviewsLoading ? "Loading..." : "Show more reviews" }}
        </AppButton>
      </div>
    </section>

    <section v-if="related.length" class="related-section page-width">
      <div class="detail-section-heading">
        <div>
          <p class="eyebrow">KEEP EXPLORING</p>
          <h2>Related establishments</h2>
        </div>
      </div>
      <div class="results-grid">
        <DestinationResultCard
          v-for="item in related"
          :key="item.id"
          :place="item"
        />
      </div>
    </section>

    <BookingModal v-if="actionModal === 'booking' && canBook" :place="place" @close="actionModal = null" />
    <InquiryModal v-if="actionModal === 'inquiry' && canContact" :place="place" @close="actionModal = null" />
    <ReviewModal
      v-if="reviewOpen"
      :place="{ id: place.id, name: place.name }"
      :review="editingReview"
      :visited="detail ? Boolean(detail.visitedAt) : null"
      @saved="afterReviewChange"
      @close="closeReview"
    />
  </main>
</template>
