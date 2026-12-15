
import { storeToRefs } from "pinia";
import { useMyReviewsStore } from "~/stores/my-reviews";
import { savedPlaceToViewModel } from "~/utils/saved-place-adapter";

export function useMyActivity() {
  const myReviewsStore = useMyReviewsStore();
  const {
    viewModels: myReviews,
    loading: reviewsLoading,
    error: reviewsError,
  } = storeToRefs(myReviewsStore);

  onMounted(() => {
    void myReviewsStore.fetchMyReviews();
  });

  async function refreshReviews() {
    await myReviewsStore.fetchMyReviews(true);
  }

  const {
    favorites,
    savedPlaces: savedRecords,
    loading: favoritesLoading,
    error: favoritesError,
    refreshFavorites,
  } = useFavorites();

  // Cards come from what the API embeds in each saved place, so the
  // directory doesn't need loading again.
  const savedPlaces = computed(() =>
    [...savedRecords.value]
      .sort((a, b) => b.savedAt.localeCompare(a.savedAt))
      .map(savedPlaceToViewModel),
  );

  const savedLoading = computed(() => favoritesLoading.value);

  const savedError = computed(() => favoritesError.value);

  async function refreshSavedPlaces() {
    await refreshFavorites();
  }

  return {
    myReviews,
    reviewsLoading,
    reviewsError,
    refreshReviews,
    savedPlaces,
    favorites,
    savedRecords,
    savedLoading,
    savedError,
    favoritesLoading,
    favoritesError,
    refreshSavedPlaces,
  };
}