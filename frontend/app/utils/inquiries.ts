import type { ApiInquiry, ApiInquiryMessage } from "../types/api";
import type { Inquiry, InquiryMessage } from "../types/inquiry";

/** Form limits, shown as hints; the API enforces them. */
export const INQUIRY_LIMITS = {
  subjectMin: 3,
  subjectMax: 150,
  messageMax: 2000,
} as const;

/** How often an open thread and the inbox check for news, in ms. */
export const THREAD_POLL_MS = 8000;
export const INBOX_POLL_MS = 30000;

export function toInquiryMessage(item: ApiInquiryMessage): InquiryMessage {
  return {
    id: String(item.message_id),
    seq: item.message_id,
    inquiryId: String(item.inquiry_id),
    senderId: String(item.sender_id),
    text: item.message_text,
    createdAt: item.created_at,
    readAt: item.read_at,
    mine: item.is_mine,
  };
}

export function toInquiry(item: ApiInquiry): Inquiry {
  return {
    id: String(item.inquiry_id),
    subject: item.subject,
    status: item.status,
    createdAt: item.created_at,
    destinationId: String(item.establishment_id),
    place: {
      name: item.establishment.establishment_name,
      location: item.establishment.address,
      image: item.establishment.cover_photo ?? "",
      category: item.establishment.category.category_name,
    },
    clientId: String(item.user_id),
    clientName: item.client.full_name,
    clientPhoto: item.client.profile_photo,
    lastMessage: item.last_message ? toInquiryMessage(item.last_message) : null,
    unreadCount: item.unread_count,
  };
}

/** Adds newly fetched messages to a thread, in order, without repeats. */
export function mergeMessages(current: InquiryMessage[], incoming: InquiryMessage[]): InquiryMessage[] {
  const byId = new Map(current.map((message) => [message.id, message]));
  for (const message of incoming) byId.set(message.id, message);
  return [...byId.values()].sort((a, b) => a.seq - b.seq);
}

/** Most recent activity first: the last message, or when the thread opened. */
export function sortThreads(threads: Inquiry[]): Inquiry[] {
  const activity = (thread: Inquiry) => thread.lastMessage?.createdAt ?? thread.createdAt;
  return threads.slice().sort((a, b) => activity(b).localeCompare(activity(a)));
}

/** e.g. "Dec 15, 2:05 PM" in Philippine time. */
export const sentLabel = (value: string) =>
  new Date(value).toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Manila",
  });
