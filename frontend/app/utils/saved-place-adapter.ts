import type { ApiSavedPlace } from "../types/api";
import type { DestinationViewModel } from "../types";
import type { SavedPlace, SavedPlaceStage } from "../types/saved-place";
import { categoryPlaceholder } from "./destination-adapter.ts";

export function toSavedPlace(item: ApiSavedPlace): SavedPlace {
  return {
    id: String(item.saved_place_id),
    destinationId: String(item.establishment_id),
    savedAt: item.saved_at,
    visitedAt: item.visited_at,
    reviewId: item.review_id === null ? null : String(item.review_id),
    place: {
      name: item.establishment.establishment_name,
      location: item.establishment.address,
      image: item.establishment.cover_photo ?? "",
      category: item.establishment.category.category_name,
      categoryId: item.establishment.category.category_id,
    },
  };
}

export function savedPlaceStage(record: SavedPlace): SavedPlaceStage {
  if (record.reviewId) return "reviewed";
  return record.visitedAt ? "visited" : "to_visit";
}

/** "How was it?" shows once a place is visited and not yet reviewed. */
export function needsReview(record: SavedPlace): boolean {
  return savedPlaceStage(record) === "visited";
}

/**
 * Card data for a saved place. The API embeds only a summary, so there is
 * no rating or description; cards for saved places hide the rating.
 */
export function savedPlaceToViewModel(record: SavedPlace): DestinationViewModel {
  return {
    id: record.destinationId,
    name: record.place.name,
    location: record.place.location,
    category: record.place.category,
    categoryId: record.place.categoryId,
    description: "",
    rating: "0.0",
    reviews: 0,
    placeholder: categoryPlaceholder(record.place.category),
    photos: record.place.image ? [record.place.image] : [],
    contactNumber: null,
    openingHours: null,
    establishmentId: null,
    isBookable: true,
  };
}

/** "Dec 12, 2026", in Philippine time. */
export function formatVisitDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-PH", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Manila",
  });
}
