export type BookingStatus =
  | 'pending'
  | 'confirmed'
  | 'declined'
  | 'cancelled'
  | 'completed'

/** A booking as the app uses it, converted from the API. */
export interface Booking {
  id: string
  clientId: string
  clientName: string
  clientPhoto: string | null
  destinationId: string
  place: {
    name: string
    location: string
    image: string
    category: string
  }
  /** Asia/Manila date, YYYY-MM-DD. */
  bookingDate: string
  /** HH:mm, or null when no time was asked for. */
  bookingTime: string | null
  /** Last day of a multi-day stay, or null. */
  endDate: string | null
  partySize: number
  specialRequest: string
  status: BookingStatus
  createdAt: string
}

/** What the booking form sends. The client comes from the sign-in. */
export interface BookingRequest {
  destinationId: string
  bookingDate: string
  bookingTime?: string
  endDate?: string
  partySize: number
  specialRequest?: string
}
