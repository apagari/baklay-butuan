<script setup lang="ts">
import type { DestinationViewModel } from "~/types";
import type { SavedPlace } from "~/types/saved-place";
import { useDestinationService } from "~/services/destination.service";
import { useSavedPlaceStore } from "~/stores/saved-place";
import {
  destinationPath,
  toDestinationViewModel,
} from "~/utils/destination-adapter";
import {
  formatVisitDate,
  needsReview,
  savedPlaceStage,
  savedPlaceToViewModel,
} from "~/utils/saved-place-adapter";

useHead({ title: "Saved Places · Baklay Butuan" });

type Tab = "all" | "to_visit" | "visited";

const authStore = useAuthStore();
const savedPlaceStore = useSavedPlaceStore();
const destinationService = useDestinationService();
const { savedRecords, savedLoading, savedError, refreshSavedPlaces } = useMyActivity();

const tab = ref<Tab>("all");
const busyId = ref<string | null>(null);
const actionError = ref("");
const actionNotice = ref("");
const modal = ref<{ kind: "book" | "inquire"; place: DestinationViewModel } | null>(null);
let version = 0;

const records = computed(() =>
  authStore.isClient
    ? [...savedRecords.value].sort((a, b) => b.savedAt.localeCompare(a.savedAt))
    : [],
);
const toVisit = computed(() => records.value.filter(record => !record.visitedAt));
const visited = computed(() => records.value.filter(record => record.visitedAt));
const shown = computed(() =>
  tab.value === "to_visit" ? toVisit.value : tab.value === "visited" ? visited.value : records.value,
);
const tabs = computed(() => [
  { value: "all" as const, label: "All", count: records.value.length },
  { value: "to_visit" as const, label: "To visit", count: toVisit.value.length },
  { value: "visited" as const, label: "Visited", count: visited.value.length },
]);

watch([() => authStore.currentUser?.id, () => authStore.isAuthenticated], () => {
  version++;
  busyId.value = null;
  modal.value = null;
  actionError.value = "";
  actionNotice.value = "";
}, { flush: "sync" });
onBeforeUnmount(() => { version++; });

function visitLabel(record: SavedPlace) {
  const date = record.visitedAt ? formatVisitDate(record.visitedAt) : "";
  const stage = savedPlaceStage(record) === "reviewed" ? "Reviewed" : "Visited";
  return date ? `${stage} · ${date}` : stage;
}

async function run(record: SavedPlace, action: () => Promise<void>) {
  if (busyId.value || modal.value) return;
  const request = ++version;
  busyId.value = record.id;
  actionError.value = "";
  actionNotice.value = "";
  try {
    await action();
  } catch {
    if (request === version) actionError.value = "Unable to complete this action. Please try again.";
  } finally {
    if (request === version) busyId.value = null;
  }
}

function toggleVisited(record: SavedPlace) {
  const markVisited = !record.visitedAt;
  return run(record, async () => {
    const ok = await savedPlaceStore.setVisited(record.id, markVisited);
    if (!ok) {
      actionError.value = savedPlaceStore.error || "Unable to update this place.";
      return;
    }
    actionNotice.value = markVisited
      ? `${record.place.name} moved to Visited.`
      : `${record.place.name} moved back to To visit.`;
  });
}

function remove(record: SavedPlace) {
  return run(record, async () => {
    if (!window.confirm(`Remove ${record.place.name} from your saved places?`)) return;
    const ok = await savedPlaceStore.unsavePlace(record.destinationId);
    if (ok) actionNotice.value = `${record.place.name} removed.`;
    else actionError.value = savedPlaceStore.error || "Unable to remove this place.";
  });
}

// Booking and inquiry forms need the full listing, loaded when opened.
function openForm(record: SavedPlace, kind: "book" | "inquire") {
  const request = version + 1;
  return run(record, async () => {
    const destination = await destinationService.getDestinationById(record.destinationId);
    if (request !== version) return;
    modal.value = { kind, place: toDestinationViewModel(destination) };
  });
}
</script>

