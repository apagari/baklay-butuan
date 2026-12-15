<script setup lang="ts">
import type { DestinationViewModel } from "~/types";
import { useBookingStore } from "~/stores/booking";
import { addDays, BOOKING_LIMITS, isoDate } from "~/utils/bookings";

// Request a booking. Date, time, stay length and party size are checked by
// the server; its message is shown as it is.
const props = defineProps<{ place: DestinationViewModel }>();
const emit = defineEmits<{ close: [] }>();
const bookingStore = useBookingStore();
const { user, isClient } = useSession();

const today = isoDate(new Date());
const lastBookable = addDays(today, BOOKING_LIMITS.daysAhead);
const details = reactive({
  bookingDate: "",
  bookingTime: "",
  endDate: "",
  partySize: 2,
  specialRequest: "",
});
const error = ref("");
const submitted = ref(false);
const submitting = ref(false);

const endMin = computed(() => (details.bookingDate ? addDays(details.bookingDate, 1) : today));
const endMax = computed(() =>
  details.bookingDate ? addDays(details.bookingDate, BOOKING_LIMITS.stayMaxDays) : undefined,
);

watch([user, isClient, () => props.place.id], () => emit("close"), { flush: "sync" });

async function submit() {
  if (submitting.value || submitted.value) return;
  error.value = "";
  if (!details.bookingDate) {
    error.value = "Choose a date.";
    return;
  }
  submitting.value = true;
  try {
    const created = await bookingStore.createBooking({
      destinationId: props.place.id,
      bookingDate: details.bookingDate,
      bookingTime: details.bookingTime || undefined,
      endDate: details.endDate || undefined,
      partySize: Number(details.partySize),
      specialRequest: details.specialRequest,
    });
    if (created) submitted.value = true;
    else error.value = bookingStore.error || "Unable to send your booking request.";
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <AppDialog dialog-class="review-modal"
    :labelledby="submitted ? 'booking-confirmation-title' : 'booking-modal-title'"
    :close-disabled="submitting" @close="emit('close')">
    <div v-if="submitted" class="confirmation-state" role="status">
      <span class="confirmation-icon" aria-hidden="true">✓</span>
      <p class="eyebrow">REQUEST SENT</p>
      <h2 id="booking-confirmation-title">Waiting for confirmation.</h2>
      <p>Your request for {{ place.name }} is with the establishment. They can confirm or decline it, and you'll see the answer in My Bookings.</p>
      <AppButton to="/bookings">View My Bookings</AppButton>
    </div>
    <template v-else>
      <p class="eyebrow">REQUEST A BOOKING</p>
      <h2 id="booking-modal-title">{{ place.name }}</h2>
      <p class="modal-intro">Dates and times are in Philippine time. The establishment reviews each request.</p>
      <form class="review-form" novalidate @submit.prevent="submit">
        <div class="form-row">
          <FormField label="Date">
            <input v-model="details.bookingDate" :min="today" :max="lastBookable" name="date" type="date" required :disabled="submitting" />
          </FormField>
          <FormField label="Time (optional)">
            <input v-model="details.bookingTime" name="time" type="time" :disabled="submitting" />
          </FormField>
        </div>
        <FormField label="Until (optional, for stays)">
          <input v-model="details.endDate" :min="endMin" :max="endMax" name="end-date" type="date" :disabled="submitting || !details.bookingDate" />
        </FormField>
        <small>For a stay over several days, choose the last day, up to {{ BOOKING_LIMITS.stayMaxDays }} days after the first.</small>
        <FormField label="Party size">
          <input v-model.number="details.partySize" :min="BOOKING_LIMITS.partyMin" :max="BOOKING_LIMITS.partyMax" step="1" name="party-size" type="number" required :disabled="submitting" />
        </FormField>
        <FormField label="Special request (optional)">
          <textarea v-model="details.specialRequest" :maxlength="BOOKING_LIMITS.requestMax" name="special-request" placeholder="Anything the establishment should know?" rows="3" :disabled="submitting" />
        </FormField>
        <small>{{ details.specialRequest.trim().length }}/{{ BOOKING_LIMITS.requestMax }} characters</small>
        <p v-if="error" class="form-error" role="alert">{{ error }}</p>
        <div class="form-actions">
          <AppButton type="submit" :disabled="submitting">{{ submitting ? "Sending..." : "Send Request" }}</AppButton>
          <AppButton variant="secondary" :disabled="submitting" @click="emit('close')">Cancel</AppButton>
        </div>
      </form>
    </template>
  </AppDialog>
</template>
