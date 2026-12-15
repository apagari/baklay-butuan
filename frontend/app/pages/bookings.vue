<script setup lang="ts">
import { storeToRefs } from "pinia";
import type { BookingStatus } from "~/types/booking";
import { useBookingStore } from "~/stores/booking";

const { role } = useSession();
const bookingStore = useBookingStore();
const { bookings, pendingCount, loading, loaded, error } = storeToRefs(bookingStore);
const isOwner = computed(() => role.value === "establishment");
const title = computed(() => (isOwner.value ? "Booking Requests" : "My Bookings"));
useHead({ title: () => `${title.value} · Baklay Butuan` });

const status = ref<BookingStatus | "all">("all");
const statusOptions = [
  { value: "all", label: "All bookings" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "declined", label: "Declined" },
  { value: "cancelled", label: "Cancelled" },
  { value: "completed", label: "Completed" },
];

// Owners with several listings can narrow the list to one place.
const listing = ref("all");
const listingOptions = computed(() => {
  const names = new Map(bookings.value.map((booking) => [booking.destinationId, booking.place.name]));
  return [
    { value: "all", label: "All listings" },
    ...[...names].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label)),
  ];
});

const shown = computed(() =>
  bookings.value.filter(
    (booking) =>
      (status.value === "all" || booking.status === status.value) &&
      (listing.value === "all" || booking.destinationId === listing.value),
  ),
);

const actionBusy = ref(false);
const actionError = ref("");
const actionNotice = ref("");
const doneText: Record<Exclude<BookingStatus, "pending">, string> = {
  confirmed: "Booking confirmed.",
  declined: "Booking declined.",
  cancelled: "Booking cancelled.",
  completed: "Booking marked completed.",
};

async function changeStatus(id: string, next: Exclude<BookingStatus, "pending">) {
  if (actionBusy.value) return;
  actionBusy.value = true;
  actionError.value = "";
  actionNotice.value = "";
  try {
    const result = await bookingStore.updateStatus(id, next);
    if ("booking" in result) actionNotice.value = doneText[next];
    else actionError.value = result.message;
  } finally {
    actionBusy.value = false;
  }
}

function refresh() {
  actionError.value = "";
  actionNotice.value = "";
  void bookingStore.fetchBookings();
}

watch(role, () => {
  status.value = "all";
  listing.value = "all";
  refresh();
});
onMounted(refresh);
</script>

<template>
  <main class="directory-page">
    <section class="activity-page page-width">
      <div class="feed-toolbar">
        <div>
          <p class="eyebrow">{{ isOwner ? "MANAGE YOUR REQUESTS" : "PLAN YOUR VISIT" }}</p>
          <h1>{{ title }}</h1>
          <p v-if="loaded && !error" class="activity-summary" role="status">
            {{ pendingCount }} {{ isOwner ? "waiting for your reply" : "waiting for confirmation" }}
          </p>
        </div>
        <div class="feed-filters">
          <SelectField v-if="isOwner && listingOptions.length > 2" v-model="listing" label="Listing" :options="listingOptions" />
          <SelectField v-model="status" label="Status" :options="statusOptions" />
          <AppButton variant="secondary" :disabled="loading || actionBusy" @click="refresh">
            {{ loading ? "Refreshing..." : "Refresh bookings" }}
          </AppButton>
        </div>
      </div>
      <p class="prototype-note">
        {{ isOwner
          ? "Confirm or decline each request. Once the date arrives, mark confirmed bookings as completed so guests can leave a verified review."
          : "Bookings are requests: the establishment confirms or declines each one. No payment is taken here." }}
      </p>
      <p v-if="error && !loaded" class="form-error" role="alert">{{ error }} Use Refresh bookings to retry.</p>
      <p v-if="actionError" class="form-error" role="alert">{{ actionError }}</p>
      <p v-if="actionNotice" role="status">{{ actionNotice }}</p>
      <p v-if="loading && !loaded" role="status">Loading bookings...</p>
      <div v-if="loaded && shown.length" class="booking-list">
        <BookingCard v-for="booking in shown" :key="booking.id" :booking="booking" :busy="actionBusy || loading" @change-status="changeStatus" />
      </div>
      <div v-else-if="loaded" class="no-results compact-empty">
        <h2>{{ bookings.length ? "No bookings match these filters" : "No bookings yet" }}</h2>
        <p>{{ isOwner ? "Requests from clients will appear here." : "Open a place in the directory to request a booking." }}</p>
        <AppButton v-if="!isOwner" to="/explore">Explore places</AppButton>
      </div>
    </section>
  </main>
</template>
