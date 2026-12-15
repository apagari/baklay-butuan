<script setup lang="ts">
// Deletes the account for good. The server refuses while an establishment
// account still has listings, and says so.
const emit = defineEmits<{ close: [] }>();
const { user, isEstablishment, deleteAccount } = useSession();

const error = ref("");
const deleting = ref(false);
watch(user, (value) => {
  if (value) emit("close");
});

async function confirmDelete() {
  if (deleting.value) return;
  error.value = "";
  deleting.value = true;
  try {
    error.value = await deleteAccount();
    if (!error.value) await navigateTo("/login", { replace: true });
  } finally {
    deleting.value = false;
  }
}
</script>

<template>
  <AppDialog dialog-class="review-modal" labelledby="delete-account-title" :close-disabled="deleting" @close="emit('close')">
    <p class="eyebrow">DELETE ACCOUNT</p>
    <h2 id="delete-account-title">Delete your account?</h2>
    <p class="modal-intro">
      This can't be undone. Your profile is removed together with
      {{ isEstablishment
        ? "the bookings and inquiries for your listings. Delete your listings first."
        : "your reviews and their photos, saved places, bookings, inquiries and messages." }}
    </p>
    <p v-if="error" class="form-error" role="alert">{{ error }}</p>
    <div class="form-actions">
      <AppButton :disabled="deleting" @click="confirmDelete">{{ deleting ? "Deleting..." : "Delete My Account" }}</AppButton>
      <AppButton variant="secondary" :disabled="deleting" @click="emit('close')">Keep My Account</AppButton>
    </div>
  </AppDialog>
</template>
