import assert from "node:assert/strict";
import { test } from "node:test";
import { mergeMessages, sentLabel, sortThreads, toInquiry, toInquiryMessage } from "../app/utils/inquiries.ts";

const apiMessage = (id: number, mine: boolean, created_at: string) => ({
  message_id: id,
  inquiry_id: 9,
  sender_id: mine ? 7 : 3,
  message_text: `Message ${id}`,
  created_at,
  read_at: null,
  is_mine: mine,
});

const apiInquiry = {
  inquiry_id: 9,
  user_id: 7,
  establishment_id: 12,
  subject: "Do you accept walk-ins?",
  status: "open" as const,
  created_at: "2026-12-14T01:00:00.000Z",
  establishment: {
    establishment_id: 12,
    establishment_name: "Riverside Inn",
    address: "Butuan City",
    cover_photo: null,
    category: { category_id: 2, category_name: "Hotels" },
  },
  client: { user_id: 7, full_name: "Maria Santos", profile_photo: null },
  last_message: apiMessage(4, false, "2026-12-14T03:00:00.000Z"),
  unread_count: 2,
};

test("a thread keeps its subject, status, place, client and unread count", () => {
  const thread = toInquiry(apiInquiry);
  assert.equal(thread.id, "9");
  assert.equal(thread.subject, "Do you accept walk-ins?");
  assert.equal(thread.status, "open");
  assert.equal(thread.place.name, "Riverside Inn");
  assert.equal(thread.clientName, "Maria Santos");
  assert.equal(thread.unreadCount, 2);
  assert.equal(thread.lastMessage?.mine, false);
  assert.equal(toInquiry({ ...apiInquiry, last_message: null }).lastMessage, null);
});

test("new messages are added in order without repeats", () => {
  const first = [1, 2, 3].map((id) => toInquiryMessage(apiMessage(id, id % 2 === 1, "2026-12-14T02:00:00.000Z")));
  const newer = [3, 5, 4].map((id) => toInquiryMessage(apiMessage(id, true, "2026-12-14T02:00:00.000Z")));
  assert.deepEqual(mergeMessages(first, newer).map((message) => message.seq), [1, 2, 3, 4, 5]);
  assert.equal(mergeMessages(first, newer).find((message) => message.seq === 3)?.mine, true);
});

test("threads with the latest activity come first", () => {
  const quiet = toInquiry({ ...apiInquiry, inquiry_id: 1, last_message: null, created_at: "2026-12-14T04:00:00.000Z" });
  const older = toInquiry({ ...apiInquiry, inquiry_id: 2 });
  const newest = toInquiry({ ...apiInquiry, inquiry_id: 3, last_message: apiMessage(8, true, "2026-12-14T05:00:00.000Z") });
  assert.deepEqual(sortThreads([older, quiet, newest]).map((thread) => thread.id), ["3", "1", "2"]);
});

test("sent times are shown in Philippine time", () => {
  assert.match(sentLabel("2026-12-14T16:30:00.000Z"), /Dec 15/);
});
