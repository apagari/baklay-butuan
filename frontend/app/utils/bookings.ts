import type { ApiBooking } from "../types/api";
import type { Booking, BookingStatus } from "../types/booking";
import type { UserRole } from "../types/auth";

/** Form limits, shown as hints; the API enforces them. */
export const BOOKING_LIMITS = {
  partyMin: 1,
  partyMax: 50,
  requestMax: 500,
  daysAhead: 180,
  stayMaxDays: 30,
} as const;

export function toBooking(item: ApiBooking): Booking {
  return {
    id: String(item.booking_id),
    clientId: String(item.user_id),
    clientName: item.client.full_name,
    clientPhoto: item.client.profile_photo,
    destinationId: String(item.establishment_id),
    place: {
      name: item.establishment.establishment_name,
      location: item.establishment.address,
      image: item.establishment.cover_photo ?? "",
      category: item.establishment.category.category_name,
    },
    bookingDate: item.booking_date,
    bookingTime: item.booking_time,
    endDate: item.end_date,
    partySize: item.party_size,
    specialRequest: item.special_request ?? "",
    status: item.status,
    createdAt: item.created_at,
  };
}

export function getPhilippineNow(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);

  const values = Object.fromEntries(
    parts.filter((part) => part.type !== "literal").map((part) => [part.type, part.value]),
  );

  return {
    date: `${values.year}-${values.month}-${values.day}`,
    time: `${values.hour}:${values.minute}`,
  };
}

/** Today's date in the Philippines, YYYY-MM-DD. */
export const isoDate = (date: Date) => getPhilippineNow(date).date;

/** A YYYY-MM-DD date moved by whole days. */
export function addDays(date: string, days: number): string {
  const moved = new Date(`${date}T00:00:00Z`);
  moved.setUTCDate(moved.getUTCDate() + days);
  return moved.toISOString().slice(0, 10);
}

/**
 * Which status changes to offer on a booking, following the API's rules:
 * the owner confirms (not after the date) or declines a pending request;
 * the client cancels a pending one; either side cancels a confirmed booking
 * up to its date; the owner marks it completed from its date on.
 * The server checks every change again.
 */
export function bookingActions(
  role: UserRole | null,
  booking: Pick<Booking, "status" | "bookingDate">,
  now = new Date(),
): BookingStatus[] {
  const today = isoDate(now);
  const upcoming = booking.bookingDate >= today;
  const started = booking.bookingDate <= today;

  if (role === "client") {
    if (booking.status === "pending") return ["cancelled"];
    if (booking.status === "confirmed" && upcoming) return ["cancelled"];
    return [];
  }
  if (role === "establishment") {
    if (booking.status === "pending") return upcoming ? ["confirmed", "declined"] : ["declined"];
    if (booking.status === "confirmed") {
      return [...(started ? (["completed"] as const) : []), ...(upcoming ? (["cancelled"] as const) : [])];
    }
  }
  return [];
}

/** e.g. "Mon, Dec 14, 2026" */
export const formatDate = (date: string) =>
  new Date(`${date}T00:00`).toLocaleDateString("en-PH", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

/** e.g. "6:30 PM" */
export const formatTime = (time: string) =>
  new Date(`2000-01-01T${time}`).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

/** Number of nights in a stay, or 0 for a single-day booking. */
export function stayNights(booking: Pick<Booking, "bookingDate" | "endDate">): number {
  if (!booking.endDate) return 0;
  const start = Date.parse(`${booking.bookingDate}T00:00:00Z`);
  const end = Date.parse(`${booking.endDate}T00:00:00Z`);
  return Math.max(0, Math.round((end - start) / 86_400_000));
}
