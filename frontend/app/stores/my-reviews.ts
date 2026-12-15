import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import type { Review, ReviewPlace } from '~/types/review'
import { useReviewService } from '~/services/review.service'
import { useDestinationService } from '~/services/destination.service'
import { useAuthStore } from '~/stores/auth'
import { apiErrorMessage } from '~/utils/api-error'
import { toReviewViewModel } from '~/utils/review-adapter'

// The signed-in client's own reviews, with the places they are about.
// Review responses carry only the place id, so each place is looked up once.
export const useMyReviewsStore = defineStore('my-reviews', () => {
  const reviewService = useReviewService()
  const destinationService = useDestinationService()
  const authStore = useAuthStore()

  const reviews = ref<Review[]>([])
  const places = ref<Record<string, ReviewPlace | null>>({})
  const loading = ref(false)
  const loaded = ref(false)
  const error = ref<string | null>(null)
  let version = 0

  watch(
    () => authStore.currentUser?.id,
    () => {
      version++
      reviews.value = []
      places.value = {}
      loaded.value = false
      loading.value = false
      error.value = null
    },
    { flush: 'sync' },
  )

  const viewModels = computed(() =>
    reviews.value
      .map(review => toReviewViewModel(review, places.value[review.destinationId]))
      .sort((a, b) => b.createdAt - a.createdAt),
  )

  async function loadPlaces(ids: string[], request: number) {
    const missing = [...new Set(ids)].filter(id => !(id in places.value))
    const found = await Promise.all(
      missing.map(id =>
        destinationService.getDestinationById(id).then(
          place => [id, {
            id,
            name: place.name,
            category: place.category,
            location: place.location,
            photo: place.image,
          }] as const,
          () => [id, null] as const,
        ),
      ),
    )
    if (request !== version) return
    places.value = { ...places.value, ...Object.fromEntries(found) }
  }

  async function fetchMyReviews(force = false) {
    if (!authStore.isClient) {
      reviews.value = []
      return
    }
    if (loading.value || (loaded.value && !force)) return

    const request = ++version
    loading.value = true
    error.value = null

    try {
      const mine = await reviewService.listMine()
      if (request !== version) return
      await loadPlaces(mine.map(review => review.destinationId), request)
      if (request !== version) return
      reviews.value = mine
      loaded.value = true
    } catch (caught) {
      if (request === version) {
        error.value = apiErrorMessage(caught, 'Failed to load your reviews.')
      }
    } finally {
      if (request === version) loading.value = false
    }
  }

  /** Keeps the list current after a create, edit or delete elsewhere. */
  function upsert(review: Review) {
    reviews.value = [review, ...reviews.value.filter(item => item.id !== review.id)]
    void loadPlaces([review.destinationId], version)
  }

  function forget(reviewId: string) {
    reviews.value = reviews.value.filter(item => item.id !== reviewId)
  }

  return {
    reviews,
    viewModels,
    places,
    loading,
    loaded,
    error,
    fetchMyReviews,
    upsert,
    forget,
  }
})
