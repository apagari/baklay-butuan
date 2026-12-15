/** A listing as the app uses it, converted from the API's establishment. */
export interface Destination {
  id: string
  name: string
  location: string
  category: string
  categoryId: number
  description: string
  image: string
  /** Average rating, 0 until the place has a review. */
  rating: number
  reviewCount: number
  contactNumber: string | null
  openingHours: string | null
  /** The owner's account id; only the detail endpoint returns it. */
  establishmentId: string | null
  /** Every listing can be booked; the API decides who may book. */
  isBookable: boolean
  /** For the signed-in client, from the detail endpoint only. */
  visitedAt?: string | null
  myReviewId?: string | null

  // Optional presentation metadata.
  photos?: string[]
  placeholder?: string
}

/** A category of the directory, from GET /categories. */
export interface Category {
  id: number
  name: string
  description: string
  count: number
}

export interface DestinationQuery {
  search?: string
  categoryId?: number
  minRating?: number
  sort?: 'newest' | 'name' | 'rating'
  page?: number
  limit?: number
}

export interface DestinationPage {
  items: Destination[]
  page: number
  totalPages: number
  total: number
}
