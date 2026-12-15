/** The listing a saved place points to, as the API embeds it. */
export interface SavedPlaceSummary {
  name: string
  location: string
  image: string
  category: string
  categoryId: number
}

/**
 * A place the client saved. Its stage follows the visit:
 * to visit (visitedAt null) -> visited -> reviewed (reviewId set).
 */
export interface SavedPlace {
  id: string
  destinationId: string
  savedAt: string
  visitedAt: string | null
  reviewId: string | null
  place: SavedPlaceSummary
}

export type SavedPlaceStage = 'to_visit' | 'visited' | 'reviewed'
