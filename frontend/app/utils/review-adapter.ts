import type { ApiReview } from "../types/api";
import type { ReviewViewModel } from "../types";
import type { Review, ReviewPlace } from "../types/review";
import { initialsOf } from "./places.ts";

/** Review form limits, shown as hints; the API enforces them. */
export const REVIEW_LIMITS = {
  titleMin: 3,
  titleMax: 150,
  textMin: 20,
  textMax: 5000,
  photosMax: 5,
} as const;

/** The API's wording for each star count, for the form's live hint. */
export const RATING_LABELS: Record<number, { label: string; group: "good" | "bad" }> = {
  1: { label: "Very poor", group: "bad" },
  2: { label: "Poor", group: "bad" },
  3: { label: "Good", group: "good" },
  4: { label: "Very good", group: "good" },
  5: { label: "Excellent", group: "good" },
};

export function toReview(item: ApiReview): Review {
  return {
    id: String(item.review_id),
    destinationId: String(item.establishment_id),
    authorId: String(item.user_id),
    authorName: item.author.full_name,
    authorPhoto: item.author.profile_photo,
    rating: item.rating,
    ratingLabel: item.rating_label,
    ratingGroup: item.rating_group,
    title: item.review_title,
    text: item.review_text,
    createdAt: item.created_at,
    verifiedVisit: item.is_verified_visit,
    photos: item.photos.map((photo) => ({
      id: String(photo.photo_id),
      url: photo.photo_url,
    })),
  };
}

export function toReviewViewModel(
  review: Review,
  place?: Pick<ReviewPlace, "name" | "category"> | null,
): ReviewViewModel {
  const timestamp = Date.parse(review.createdAt);
  const valid = Number.isFinite(timestamp);
  const name = review.authorName.trim() || "Baklay member";

  return {
    id: review.id,
    destinationId: review.destinationId,
    authorId: review.authorId,
    name,
    initials: initialsOf(name),
    avatarUrl: review.authorPhoto ?? undefined,
    date: valid
      ? new Intl.DateTimeFormat("en-PH", {
          dateStyle: "medium",
          timeZone: "Asia/Manila",
        }).format(timestamp)
      : "",
    createdAt: valid ? timestamp : 0,
    establishment: place?.name ?? "",
    category: place?.category ?? "",
    rating: review.rating,
    ratingLabel: review.ratingLabel,
    ratingGroup: review.ratingGroup,
    title: review.title,
    text: review.text,
    photos: review.photos,
    photoUrls: review.photos.map((photo) => photo.url),
    verifiedVisit: review.verifiedVisit,
  };
}
