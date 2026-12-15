import type { ReviewViewModel } from "~/types";
import type { Destination } from "~/types/destination";
import { useDestinationService } from "~/services/destination.service";
import { useReviewService } from "~/services/review.service";
import { apiErrorMessage } from "~/utils/api-error";
import { toReviewViewModel } from "~/utils/review-adapter";

/** Places per feed page, and latest reviews taken from each. */
const PLACES_PER_PAGE = 8;
const REVIEWS_PER_PLACE = 5;

// The Community feed. The API lists reviews per place, so the feed takes a
// page of reviewed places (min_rating 1 skips places with no reviews), loads
// each place's latest reviews in parallel, and merges them newest first.
export function useCommunityFeed() {
  const destinationService = useDestinationService();
  const reviewService = useReviewService();

  const reviews = ref<ReviewViewModel[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);
  const page = ref(0);
  const totalPages = ref(0);
  let version = 0;
  let filters: { categoryId?: number; search?: string } = {};

  const hasMore = computed(() => page.value < totalPages.value);

  async function reviewsOf(place: Destination) {
    try {
      const result = await reviewService.listForPlace(place.id, {
        limit: REVIEWS_PER_PLACE,
        sort: "newest",
      });
      return result.items.map((review) => toReviewViewModel(review, place));
    } catch {
      return [];
    }
  }

  async function load(next: { categoryId?: number; search?: string } | null = null) {
    const append = next === null;
    if (append && (!hasMore.value || loading.value)) return;
    if (!append) filters = next;

    const request = ++version;
    loading.value = true;
    error.value = null;

    try {
      const places = await destinationService.listDestinations({
        categoryId: filters.categoryId,
        search: filters.search,
        minRating: 1,
        sort: "newest",
        page: append ? page.value + 1 : 1,
        limit: PLACES_PER_PAGE,
      });
      const batches = await Promise.all(places.items.map(reviewsOf));
      if (request !== version) return;

      const merged = [...(append ? reviews.value : []), ...batches.flat()];
      reviews.value = merged.sort((a, b) => b.createdAt - a.createdAt);
      page.value = places.page;
      totalPages.value = places.totalPages;
    } catch (caught) {
      if (request === version) {
        error.value = apiErrorMessage(caught, "Failed to load community reviews.");
      }
    } finally {
      if (request === version) loading.value = false;
    }
  }

  function forget(reviewId: string) {
    reviews.value = reviews.value.filter((review) => review.id !== reviewId);
  }

  return { reviews, loading, error, hasMore, load, forget };
}
