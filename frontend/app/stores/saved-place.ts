import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type { SavedPlace } from '~/types/saved-place'
import { useSavedPlaceService } from '~/services/saved-place.service'
import { useAuthStore } from '~/stores/auth'
import { apiErrorMessage, apiErrorStatus } from '~/utils/api-error'

// Saved places belong to the signed-in client; the API picks the account
// from the token, so no user id is sent.
export const useSavedPlaceStore = defineStore('saved-place', () => {
  const service = useSavedPlaceService()
  const authStore = useAuthStore()

  const savedPlaces = ref<SavedPlace[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  let requestVersion = 0

  // A different account starts from an empty list.
  watch(
    [
      () => authStore.currentUser?.id,
      () => authStore.currentUser?.role
    ],
    () => {
      requestVersion++
      savedPlaces.value = []
      error.value = null
      loading.value = false
    },
    { flush: 'sync' }
  )

  function canUse(action: string) {
    if (!authStore.isAuthenticated) {
      error.value = `Please log in to ${action}.`
      return false
    }

    if (!authStore.isClient) {
      error.value = 'Only client accounts can save places.'
      return false
    }

    return true
  }

  async function fetchCurrentUserSavedPlaces() {
    if (!canUse('view saved places')) {
      savedPlaces.value = []
      return
    }

    const version = ++requestVersion
    loading.value = true
    error.value = null

    try {
      const places = await service.getSavedPlaces()

      if (version === requestVersion) {
        savedPlaces.value = places
      }
    } catch (caught) {
      if (version === requestVersion) {
        error.value = apiErrorMessage(caught, 'Failed to load saved places.')
      }
    } finally {
      if (version === requestVersion) {
        loading.value = false
      }
    }
  }

  const fetchSavedPlaces = fetchCurrentUserSavedPlaces

  function findByDestination(destinationId: string) {
    return savedPlaces.value.find(
      place => place.destinationId === destinationId
    )
  }

  function isSaved(destinationId: string) {
    return Boolean(findByDestination(destinationId))
  }

  function replace(updated: SavedPlace) {
    savedPlaces.value = savedPlaces.value.map(place =>
      place.id === updated.id ? updated : place
    )
  }

  /** Runs one change, guarding against account switches mid-request. */
  async function mutate<T>(
    action: string,
    fallback: string,
    run: () => Promise<T>,
  ): Promise<T | null> {
    if (loading.value || !canUse(action)) return null

    const version = requestVersion
    loading.value = true
    error.value = null

    try {
      const result = await run()
      return version === requestVersion ? result : null
    } catch (caught) {
      if (version === requestVersion) {
        error.value = apiErrorMessage(caught, fallback)
      }
      return null
    } finally {
      if (version === requestVersion) {
        loading.value = false
      }
    }
  }

  async function savePlace(destinationId: string, visited = false) {
    const existing = findByDestination(destinationId)
    if (existing) return existing

    return mutate('save places', 'Failed to save place.', async () => {
      try {
        const saved = await service.savePlace(destinationId, visited)
        savedPlaces.value = [saved, ...savedPlaces.value]
        return saved
      } catch (caught) {
        // Saved in another tab: reload so the heart shows the truth.
        if (apiErrorStatus(caught) === 409) {
          savedPlaces.value = await service.getSavedPlaces()
          return findByDestination(destinationId) ?? null
        }
        throw caught
      }
    })
  }

  async function setVisited(savedPlaceId: string, visited: boolean) {
    const result = await mutate(
      'update saved places',
      'Failed to update this place.',
      async () => {
        const updated = await service.setVisited(savedPlaceId, visited)
        replace(updated)
        return updated
      },
    )

    return result !== null
  }

  async function unsavePlace(destinationId: string) {
    const record = findByDestination(destinationId)
    if (!record) return false

    const result = await mutate(
      'remove saved places',
      'Failed to remove saved place.',
      async () => {
        try {
          await service.unsavePlace(record.id)
        } catch (caught) {
          // Already removed elsewhere: the goal is reached.
          if (apiErrorStatus(caught) !== 404) throw caught
        }
        savedPlaces.value = savedPlaces.value.filter(
          place => place.id !== record.id
        )
        return true
      },
    )

    return result === true
  }

  return {
    savedPlaces,
    loading,
    error,
    fetchSavedPlaces,
    fetchCurrentUserSavedPlaces,
    findByDestination,
    isSaved,
    savePlace,
    setVisited,
    unsavePlace
  }
})
