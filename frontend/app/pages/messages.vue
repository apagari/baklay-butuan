<script setup lang="ts">
import { storeToRefs } from "pinia";
import type { Inquiry } from "~/types/inquiry";
import { useInquiryStore } from "~/stores/inquiry";
import { destinationPath } from "~/utils/destination-adapter";
import { INBOX_POLL_MS, INQUIRY_LIMITS, sentLabel } from "~/utils/inquiries";

// The inbox: each inquiry is a thread between a client and a listing's owner.
useHead({ title: "Messages · Baklay Butuan" });
const route = useRoute();
const { role } = useSession();
const inbox = useInquiryStore();
const { threads, loading, loaded, error } = storeToRefs(inbox);
const isOwner = computed(() => role.value === "establishment");

const activeId = computed(() =>
  typeof route.query.i === "string" && /^[1-9]\d*$/.test(route.query.i) ? route.query.i : "",
);
const active = computed(() => threads.value.find((thread) => thread.id === activeId.value));
const thread = useInquiryThread(computed(() => (active.value ? active.value.id : "")));

const otherParty = (item: Inquiry) => (isOwner.value ? item.clientName : item.place.name);
const preview = (item: Inquiry) =>
  item.lastMessage ? `${item.lastMessage.mine ? "You: " : ""}${item.lastMessage.text}` : "";

const draft = ref("");
const sendError = ref("");
const statusBusy = ref(false);
const statusError = ref("");
const isClosed = computed(() => active.value?.status === "closed");
const canSend = computed(
  () => Boolean(active.value) && !isClosed.value && !thread.loading.value && !thread.sending.value,
);

async function submitMessage() {
  const text = draft.value.trim();
  if (!canSend.value) return;
  sendError.value = "";
  if (!text) {
    sendError.value = "Write a message first.";
    return;
  }
  sendError.value = await thread.send(text);
  if (!sendError.value) draft.value = "";
}

async function toggleStatus() {
  const current = active.value;
  if (!current || statusBusy.value) return;
  statusBusy.value = true;
  statusError.value = "";
  try {
    const result = await inbox.setStatus(current.id, current.status === "open" ? "closed" : "open");
    if (typeof result === "string") statusError.value = result;
  } finally {
    statusBusy.value = false;
  }
}

watch(activeId, () => {
  draft.value = "";
  sendError.value = "";
  statusError.value = "";
});

// Keep the newest message in view.
const log = ref<HTMLElement | null>(null);
watch(
  () => thread.messages.value.length,
  async () => {
    await nextTick();
    log.value?.scrollTo({ top: log.value.scrollHeight });
  },
);

// The list refreshes quietly in the background for new threads and unread counts.
let timer: ReturnType<typeof setInterval> | undefined;
function refreshInbox() {
  if (document.visibilityState === "visible") void inbox.fetchThreads(true);
}
onMounted(() => {
  void inbox.fetchThreads();
  timer = setInterval(refreshInbox, INBOX_POLL_MS);
});
onBeforeUnmount(() => {
  if (timer !== undefined) clearInterval(timer);
});
watch(role, () => void inbox.fetchThreads());
</script>

