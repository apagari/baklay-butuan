// Shapes the Baklay Butuan API returns (snake_case, numeric ids).
// Services convert these to the app's own types; pages never use them directly.

export type ApiRole = 'client' | 'establishment'

/** The signed-in user's own account (GET /auth/me, GET /users/me). */
export interface ApiUser {
  user_id: number
  full_name: string
  email: string
  role: ApiRole
  profile_photo: string | null
  created_at: string
  is_admin: boolean
}

/** POST /auth/login and POST /auth/register. */
export interface ApiAuthResponse {
  access_token: string
  user: ApiUser
}

/** Every error response. `message` is a list for validation failures (400). */
export interface ApiErrorBody {
  status_code: number
  message: string | string[]
  timestamp: string
}

/** Paginated lists: { data, meta }. */
export interface ApiPaginated<T> {
  data: T[]
  meta: { page: number; limit: number; total: number; total_pages: number }
}

/** GET /categories. */
export interface ApiCategory {
  category_id: number
  category_name: string
  description: string | null
  establishment_count: number
}

export interface ApiCategoryRef {
  category_id: number
  category_name: string
}

/** One listing in GET /establishments. Ratings are null until reviewed. */
export interface ApiEstablishmentListItem {
  establishment_id: number
  establishment_name: string
  description: string | null
  address: string
  contact_number: string | null
  opening_hours: string | null
  cover_photo: string | null
  created_at: string
  category: ApiCategoryRef
  average_rating: number | null
  review_count: number
  saved_place_id: number | null
}

/** GET /establishments/:id. */
export interface ApiEstablishmentDetail extends ApiEstablishmentListItem {
  owner_user_id: number
  visited_at: string | null
  my_review_id: number | null
}

/** A listing as embedded in saved places, bookings and inquiries. */
export interface ApiEstablishmentSummary {
  establishment_id: number
  establishment_name: string
  address: string
  cover_photo: string | null
  category: ApiCategoryRef
}

/** GET /saved-places. visited_at is set once the client has been there. */
export interface ApiSavedPlace {
  saved_place_id: number
  establishment_id: number
  saved_at: string
  visited_at: string | null
  review_id: number | null
  establishment: ApiEstablishmentSummary
}

/** The public part of another user's account: name and photo only. */
export interface ApiPublicAuthor {
  user_id: number
  full_name: string
  profile_photo: string | null
}

export interface ApiReviewPhoto {
  photo_id: number
  review_id: number
  photo_url: string
  uploaded_at: string
}

/**
 * A review. rating_label and rating_group explain the stars:
 * 1 Very poor, 2 Poor (bad); 3 Good, 4 Very good, 5 Excellent (good).
 */
export interface ApiReview {
  review_id: number
  user_id: number
  establishment_id: number
  rating: number
  rating_label: string
  rating_group: 'good' | 'bad'
  review_title: string
  review_text: string
  created_at: string
  is_verified_visit: boolean
  author: ApiPublicAuthor
  photos: ApiReviewPhoto[]
}

export type ApiBookingStatus = 'pending' | 'confirmed' | 'declined' | 'cancelled' | 'completed'

/** A booking. Dates are Asia/Manila YYYY-MM-DD; booking_time is HH:mm. */
export interface ApiBooking {
  booking_id: number
  user_id: number
  establishment_id: number
  booking_date: string
  booking_time: string | null
  end_date: string | null
  party_size: number
  special_request: string | null
  status: ApiBookingStatus
  created_at: string
  establishment: ApiEstablishmentSummary
  client: ApiPublicAuthor
}

export type ApiInquiryStatus = 'open' | 'closed'

export interface ApiInquiryMessage {
  message_id: number
  inquiry_id: number
  sender_id: number
  message_text: string
  created_at: string
  read_at: string | null
  /** Sent by the signed-in account. */
  is_mine: boolean
}

/** GET /inquiries/:id/messages: oldest first, fetched after a known id. */
export interface ApiMessagePage {
  data: ApiInquiryMessage[]
  meta: { has_more: boolean }
}

/** A client's thread with an establishment. */
export interface ApiInquiry {
  inquiry_id: number
  user_id: number
  establishment_id: number
  subject: string
  status: ApiInquiryStatus
  created_at: string
  establishment: ApiEstablishmentSummary
  client: ApiPublicAuthor
  last_message: ApiInquiryMessage | null
  unread_count: number
}
