<script setup lang="ts">
import type { ReviewViewModel } from "~/types";
import type { Review } from "~/types/review";
import { useSavedPlaceStore } from "~/stores/saved-place";
import { RATING_LABELS, REVIEW_LIMITS } from "~/utils/review-adapter";

// Write or edit a review. With no place given, the client picks one of the
// places they marked as visited and haven't reviewed yet.
const props = withDefaults(
  defineProps<{
    place?: { id: string; name: string } | null;
    review?: ReviewViewModel | null;
    /** Whether the client has visited the place; null when unknown. */
    visited?: boolean | null;
  }>(),
  { place: null, review: null, visited: null },
);

const emit = defineEmits<{
  close: [];
  saved: [review: Review];
}>();

const { isClient } = useSession();
const savedPlaceStore = useSavedPlaceStore();
const actions = useReviewActions();

const editing = computed(() => Boolean(props.review));
const placeId = ref(props.place?.id ?? props.review?.destinationId ?? "");
const stars = ref(props.review?.rating ?? 0);
const title = ref(props.review?.title ?? "");
const text = ref(props.review?.text ?? "");
const keptPhotos = ref([...(props.review?.photos ?? [])]);
const newFiles = ref<File[]>([]);
const error = ref("");
const notice = ref("");
const submitted = ref(false);
const markingVisited = ref(false);
const visitedNow = ref(false);

const busy = computed(() => actions.busy.value || markingVisited.value);
const titleCount = computed(() => Array.from(title.value.trim()).length);
const textCount = computed(() => Array.from(text.value.trim()).length);
const photoRoom = computed(() => REVIEW_LIMITS.photosMax - keptPhotos.value.length);
const ratingHint = computed(() => RATING_LABELS[stars.value]);

// Places the client can review from here: visited and not yet reviewed.
const eligible = computed(() =>
  savedPlaceStore.savedPlaces.filter(record => record.visitedAt && !record.reviewId),
);
const placeOptions = computed(() =>
  eligible.value.map(record => ({ value: record.destinationId, label: record.place.name })),
);
const placeName = computed(() =>
  props.place?.name ??
  props.review?.establishment ??
  eligible.value.find(record => record.destinationId === placeId.value)?.place.name ??
  "",
);
const needsVisit = computed(() => props.visited === false && !visitedNow.value && !editing.value);

onMounted(() => {
  if (!props.place && !props.review) void savedPlaceStore.fetchCurrentUserSavedPlaces();
});

watch(isClient, value => {
  if (!value) emit("close");
});

function onFiles(event: Event) {
  const input = event.target as HTMLInputElement;
  const files = Array.from(input.files ?? []);
  newFiles.value = files.slice(0, Math.max(0, photoRoom.value));
  notice.value =
    files.length > newFiles.value.length
      ? `Only ${REVIEW_LIMITS.photosMax} photos fit on a review; the first ${newFiles.value.length} were kept.`
      : "";
}

// Records a visit that already happened, so the review can be posted.
async function markVisited() {
  if (!placeId.value || markingVisited.value) return;
  markingVisited.value = true;
  error.value = "";
  try {
    const record = savedPlaceStore.findByDestination(placeId.value);
    const ok = record
      ? await savedPlaceStore.setVisited(record.id, true)
      : Boolean(await savedPlaceStore.savePlace(placeId.value, true));
    if (ok) visitedNow.value = true;
    else error.value = savedPlaceStore.error || "Unable to mark this place as visited.";
  } finally {
    markingVisited.value = false;
  }
}

async function removeKeptPhoto(photoId: string) {
  if (!props.review || busy.value) return;
  if (!window.confirm("Remove this photo from your review?")) return;
  const ok = await actions.removePhoto(props.review.id, photoId);
  if (ok) keptPhotos.value = keptPhotos.value.filter(photo => photo.id !== photoId);
  else error.value = actions.error.value;
}

async function submit() {
  if (busy.value) return;
  error.value = "";
  if (!placeId.value) {
    error.value = "Choose the place you are reviewing.";
    return;
  }
  if (stars.value < 1) {
    error.value = "Choose a star rating.";
    return;
  }

  const input = { rating: stars.value, title: title.value.trim(), text: text.value.trim() };
  const saved = props.review
    ? await actions.updateReview(props.review.id, input)
    : await actions.createReview(placeId.value, input);

  if (!saved) {
    error.value = actions.error.value;
    return;
  }

  let result = saved;
  if (newFiles.value.length) {
    const photos = await actions.addPhotos(saved.id, newFiles.value);
    if (photos) result = (await actions.reload(saved.id)) ?? saved;
    else notice.value = actions.error.value;
  }

  emit("saved", result);
  submitted.value = true;
}

function closeModal() {
  if (!busy.value) emit("close");
}
</script>

