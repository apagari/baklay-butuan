<script setup lang="ts">
// Change the password. The server checks the current one and the new one's
// length; its message is shown as it is.
const emit = defineEmits<{ close: [] }>();
const { user, changePassword } = useSession();

const current = ref("");
const next = ref("");
const repeat = ref("");
const error = ref("");
const submitting = ref(false);
const done = ref(false);
watch(user, () => emit("close"));

function closeModal() {
  if (!submitting.value) emit("close");
}

async function save() {
  if (submitting.value) return;
  error.value = "";
  if (next.value !== repeat.value) {
    error.value = "The new passwords don't match.";
    return;
  }
  submitting.value = true;
  try {
    error.value = await changePassword(current.value, next.value);
    if (!error.value) done.value = true;
  } finally {
    submitting.value = false;
    current.value = "";
  }
}
</script>

<template>
  <AppDialog dialog-class="review-modal" labelledby="change-password-title" :close-disabled="submitting" @close="closeModal">
    <div v-if="done" class="confirmation-state" role="status">
      <span class="confirmation-icon" aria-hidden="true">✓</span>
      <p class="eyebrow">PASSWORD CHANGED</p>
      <h2 id="change-password-title">You're all set.</h2>
      <p>Use your new password the next time you log in.</p>
      <AppButton @click="closeModal">Done</AppButton>
    </div>
    <template v-else>
      <p class="eyebrow">ACCOUNT SECURITY</p>
      <h2 id="change-password-title">Change Password</h2>
      <p class="modal-intro">Enter your current password, then choose a new one.</p>
      <form class="review-form" novalidate @submit.prevent="save">
        <FormField label="Current password">
          <input v-model="current" :disabled="submitting" autocomplete="current-password" name="current-password" type="password" required />
        </FormField>
        <FormField label="New password">
          <input v-model="next" :disabled="submitting" autocomplete="new-password" maxlength="72" name="new-password" type="password" required />
        </FormField>
        <small>At least 8 characters.</small>
        <FormField label="Repeat new password">
          <input v-model="repeat" :disabled="submitting" autocomplete="new-password" maxlength="72" name="repeat-password" type="password" required />
        </FormField>
        <p v-if="error" class="form-error" role="alert">{{ error }}</p>
        <div class="form-actions">
          <AppButton type="submit" :disabled="submitting">{{ submitting ? "Saving..." : "Change Password" }}</AppButton>
          <AppButton variant="secondary" :disabled="submitting" @click="closeModal">Cancel</AppButton>
        </div>
      </form>
    </template>
  </AppDialog>
</template>
