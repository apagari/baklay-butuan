<script setup lang="ts">
import type { ReviewViewModel } from "~/types";

// Edit and Delete for the review's author; Remove for admins, who can take
// down abusive reviews. Nothing shows for anyone else.
const props = defineProps<{ review: ReviewViewModel }>();
const emit = defineEmits<{ edit: []; deleted: [] }>();

const authStore = useAuthStore();
const actions = useReviewActions();
const error = ref("");

const isAuthor = computed(
  () => authStore.isClient && authStore.currentUser?.id === props.review.authorId,
);
const canRemove = computed(() => authStore.isAdmin && !isAuthor.value);

async function remove() {
  const question = isAuthor.value
    ? "Delete your review? Its photos are deleted too."
    : `Remove this review by ${props.review.name}? This cannot be undone.`;
  if (!window.confirm(question)) return;
  error.value = "";
  if (await actions.deleteReview(props.review.id)) emit("deleted");
  else error.value = actions.error.value;
}
</script>

<template>
  <div v-if="isAuthor || canRemove" class="review-owner-actions">
    <button v-if="isAuthor" class="text-link" :disabled="actions.busy.value" type="button" @click="emit('edit')">
      Edit
    </button>
    <button class="text-link" :disabled="actions.busy.value" type="button" @click="remove">
      {{ isAuthor ? "Delete" : "Remove review" }}
    </button>
    <p v-if="error" class="form-error" role="alert">{{ error }}</p>
  </div>
</template>
