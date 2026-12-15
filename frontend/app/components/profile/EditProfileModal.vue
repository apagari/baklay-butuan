<script setup lang="ts">
// Edit the account's name. Email can't be changed, so it is shown read-only.
const emit = defineEmits<{ close: [] }>();

const { user, currentUser, profile, updateProfile, error: authError } = useSession();

const name = ref(profile.value.name);
const error = ref("");
const submitting = ref(false);
watch(user, () => emit("close"));

function closeModal() {
  if (!submitting.value) emit("close");
}

async function save() {
  if (submitting.value) return;
  error.value = "";
  const accountId = user.value;
  submitting.value = true;
  try {
    const success = await updateProfile({ name: name.value.trim() });
    if (user.value !== accountId) return;
    if (!success) {
      error.value = authError.value ?? "Failed to update profile.";
      return;
    }
    emit("close");
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <AppDialog dialog-class="review-modal" labelledby="edit-profile-title" :close-disabled="submitting" @close="closeModal">
    <p class="eyebrow">PROFILE DETAILS</p>
    <h2 id="edit-profile-title">Edit Profile</h2>
    <p class="modal-intro">This is the name others see on your reviews and messages.</p>
    <form class="review-form edit-profile-form" novalidate @submit.prevent="save">
      <FormField label="Full name">
        <input v-model="name" :disabled="submitting" maxlength="150" name="name" required />
      </FormField>
      <FormField label="Email">
        <input :value="currentUser?.email" disabled name="email" type="email" />
      </FormField>
      <p class="form-notice">Your email is your sign-in and can't be changed.</p>
      <p v-if="error" class="form-error" role="alert">{{ error }}</p>
      <div class="form-actions">
        <AppButton type="submit" :disabled="submitting">
          {{ submitting ? "Saving..." : "Save Changes" }}
        </AppButton>
        <AppButton variant="secondary" :disabled="submitting" @click="closeModal">Cancel</AppButton>
      </div>
    </form>
  </AppDialog>
</template>
