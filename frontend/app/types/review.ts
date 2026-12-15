export type RatingGroup = 'good' | 'bad'

export interface ReviewPhoto {
  id: string
  url: string
}

/** A review as the app uses it, converted from the API. */
export interface Review {
  id: string
  destinationId: string
  authorId: string
  authorName: string
  authorPhoto: string | null
  rating: number
  /** "Very poor" … "Excellent", from the API. */
  ratingLabel: string
  ratingGroup: RatingGroup
  title: string
  text: string
  createdAt: string
  /** The author has a completed booking at the place. */
  verifiedVisit: boolean
  photos: ReviewPhoto[]
}

/** What the review form sends. The author comes from the sign-in. */
export interface ReviewInput {
  rating: number
  title: string
  text: string
}

export type ReviewSort = 'newest' | 'highest' | 'lowest'

/** The place a review is about, for showing its name and link. */
export interface ReviewPlace {
  id: string
  name: string
  category: string
  location: string
  photo: string
}
