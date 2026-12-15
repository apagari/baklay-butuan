import type { Ref } from "vue";
import type { InquiryMessage } from "~/types/inquiry";
import { useInquiryService } from "~/services/inquiry.service";
import { useInquiryStore } from "~/stores/inquiry";
import { apiErrorMessage } from "~/utils/api-error";
import { mergeMessages, THREAD_POLL_MS } from "~/utils/inquiries";

// The messages of one open thread. While the page is visible it asks every
// few seconds for messages newer than the last one shown; it stops when the
// tab is hidden and catches up when it comes back.
export function useInquiryThread(threadId: Ref<string>) {
  const service = useInquiryService();
  const inbox = useInquiryStore();

  const messages = ref<InquiryMessage[]>([]);
  const loading = ref(false);
  const error = ref("");
  const sending = ref(false);
  let version = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  let polling = false;

  const lastSeq = () => messages.value.at(-1)?.seq ?? 0;

  /** The inbox shows the newest message and no unread count for a thread on screen. */
  function syncInbox(id: string) {
    const thread = inbox.threads.find((item) => item.id === id);
    const last = messages.value.at(-1) ?? null;
    if (thread) inbox.upsert({ ...thread, lastMessage: last ?? thread.lastMessage, unreadCount: 0 });
  }

  async function load() {
    const id = threadId.value;
    const request = ++version;
    messages.value = [];
    error.value = "";
    if (!id) return;
    loading.value = true;
    try {
      const all = await service.listMessages(id);
      if (request !== version) return;
      messages.value = all;
      syncInbox(id);
    } catch (caught) {
      if (request === version) error.value = apiErrorMessage(caught, "Unable to load this conversation.");
    } finally {
      if (request === version) loading.value = false;
    }
  }

  async function poll() {
    const id = threadId.value;
    if (!id || loading.value || polling || document.visibilityState !== "visible") return;
    polling = true;
    const request = version;
    try {
      const newer = await service.listMessages(id, lastSeq());
      if (request !== version || !newer.length) return;
      messages.value = mergeMessages(messages.value, newer);
      syncInbox(id);
    } catch {
      // The next check tries again.
    } finally {
      polling = false;
    }
  }

  async function send(text: string): Promise<string> {
    const id = threadId.value;
    if (!id || sending.value) return "Choose a conversation first.";
    sending.value = true;
    try {
      const sent = await service.sendMessage(id, text);
      messages.value = mergeMessages(messages.value, [sent]);
      syncInbox(id);
      return "";
    } catch (caught) {
      return apiErrorMessage(caught, "Unable to send your message.");
    } finally {
      sending.value = false;
    }
  }

  function onVisible() {
    if (document.visibilityState === "visible") void poll();
  }

  watch(threadId, () => void load(), { immediate: true });
  onMounted(() => {
    timer = setInterval(() => void poll(), THREAD_POLL_MS);
    document.addEventListener("visibilitychange", onVisible);
  });
  onBeforeUnmount(() => {
    version++;
    if (timer !== undefined) clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisible);
  });

  return { messages, loading, error, sending, load, send };
}