<template>
  <main class="directory-page">
    <section class="activity-page page-width">
      <div class="feed-toolbar">
        <div>
          <p class="eyebrow">{{ isOwner ? "QUESTIONS FROM GUESTS" : "YOUR QUESTIONS" }}</p>
          <h1>Messages</h1>
        </div>
        <div class="feed-filters">
          <AppButton variant="secondary" :disabled="loading" @click="inbox.fetchThreads()">
            {{ loading ? "Refreshing..." : "Refresh messages" }}
          </AppButton>
        </div>
      </div>
      <p class="prototype-note">
        {{ isOwner
          ? "Each inquiry is a conversation with a guest about one of your listings. Close it when the question is settled; either side can reopen it."
          : "Each inquiry is a conversation with a place. Start one with Send an Inquiry on the place's page." }}
      </p>
      <p v-if="error && !loaded" class="form-error" role="alert">{{ error }}</p>
      <p v-if="loading && !loaded" role="status">Loading conversations...</p>

      <div v-if="loaded && threads.length" :class="['messages-layout', { 'has-thread': active }]">
        <nav class="thread-list" aria-label="Conversations">
          <NuxtLink
            v-for="item in threads"
            :key="item.id"
            :aria-current="item.id === active?.id ? 'true' : undefined"
            class="thread-link"
            :to="{ path: '/messages', query: { i: item.id } }"
          >
            <span class="thread-link-top">
              <strong>{{ item.subject }}</strong>
              <span v-if="item.unreadCount" class="count-badge">{{ item.unreadCount }}<span class="sr-only"> unread</span></span>
            </span>
            <small>
              {{ otherParty(item) }}<template v-if="isOwner"> · {{ item.place.name }}</template>
              <template v-if="item.status === 'closed'"> · Closed</template>
            </small>
            <small class="thread-preview">{{ preview(item) }}</small>
          </NuxtLink>
        </nav>

        <section v-if="active" class="thread" aria-labelledby="thread-title">
          <header class="thread-header">
            <NuxtLink class="thread-back" to="/messages">← All messages</NuxtLink>
            <div class="thread-title-row">
              <h2 id="thread-title">{{ active.subject }}</h2>
              <span :class="['status-badge', active.status === 'open' ? 'status-badge--pending' : 'status-badge--completed']">
                {{ active.status }}
              </span>
            </div>
            <small>
              <template v-if="isOwner">{{ active.clientName }} · </template>
              <NuxtLink :to="destinationPath(active.destinationId)">{{ active.place.name }}</NuxtLink>
            </small>
            <div class="thread-header-actions">
              <AppButton variant="secondary" :disabled="statusBusy" @click="toggleStatus">
                {{ statusBusy ? "Saving..." : active.status === "open" ? "Close inquiry" : "Reopen inquiry" }}
              </AppButton>
            </div>
            <p v-if="statusError" class="form-error" role="alert">{{ statusError }}</p>
          </header>

          <div ref="log" class="thread-log" role="log" aria-label="Messages" tabindex="0">
            <p v-if="thread.loading.value" class="thread-empty" role="status">Loading messages...</p>
            <p v-else-if="thread.error.value" class="thread-empty form-error" role="alert">{{ thread.error.value }}</p>
            <div v-for="message in thread.messages.value" :key="message.id" :class="['message', { 'is-mine': message.mine }]">
              <span class="sr-only">{{ message.mine ? "You" : otherParty(active) }}:</span>
              <p style="white-space: pre-wrap; overflow-wrap: anywhere">{{ message.text }}</p>
              <small>{{ sentLabel(message.createdAt) }}<template v-if="message.mine && message.readAt"> · Seen</template></small>
            </div>
          </div>

          <p v-if="isClosed" class="prototype-note thread-closed-note">
            This inquiry is closed. Reopen it to send a message.
          </p>
          <form v-else class="thread-compose" novalidate @submit.prevent="submitMessage">
            <FormField label="Your message">
              <textarea
                v-model="draft"
                name="message"
                rows="2"
                :maxlength="INQUIRY_LIMITS.messageMax"
                :disabled="!canSend"
                placeholder="Write a message..."
                @keydown.enter.exact.prevent="submitMessage"
              />
            </FormField>
            <div class="thread-compose-footer">
              <small>Enter to send, Shift+Enter for a new line. Up to {{ INQUIRY_LIMITS.messageMax.toLocaleString("en-PH") }} characters.</small>
              <AppButton type="submit" :disabled="!canSend">{{ thread.sending.value ? "Sending..." : "Send" }}</AppButton>
            </div>
            <p v-if="sendError" class="form-error" role="alert">{{ sendError }}</p>
          </form>
        </section>
        <p v-else class="thread thread-empty">
          {{ activeId ? "This conversation isn't available to your account." : "Choose a conversation to read it." }}
        </p>
      </div>

      <div v-else-if="loaded" class="no-results compact-empty">
        <h2>No messages yet</h2>
        <p>{{ isOwner ? "Questions from guests about your listings will appear here." : "Ask a place a question with Send an Inquiry on its page." }}</p>
        <AppButton v-if="!isOwner" to="/explore">Explore places</AppButton>
      </div>
    </section>
  </main>
</template>
