import type { ApiPaginated, ApiSavedPlace } from '~/types/api'
import type { SavedPlace } from '~/types/saved-place'
import { toSavedPlace } from '~/utils/saved-place-adapter'

/** The API caps a page at 50 saved places. */
const MAX_PAGE_SIZE = 50

export function useSavedPlaceService() {
  const api = useApi()

  function normalizeId(id: string, label: string) {
    const normalizedId = typeof id === 'string' ? id.trim() : ''

    if (!/^[1-9]\d*$/.test(normalizedId)) {
      throw new Error(`A valid ${label} ID is required.`)
    }

    return normalizedId
  }

  /** The signed-in client's saved places, newest first. */
  async function getSavedPlaces(): Promise<SavedPlace[]> {
    const all: SavedPlace[] = []
    let page = 1
    let totalPages = 1

    do {
      const result = await api<ApiPaginated<ApiSavedPlace>>('/saved-places', {
        query: { page, limit: MAX_PAGE_SIZE },
      })
      all.push(...result.data.map(toSavedPlace))
      totalPages = result.meta.total_pages
      page++
    } while (page <= totalPages)

    return all
  }

  /** Saves a place; visited records a past visit at the same time. */
  async function savePlace(destinationId: string, visited = false) {
    const created = await api<ApiSavedPlace>('/saved-places', {
      method: 'POST',
      body: {
        establishment_id: Number(normalizeId(destinationId, 'destination')),
        visited,
      },
    })

    return toSavedPlace(created)
  }

  async function setVisited(id: string, visited: boolean) {
    const updated = await api<ApiSavedPlace>(
      `/saved-places/${normalizeId(id, 'saved place')}`,
      { method: 'PATCH', body: { visited } },
    )

    return toSavedPlace(updated)
  }

  async function unsavePlace(id: string) {
    await api(`/saved-places/${normalizeId(id, 'saved place')}`, {
      method: 'DELETE',
    })
  }

  return {
    getSavedPlaces,
    savePlace,
    setVisited,
    unsavePlace,
  }
}
