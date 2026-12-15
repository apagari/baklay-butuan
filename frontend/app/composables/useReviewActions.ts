import type { Review, ReviewInput } from "~/types/review";
import { useReviewService } from "~/services/review.service";
import { useMyReviewsStore } from "~/stores/my-reviews";
import { useSavedPlaceStore } from "~/stores/saved-place";
import { apiErrorMessage } from "~/utils/api-error";

// Writing, editing and deleting reviews. The API checks every rule (visit
// required, one review per place, text quality, daily limit); its message is
// shown as it is.
export function useReviewActions() {
  const service = useReviewService();
  const myReviews = useMyReviewsStore();
  const savedPlaces = useSavedPlaceStore();
  const busy = ref(false);
  const error = ref("");

  async function attempt<T>(fallback: string, run: () => Promise<T>) {
    if (busy.value) return null;
    busy.value = true;
    error.value = "";
    try {
      return await run();
    } catch (caught) {
      error.value = apiErrorMessage(caught, fallback);
      return null;
    } finally {
      busy.value = false;
    }
  }

  /** A new review marks the saved place as reviewed, so refresh both. */
  function afterChange(review?: Review) {
    if (review) myReviews.upsert(review);
    void savedPlaces.fetchCurrentUserSavedPlaces();
  }

  async function createReview(destinationId: string, input: ReviewInput) {
    const review = await attempt("Unable to submit your review.", () =>
      service.create(destinationId, input),
    );
    if (review) afterChange(review);
    return review;
  }

  async function updateReview(reviewId: string, input: ReviewInput) {
    const review = await attempt("Unable to save your changes.", () =>
      service.update(reviewId, input),
    );
    if (review) afterChange(review);
    return review;
  }

  async function deleteReview(reviewId: string) {
    const done = await attempt("Unable to delete this review.", async () => {
      await service.remove(reviewId);
      return true;
    });
    if (done) {
      myReviews.forget(reviewId);
      afterChange();
    }
    return done === true;
  }

  /** Photos upload after the review is saved; the review stays if they fail. */
  async function addPhotos(reviewId: string, files: File[]) {
    if (!files.length) return [];
    return attempt("Your review was saved, but the photos could not be uploaded.", () =>
      service.addPhotos(reviewId, files),
    );
  }

  async function removePhoto(reviewId: string, photoId: string) {
    const done = await attempt("Unable to remove this photo.", async () => {
      await service.removePhoto(reviewId, photoId);
      return true;
    });
    return done === true;
  }

  /** Reloads one review, for example after its photos changed. */
  async function reload(reviewId: string) {
    const review = await attempt("Unable to reload this review.", () => service.get(reviewId));
    if (review) myReviews.upsert(review);
    return review;
  }

  return {
    busy,
    error,
    createReview,
    updateReview,
    deleteReview,
    addPhotos,
    removePhoto,
    reload,
  };
}
