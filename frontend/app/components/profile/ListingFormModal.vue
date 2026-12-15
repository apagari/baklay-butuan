<script setup lang="ts">
import type { Destination } from "~/types/destination";
import { useListingService } from "~/services/listing.service";
import {
  LISTING_LIMITS,
  emptyListingForm,
  listingFormFrom,
  toListingBody,
} from "~/utils/listings";
import { apiErrorMessage } from "~/utils/api-error";

// Adds a listing, or edits one. The cover photo is uploaded after the details
// are saved, so a refused photo never loses the rest of the form.
const props = defineProps<{ place?: Destination | null }>();
const emit = defineEmits<{ close: []; saved: [place: Destination] }>();

const { user } = useSession();
const service = useListingService();
const destinationStore = useDestinationStore();

const editing = computed(() => Boolean(props.place));
const form = reactive(props.place ? listingFormFrom(props.place) : emptyListingForm());
const categoryOptions = ref<{ value: string; label: string }[]>([]);
const cover = ref<File | null>(null);
const error = ref("");
const submitting = ref(false);
/** Set when the details saved but the photo was refused. */
const savedPlace = ref<Destination | null>(null);
watch(user, () => emit("close"));

onMounted(async () => {
  const categories = await destinationStore.fetchCategories();
  categoryOptions.value = categories.map((category) => ({ value: String(category.id), label: category.name }));
});

function pickCover(event: Event) {
  const input = event.target as HTMLInputElement;
  cover.value = input.files?.[0] ?? null;
}

function closeModal() {
  if (submitting.value) return;
  if (savedPlace.value) emit("saved", savedPlace.value);
  emit("close");
}

async function save() {
  if (submitting.value) return;
  error.value = "";
  // A dropdown, so the API's "integer" wording would only confuse.
  if (!form.categoryId) {
    error.value = "Choose a category.";
    return;
  }
  submitting.value = true;
  try {
    let place = savedPlace.value;
    if (!place) {
      const body = toListingBody(form, editing.value);
      place = props.place
        ? await service.updateListing(props.place.id, body)
        : await service.createListing(body);
      savedPlace.value = place;
    }
    if (cover.value) {
      try {
        place = await service.uploadCover(place.id, cover.value);
      } catch (photoError) {
        error.value = `Details saved, but the cover photo was refused: ${apiErrorMessage(photoError, "Unable to upload this photo.")}`;
        return;
      }
    }
    emit("saved", place);
    emit("close");
  } catch (saveError) {
    error.value = apiErrorMessage(saveError, "Unable to save this listing.");
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <AppDialog dialog-class="review-modal" labelledby="listing-form-title" :close-disabled="submitting" @close="closeModal">
    <p class="eyebrow">{{ editing ? "EDIT LISTING" : "NEW LISTING" }}</p>
    <h2 id="listing-form-title">{{ editing ? place?.name : "Add a Listing" }}</h2>
    <p class="modal-intro">
      {{ editing
        ? "Changes show in the directory right away."
        : "Your listing appears in the directory as soon as you save it, and clients can book and inquire." }}
    </p>
    <form class="review-form" novalidate @submit.prevent="save">
      <SelectField
        v-model="form.categoryId"
        label="Category"
        name="category"
        :options="categoryOptions"
        placeholder="Choose a category"
      />
      <FormField label="Name">
        <input v-model="form.name" :disabled="submitting || !!savedPlace" :maxlength="LISTING_LIMITS.name" name="name" required />
      </FormField>
      <FormField label="Address">
        <input v-model="form.address" :disabled="submitting || !!savedPlace" :maxlength="LISTING_LIMITS.address" name="address" required />
      </FormField>
      <FormField label="Description (optional)">
        <textarea v-model="form.description" :disabled="submitting || !!savedPlace" :maxlength="LISTING_LIMITS.description" name="description" rows="4" />
      </FormField>
      <small>{{ form.description.trim().length }}/{{ LISTING_LIMITS.description }} characters</small>
      <FormField label="Contact number (optional)">
        <input v-model="form.contactNumber" :disabled="submitting || !!savedPlace" :maxlength="LISTING_LIMITS.contactNumber" name="contact-number" placeholder="e.g. 0912 345 6789" type="tel" />
      </FormField>
      <FormField label="Opening hours (optional)">
        <input v-model="form.openingHours" :disabled="submitting || !!savedPlace" :maxlength="LISTING_LIMITS.openingHours" name="opening-hours" placeholder="e.g. Mon-Sat, 8 AM - 9 PM" />
      </FormField>
      <FormField :label="editing && place?.image ? 'Replace cover photo (optional)' : 'Cover photo (optional)'">
        <input accept="image/jpeg,image/png,image/webp" :disabled="submitting" name="cover" type="file" @change="pickCover" />
      </FormField>
      <small>JPEG, PNG or WebP, up to 5 MB.</small>
      <p v-if="error" class="form-error" role="alert">{{ error }}</p>
      <div class="form-actions">
        <AppButton type="submit" :disabled="submitting">
          {{ submitting ? "Saving..." : savedPlace ? "Try Photo Again" : editing ? "Save Changes" : "Add Listing" }}
        </AppButton>
        <AppButton variant="secondary" :disabled="submitting" @click="closeModal">
          {{ savedPlace ? "Skip Photo" : "Cancel" }}
        </AppButton>
      </div>
    </form>
  </AppDialog>
</template>
