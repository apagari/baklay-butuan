<script setup lang="ts">
import type { Booking, BookingStatus } from "~/types/booking";
import { bookingActions, formatDate, formatTime, stayNights } from "~/utils/bookings";
import { destinationPath } from "~/utils/destination-adapter";

const props = defineProps<{ booking: Booking; busy?: boolean }>();
const emit = defineEmits<{ changeStatus: [id: string, status: Exclude<BookingStatus, "pending">] }>();
const { role } = useSession();
const isOwner = computed(() => role.value === "establishment");
const heading = computed(() => (isOwner.value ? props.booking.clientName : props.booking.place.name));
const nights = computed(() => stayNights(props.booking));

// Refreshes once a minute so date-based actions appear on the right day.
const now = ref(new Date());
let timer: ReturnType<typeof setInterval> | undefined;
onMounted(() => { timer = setInterval(() => { now.value = new Date(); }, 60000); });
onBeforeUnmount(() => { if (timer !== undefined) clearInterval(timer); });

const actions = computed(() =>
  bookingActions(role.value, props.booking, now.value) as Exclude<BookingStatus, "pending">[],
);
const actionLabels: Record<Exclude<BookingStatus, "pending">, string> = {
  confirmed: "Confirm",
  declined: "Decline",
  cancelled: "Cancel booking",
  completed: "Mark completed",
};
const confirmText: Partial<Record<BookingStatus, string>> = {
  declined: "Decline this booking request?",
  cancelled: "Cancel this booking?",
};

function change(status: Exclude<BookingStatus, "pending">) {
  if (props.busy || !actions.value.includes(status)) return;
  const question = confirmText[status];
  if (question && !window.confirm(question)) return;
  emit("changeStatus", props.booking.id, status);
}
</script>

<template>
  <article class="booking-card">
    <div class="booking-card-heading">
      <h3>
        <template v-if="isOwner">{{ heading }}</template>
        <NuxtLink v-else :to="destinationPath(booking.destinationId)">{{ heading }}</NuxtLink>
      </h3>
      <span :class="['status-badge', `status-badge--${booking.status}`]">{{ booking.status }}</span>
    </div>
    <p v-if="isOwner">
      <NuxtLink class="text-link booking-place-link" :to="destinationPath(booking.destinationId)">{{ booking.place.name }}</NuxtLink>
    </p>
    <dl class="booking-details">
      <div>
        <dt>{{ booking.endDate ? "Dates" : "Date" }}</dt>
        <dd>
          {{ formatDate(booking.bookingDate) }}<template v-if="booking.endDate"> – {{ formatDate(booking.endDate) }}</template>
        </dd>
      </div>
      <div v-if="nights"><dt>Stay</dt><dd>{{ nights }} {{ nights === 1 ? "night" : "nights" }}</dd></div>
      <div><dt>Time (PH)</dt><dd>{{ booking.bookingTime ? formatTime(booking.bookingTime) : "Any time" }}</dd></div>
      <div><dt>Party size</dt><dd>{{ booking.partySize }}</dd></div>
    </dl>
    <p v-if="booking.specialRequest" class="booking-note">“{{ booking.specialRequest }}”</p>
    <div v-if="actions.length" class="booking-actions">
      <AppButton v-for="status in actions" :key="status"
        :aria-label="`${actionLabels[status]}: ${heading}, ${formatDate(booking.bookingDate)}`"
        :variant="status === 'confirmed' || status === 'completed' ? 'primary' : 'secondary'"
        :disabled="busy" @click="change(status)">
        {{ actionLabels[status] }}
      </AppButton>
    </div>
  </article>
</template>
