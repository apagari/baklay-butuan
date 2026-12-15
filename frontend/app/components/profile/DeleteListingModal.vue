<script setup lang="ts">
import type { Destination } from "~/types/destination";
import { useListingService } from "~/services/listing.service";
import { apiErrorMessage } from "~/utils/api-error";

// Deletes a listing for good, with everything attached to it.
const props = defineProps<{ place: Destination }>();
const emit = defineEmits<{ close: []; deleted: [id: string] }>();
const { user } = useSession();
const service = useListingService();

const error = ref("");
const deleting = ref(false);
watch(user, () => emit("close"));

async function confirmDelete() {
  if (deleting.value) return;
  error.value = "";
  deleting.value = true;
  try {
    await service.deleteListing(props.place.id);
    emit("deleted", props.place.id);
    emit("close");
  } catch (deleteError) {
    error.value = apiErrorMessage(deleteError, "Unable to delete this listing.");
  } finally {
    deleting.value = false;
  }
}
</script>

<template>
  <AppDialog dialog-class="review-modal" labelledby="delete-listing-title" :close-disabled="deleting" @close="emit('close')">
    <p class="eyebrow">DELETE LISTING</p>
    <h2 id="delete-listing-title">Delete {{ place.name }}?</h2>
    <p class="modal-intro">
      This can't be undone. The listing is removed from the directory together
      with its reviews and their photos, saves, bookings, inquiries and messages.
    </p>
    <p v-if="error" class="form-error" role="alert">{{ error }}</p>
    <div class="form-actions">
      <AppButton :disabled="deleting" @click="confirmDelete">{{ deleting ? "Deleting..." : "Delete Listing" }}</AppButton>
      <AppButton variant="secondary" :disabled="deleting" @click="emit('close')">Keep Listing</AppButton>
    </div>
  </AppDialog>
</template>