<template>
  <AppDialog dialog-class="review-modal" labelledby="review-modal-title" :close-disabled="busy" @close="closeModal">
    <div v-if="submitted" class="confirmation-state">
      <span class="confirmation-icon">✓</span>
      <p class="eyebrow">{{ editing ? "REVIEW UPDATED" : "REVIEW POSTED" }}</p>
      <h2 id="review-modal-title">Thank you for sharing.</h2>
      <p>
        {{ editing ? "Your changes are saved" : "Your review is now live" }}
        on {{ placeName || "the place's page" }}.
      </p>
      <p v-if="notice" class="form-error" role="alert">{{ notice }}</p>
      <AppButton @click="closeModal">Done</AppButton>
    </div>

    <template v-else>
      <p class="eyebrow">{{ editing ? "UPDATE YOUR EXPERIENCE" : "SHARE YOUR EXPERIENCE" }}</p>
      <h2 id="review-modal-title">{{ editing ? "Edit Your Review" : "Write a Review" }}</h2>
      <p class="modal-intro">
        <template v-if="placeName">For {{ placeName }}. </template>
        Share your honest experience to help others discover Butuan.
      </p>

      <div v-if="!isClient" role="alert">
        <p>Only client accounts can submit reviews.</p>
        <AppButton @click="closeModal">Close</AppButton>
      </div>

      <div v-else-if="!place && !review && savedPlaceStore.loading && !eligible.length" role="status">
        <p>Loading the places you visited...</p>
      </div>

      <div v-else-if="!place && !review && !eligible.length" class="review-form-empty">
        <p class="prototype-note">
          Reviews are for places you've been to. Mark a saved place as visited,
          or complete a booking, and it will appear here.
        </p>
        <div class="form-actions">
          <AppButton to="/profile/saved">Go to Saved Places</AppButton>
          <AppButton variant="secondary" @click="closeModal">Close</AppButton>
        </div>
      </div>

      <form v-else class="review-form" novalidate @submit.prevent="submit">
        <SelectField
          v-if="!place && !review"
          v-model="placeId"
          label="Place you visited"
          name="destination"
          :options="placeOptions"
          placeholder="Select a place"
        />

        <div v-if="needsVisit" class="prototype-note review-visit-note">
          <span>Reviews are for places you've been to. Been here already?</span>
          <AppButton variant="secondary" :disabled="markingVisited" @click="markVisited">
            {{ markingVisited ? "Saving..." : "I've visited this place" }}
          </AppButton>
        </div>
        <p v-else-if="visitedNow" class="prototype-note">Marked as visited. You can post your review now.</p>

        <fieldset :disabled="busy">
          <legend>Your rating</legend>
          <div class="star-picker">
            <button
              v-for="star in 5"
              :key="star"
              :aria-label="`${star} star${star > 1 ? 's' : ''}, ${RATING_LABELS[star]?.label}`"
              :aria-pressed="star === stars"
              :class="{ 'is-selected': star <= stars }"
              type="button"
              @click="stars = star"
            >
              <AppIcon name="star" :size="24" />
            </button>
            <span
              v-if="ratingHint"
              :class="['rating-label', `rating-label--${ratingHint.group}`]"
            >
              {{ ratingHint.label }}
            </span>
          </div>
        </fieldset>

        <FormField label="Title">
          <input
            v-model="title"
            :disabled="busy"
            :maxlength="REVIEW_LIMITS.titleMax"
            name="title"
            placeholder="Sum it up in a few words"
            type="text"
          />
        </FormField>
        <small>{{ titleCount }}/{{ REVIEW_LIMITS.titleMax }} characters · At least {{ REVIEW_LIMITS.titleMin }}</small>

        <FormField label="Your review">
          <textarea
            v-model="text"
            :disabled="busy"
            :maxlength="REVIEW_LIMITS.textMax"
            name="review"
            placeholder="What should other visitors know?"
            rows="5"
          />
        </FormField>
        <small>{{ textCount }}/{{ REVIEW_LIMITS.textMax }} characters · At least {{ REVIEW_LIMITS.textMin }}</small>

        <div class="review-photo-field">
          <span class="review-photo-label">Photos (optional)</span>
          <div v-if="keptPhotos.length" class="review-photo-gallery review-photo-gallery--edit">
            <span v-for="(photo, index) in keptPhotos" :key="photo.id" class="review-photo-item">
              <img :alt="`Photo ${index + 1} of your review`" :src="photo.url" />
              <button
                :aria-label="`Remove photo ${index + 1}`"
                class="review-photo-remove"
                :disabled="busy"
                type="button"
                @click="removeKeptPhoto(photo.id)"
              >
                ×
              </button>
            </span>
          </div>
          <input
            v-if="photoRoom > 0"
            accept="image/jpeg,image/png,image/webp"
            :disabled="busy"
            multiple
            name="photos"
            type="file"
            @change="onFiles"
          />
          <small>
            JPEG, PNG or WebP, up to 5 MB each. {{ photoRoom }} of {{ REVIEW_LIMITS.photosMax }} photo slots left.
            <template v-if="newFiles.length"> {{ newFiles.length }} selected.</template>
          </small>
        </div>

        <p v-if="notice" class="prototype-note">{{ notice }}</p>
        <p v-if="error" class="form-error" role="alert">{{ error }}</p>

        <div class="form-actions">
          <AppButton type="submit" :disabled="busy">
            {{ actions.busy.value ? "Saving..." : editing ? "Save Changes" : "Post Review" }}
          </AppButton>
          <AppButton type="button" variant="secondary" :disabled="busy" @click="closeModal">
            Cancel
          </AppButton>
        </div>
      </form>
    </template>
  </AppDialog>
</template>
