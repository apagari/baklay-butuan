<script setup lang="ts">
import type { Destination } from "~/types/destination";
import { useListingService } from "~/services/listing.service";
import { toDestinationViewModel } from "~/utils/destination-adapter";
import { apiErrorMessage } from "~/utils/api-error";

useHead({ title: "My Listings · Baklay Butuan" });

const { user, isEstablishment } = useSession();
const service = useListingService();

const listings = ref<Destination[]>([]);
const loading = ref(false);
const loadError = ref("");
const notice = ref("");
const editingPlace = ref<Destination | null>(null);
const adding = ref(false);
const deletingPlace = ref<Destination | null>(null);
let version = 0;

async function load() {
  if (!isEstablishment.value) return;
  const requestId = ++version;
  loading.value = true;
  loadError.value = "";
  try {
    const items = await service.listMine();
    if (requestId === version) listings.value = items;
  } catch (error) {
    if (requestId === version) loadError.value = apiErrorMessage(error, "Unable to load your listings.");
  } finally {
    if (requestId === version) loading.value = false;
  }
}
onMounted(load);
watch(user, () => {
  listings.value = [];
  notice.value = "";
  void load();
});
onBeforeUnmount(() => { version++; });

function onSaved(place: Destination) {
  const index = listings.value.findIndex((item) => item.id === place.id);
  if (index >= 0) {
    listings.value.splice(index, 1, place);
    notice.value = `${place.name} was updated.`;
  } else {
    listings.value.unshift(place);
    notice.value = `${place.name} is now in the directory.`;
  }
}

function onDeleted(id: string) {
  const place = listings.value.find((item) => item.id === id);
  listings.value = listings.value.filter((item) => item.id !== id);
  notice.value = `${place?.name ?? "The listing"} was deleted.`;
}
</script>

<template>
  <div id="my-listings">
    <div class="profile-section-heading">
      <div>
        <p class="eyebrow">YOUR ESTABLISHMENTS</p>
        <h2>My Listings</h2>
      </div>
      <button v-if="isEstablishment && listings.length" type="button" @click="adding = true">Add Listing</button>
    </div>

    <div v-if="!isEstablishment" class="no-results compact-empty">
      <h3>For establishment accounts</h3>
      <p>Only establishment accounts can list places in the directory.</p>
    </div>

    <div v-else-if="loading && !listings.length" class="no-results compact-empty" role="status">
      <h3>Loading your listings...</h3>
    </div>

    <div v-else-if="loadError && !listings.length" class="no-results compact-empty" role="alert">
      <h3>Unable to load your listings</h3>
      <p>{{ loadError }}</p>
      <AppButton @click="load">Try Again</AppButton>
    </div>

    <template v-else-if="listings.length">
      <p v-if="notice" class="saved-notice" role="status">{{ notice }}</p>
      <div class="results-grid">
        <DestinationResultCard
          v-for="place in listings"
          :key="place.id"
          :place="toDestinationViewModel(place)"
          hide-favorite
        >
          <div class="place-actions saved-place-actions">
            <AppButton variant="secondary" @click="editingPlace = place">Edit</AppButton>
            <AppButton variant="secondary" @click="deletingPlace = place">Delete</AppButton>
          </div>
        </DestinationResultCard>
      </div>
    </template>

    <div v-else class="no-results compact-empty">
      <p v-if="notice" class="saved-notice" role="status">{{ notice }}</p>
      <h3>No listings yet</h3>
      <p>Add your establishment so clients can find, book and ask about it.</p>
      <AppButton @click="adding = true">Add Listing</AppButton>
    </div>

    <ProfileListingFormModal v-if="adding" @close="adding = false" @saved="onSaved" />
    <ProfileListingFormModal v-if="editingPlace" :place="editingPlace" @close="editingPlace = null" @saved="onSaved" />
    <ProfileDeleteListingModal v-if="deletingPlace" :place="deletingPlace" @close="deletingPlace = null" @deleted="onDeleted" />
  </div>
</template>