<template>
  <div id="saved-places">
    <div class="profile-section-heading">
      <div>
        <p class="eyebrow">PLAN YOUR NEXT WALK</p>
        <h2>Saved Places</h2>
      </div>

      <span v-if="!savedLoading && !savedError && authStore.isClient">
        {{ records.length }} saved
      </span>
    </div>

    <div
      v-if="!authStore.isAuthenticated || !authStore.isClient"
      class="no-results compact-empty"
    >
      <h3>Saved Places is for client accounts</h3>
      <p>Establishment accounts cannot bookmark destinations.</p>
      <AppButton to="/explore">Explore places</AppButton>
    </div>

    <div
      v-else-if="savedLoading && !records.length"
      class="no-results compact-empty"
      role="status"
    >
      <h3>Loading saved places...</h3>
      <p>Retrieving your bookmarks.</p>
    </div>

    <div
      v-else-if="savedError && !records.length"
      class="no-results compact-empty"
      role="alert"
    >
      <h3>Unable to load saved places</h3>
      <p>{{ savedError }}</p>
      <AppButton @click="refreshSavedPlaces">
        Try Again
      </AppButton>
    </div>

    <template v-else-if="records.length">
      <div class="filter-row saved-tabs" role="group" aria-label="Filter saved places">
        <button
          v-for="item in tabs"
          :key="item.value"
          :aria-pressed="tab === item.value"
          :class="tab === item.value ? 'filter-button is-active' : 'filter-button'"
          type="button"
          @click="tab = item.value"
        >
          {{ item.label }} ({{ item.count }})
        </button>
      </div>

      <p v-if="actionError" class="form-error" role="alert">{{ actionError }}</p>
      <p v-if="actionNotice" class="saved-notice" role="status">{{ actionNotice }}</p>

      <div v-if="shown.length" class="results-grid">
        <DestinationResultCard
          v-for="record in shown"
          :key="record.id"
          :place="savedPlaceToViewModel(record)"
          hide-favorite
          hide-rating
        >
          <div class="saved-place-footer">
            <span
              v-if="record.visitedAt"
              class="status-badge status-badge--completed"
            >
              {{ visitLabel(record) }}
            </span>
            <span v-else class="status-badge status-badge--pending">To visit</span>

            <p v-if="needsReview(record)" class="prototype-note saved-review-prompt">
              How was it?
              <NuxtLink
                class="text-link"
                :to="{ path: destinationPath(record.destinationId), query: { review: '1' } }"
              >
                Write a review
                <AppIcon name="arrow" :size="14" />
              </NuxtLink>
            </p>
          </div>

          <div class="place-actions saved-place-actions">
            <AppButton
              v-if="!record.reviewId"
              :variant="record.visitedAt ? 'secondary' : 'primary'"
              :disabled="!!busyId || !!modal"
              @click="toggleVisited(record)"
            >
              {{ busyId === record.id ? "Saving..." : record.visitedAt ? "Not visited yet" : "Mark as visited" }}
            </AppButton>
            <AppButton variant="secondary" :disabled="!!busyId || !!modal" @click="openForm(record, 'book')">Book</AppButton>
            <AppButton variant="secondary" :disabled="!!busyId || !!modal" @click="openForm(record, 'inquire')">Inquire</AppButton>
            <AppButton variant="secondary" :disabled="!!busyId || !!modal" @click="remove(record)">Remove</AppButton>
          </div>
        </DestinationResultCard>
      </div>

      <div v-else class="no-results compact-empty">
        <template v-if="tab === 'to_visit'">
          <h3>Nothing left to visit</h3>
          <p>Every place you saved is marked as visited.</p>
        </template>
        <template v-else>
          <h3>No visits yet</h3>
          <p>Mark a saved place as visited after you go, then tell others how it was.</p>
        </template>
        <AppButton variant="secondary" @click="tab = 'all'">Show all saved places</AppButton>
      </div>
    </template>

    <div v-else class="no-results compact-empty">
      <span class="favorite-prompt-icon">
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path :d="heartPath" />
        </svg>
      </span>

      <h3>No saved places yet</h3>
      <p>Use the heart button on any establishment to add it here.</p>
      <AppButton to="/explore">Explore places</AppButton>
    </div>
    <BookingModal v-if="modal?.kind === 'book'" :place="modal.place" @close="modal = null" />
    <InquiryModal v-if="modal?.kind === 'inquire'" :place="modal.place" @close="modal = null" />
  </div>
</template>
