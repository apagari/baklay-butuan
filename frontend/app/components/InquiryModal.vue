<script setup lang="ts">
import type { DestinationViewModel } from "~/types";
import { useInquiryStore } from "~/stores/inquiry";
import { INQUIRY_LIMITS } from "~/utils/inquiries";

// Starts an inquiry: a conversation with the place, opened by its first
// message. The server checks the subject and message; its message is shown.
const props = defineProps<{ place: DestinationViewModel }>();
const emit = defineEmits<{ close: [] }>();
const { user, isClient } = useSession();
const inbox = useInquiryStore();
const subject = ref("");
const message = ref("");
const error = ref("");
const submitting = ref(false);
const createdId = ref("");

watch([user, isClient, () => props.place.id], () => emit("close"), { flush: "sync" });

async function submit() {
  if (submitting.value || createdId.value) return;
  error.value = "";
  submitting.value = true;
  try {
    const result = await inbox.createInquiry({
      destinationId: props.place.id,
      subject: subject.value.trim(),
      message: message.value.trim(),
    });
    if (typeof result === "string") error.value = result;
    else createdId.value = result.id;
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <AppDialog dialog-class="review-modal"
    :labelledby="createdId ? 'inquiry-confirmation-title' : 'inquiry-modal-title'"
    :close-disabled="submitting" @close="emit('close')">
    <div v-if="createdId" class="confirmation-state" role="status">
      <span class="confirmation-icon" aria-hidden="true">✓</span>
      <p class="eyebrow">INQUIRY SENT</p>
      <h2 id="inquiry-confirmation-title">Your question is on its way.</h2>
      <p>{{ place.name }} will reply in Messages, where you can keep the conversation going.</p>
      <AppButton :to="{ path: '/messages', query: { i: createdId } }">Open the Conversation</AppButton>
      <AppButton variant="secondary" @click="emit('close')">Done</AppButton>
    </div>
    <template v-else>
      <p class="eyebrow">SEND AN INQUIRY</p>
      <h2 id="inquiry-modal-title">Ask about {{ place.name }}</h2>
      <p class="modal-intro">Get the details you need before you visit.</p>
      <form class="review-form" novalidate @submit.prevent="submit">
        <FormField label="Subject">
          <input v-model="subject" name="subject" type="text" :maxlength="INQUIRY_LIMITS.subjectMax" required :disabled="submitting" aria-describedby="inquiry-subject-help" placeholder="e.g. Opening hours" />
        </FormField>
        <small id="inquiry-subject-help">{{ INQUIRY_LIMITS.subjectMin }}–{{ INQUIRY_LIMITS.subjectMax }} characters.</small>
        <FormField label="Your question">
          <textarea v-model="message" name="question" :maxlength="INQUIRY_LIMITS.messageMax" required :disabled="submitting" aria-describedby="inquiry-message-help" placeholder="What would you like to know?" rows="5" />
        </FormField>
        <small id="inquiry-message-help">Up to {{ INQUIRY_LIMITS.messageMax.toLocaleString("en-PH") }} characters.</small>
        <p v-if="error" class="form-error" role="alert">{{ error }}</p>
        <div class="form-actions">
          <AppButton type="submit" :disabled="submitting">{{ submitting ? "Sending..." : "Send Inquiry" }}</AppButton>
          <AppButton variant="secondary" :disabled="submitting" @click="emit('close')">Cancel</AppButton>
        </div>
      </form>
    </template>
  </AppDialog>
</template>
