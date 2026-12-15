import type {
  ApiEstablishmentDetail,
  ApiEstablishmentListItem,
  ApiPaginated,
} from '~/types/api'
import type { Destination } from '~/types/destination'
import type { ListingBody } from '~/utils/listings'
import { toDestination } from '~/utils/destination-adapter'

/** An establishment account's own listings. The API checks ownership. */
export function useListingService() {
  const api = useApi()

  /** GET /users/me/establishments, every page. */
  async function listMine(): Promise<Destination[]> {
    const items: Destination[] = []
    for (let page = 1; ; page++) {
      const result = await api<ApiPaginated<ApiEstablishmentListItem>>(
        '/users/me/establishments',
        { query: { page, limit: 50 } },
      )
      items.push(...result.data.map(toDestination))
      if (page >= result.meta.total_pages) return items
    }
  }

  async function createListing(body: ListingBody): Promise<Destination> {
    return toDestination(await api<ApiEstablishmentDetail>('/establishments', { method: 'POST', body }))
  }

  async function updateListing(id: string, body: ListingBody): Promise<Destination> {
    return toDestination(await api<ApiEstablishmentDetail>(`/establishments/${id}`, { method: 'PATCH', body }))
  }

  /** One JPEG, PNG or WebP image up to 5 MB; replaces the old cover. */
  async function uploadCover(id: string, file: File): Promise<Destination> {
    const form = new FormData()
    form.append('file', file)
    return toDestination(await api<ApiEstablishmentDetail>(`/establishments/${id}/cover-photo`, { method: 'POST', body: form }))
  }

  async function deleteListing(id: string) {
    await api(`/establishments/${id}`, { method: 'DELETE' })
  }

  return { listMine, createListing, updateListing, uploadCover, deleteListing }
}
