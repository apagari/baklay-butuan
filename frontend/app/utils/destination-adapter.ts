import type {
  ApiCategory,
  ApiEstablishmentDetail,
  ApiEstablishmentListItem,
} from "../types/api";
import type { Category, Destination } from "../types/destination";
import type { DestinationViewModel } from "../types";

// Label shown where a listing has no photo, by the API's category name.
const categoryPlaceholders: Record<string, string> = {
  "tourist spots": "Tourist spot",
  hotels: "Hotel",
  cafes: "Café",
  restaurants: "Restaurant",
};

export function categoryPlaceholder(category: string): string {
  return categoryPlaceholders[category.trim().toLowerCase()] ?? "Place";
}

/** Converts an API listing (list item or detail) to the app's Destination. */
export function toDestination(
  item: ApiEstablishmentListItem | ApiEstablishmentDetail,
): Destination {
  const rating = item.average_rating;

  return {
    id: String(item.establishment_id),
    name: item.establishment_name,
    location: item.address,
    category: item.category.category_name,
    categoryId: item.category.category_id,
    description: item.description ?? "",
    image: item.cover_photo ?? "",
    rating:
      typeof rating === "number" && Number.isFinite(rating) ? rating : 0,
    reviewCount: item.review_count,
    contactNumber: item.contact_number,
    openingHours: item.opening_hours,
    establishmentId:
      "owner_user_id" in item ? String(item.owner_user_id) : null,
    isBookable: true,
    ...("owner_user_id" in item
      ? {
          visitedAt: item.visited_at,
          myReviewId:
            item.my_review_id === null ? null : String(item.my_review_id),
        }
      : {}),
  };
}

export function toCategory(category: ApiCategory): Category {
  return {
    id: category.category_id,
    name: category.category_name,
    description: category.description ?? "",
    count: category.establishment_count,
  };
}

export function getDestinationPhotos(
  destination: Destination,
): string[] {
  const photos = Array.isArray(destination.photos)
    ? destination.photos
    : [];

  const candidates = [destination.image, ...photos];

  return [
    ...new Set(
      candidates
        .filter(
          (photo): photo is string =>
            typeof photo === "string" &&
            photo.trim().length > 0,
        )
        .map((photo) => photo.trim()),
    ),
  ];
}

export function toDestinationViewModel(
  destination: Destination,
): DestinationViewModel {
  const rating =
    destination.rating >= 0 && destination.rating <= 5
      ? destination.rating
      : 0;

  return {
    id: destination.id,
    name: destination.name,
    location: destination.location,
    category: destination.category,
    categoryId: destination.categoryId,
    description: destination.description,
    rating: rating.toFixed(1),
    reviews: destination.reviewCount,
    placeholder:
      destination.placeholder?.trim() ||
      categoryPlaceholder(destination.category),
    photos: getDestinationPhotos(destination),
    contactNumber: destination.contactNumber,
    openingHours: destination.openingHours,
    establishmentId: destination.establishmentId,
    isBookable: destination.isBookable,
  };
}

export function toDestinationViewModels(
  destinations: Destination[],
): DestinationViewModel[] {
  return destinations.map(toDestinationViewModel);
}

export function destinationPath(id: string): string {
  return `/destinations/${encodeURIComponent(id)}`;
}
