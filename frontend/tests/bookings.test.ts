import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, bookingActions, getPhilippineNow, isoDate, stayNights, toBooking } from "../app/utils/bookings.ts";

// 10:30 on Dec 14, 2026 in Manila.
const now = new Date("2026-12-14T02:30:00Z");
const today = { status: "pending" as const, bookingDate: "2026-12-14" };

const apiBooking = {
  booking_id: 15,
  user_id: 7,
  establishment_id: 12,
  booking_date: "2026-12-20",
  booking_time: null,
  end_date: "2026-12-22",
  party_size: 4,
  special_request: null,
  status: "declined" as const,
  created_at: "2026-12-14T02:00:00.000Z",
  establishment: {
    establishment_id: 12,
    establishment_name: "Sample Hotel",
    address: "Sample address",
    cover_photo: null,
    category: { category_id: 2, category_name: "Hotels" },
  },
  client: { user_id: 7, full_name: "Maria Santos", profile_photo: null },
};

test("a booking keeps the API's fields, with no time and a stay", () => {
  const booking = toBooking(apiBooking);
  assert.equal(booking.id, "15");
  assert.equal(booking.destinationId, "12");
  assert.equal(booking.clientName, "Maria Santos");
  assert.equal(booking.place.name, "Sample Hotel");
  assert.equal(booking.place.category, "Hotels");
  assert.equal(booking.bookingTime, null);
  assert.equal(booking.endDate, "2026-12-22");
  assert.equal(booking.partySize, 4);
  assert.equal(booking.specialRequest, "");
  assert.equal(booking.status, "declined");
  assert.equal(stayNights(booking), 2);
});

test("dates use Philippine time", () => {
  assert.deepEqual(getPhilippineNow(now), { date: "2026-12-14", time: "10:30" });
  assert.equal(isoDate(new Date("2026-12-14T16:00:00Z")), "2026-12-15");
  assert.equal(addDays("2026-12-30", 3), "2027-01-02");
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
});

test("clients cancel pending requests and upcoming confirmed bookings", () => {
  assert.deepEqual(bookingActions("client", today, now), ["cancelled"]);
  assert.deepEqual(bookingActions("client", { ...today, status: "confirmed" }, now), ["cancelled"]);
  assert.deepEqual(bookingActions("client", { status: "confirmed", bookingDate: "2026-12-13" }, now), []);
});

test("owners confirm or decline, then complete from the date on", () => {
  assert.deepEqual(bookingActions("establishment", today, now), ["confirmed", "declined"]);
  assert.deepEqual(bookingActions("establishment", { ...today, bookingDate: "2026-12-13" }, now), ["declined"]);
  assert.deepEqual(bookingActions("establishment", { status: "confirmed", bookingDate: "2026-12-15" }, now), ["cancelled"]);
  assert.deepEqual(bookingActions("establishment", { status: "confirmed", bookingDate: "2026-12-14" }, now), ["completed", "cancelled"]);
  assert.deepEqual(bookingActions("establishment", { status: "confirmed", bookingDate: "2026-12-13" }, now), ["completed"]);
});

test("finished bookings and signed-out visitors have no actions", () => {
  for (const status of ["declined", "cancelled", "completed"] as const) {
    for (const role of ["client", "establishment", null] as const) {
      assert.deepEqual(bookingActions(role, { status, bookingDate: "2026-12-20" }, now), []);
    }
  }
  assert.deepEqual(bookingActions(null, today, now), []);
});
