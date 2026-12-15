import type {
  ApiCategory,
  ApiEstablishmentDetail,
  ApiEstablishmentListItem,
  ApiPaginated,
} from '~/types/api'
import type {
  Category,
  Destination,
  DestinationPage,
  DestinationQuery,
} from '~/types/destination'
import { toCategory, toDestination } from '~/utils/destination-adapter'

/** The API caps a page at 50 listings. */
const MAX_PAGE_SIZE = 50

export function useDestinationService() {
  const api = useApi()

  function normalizeId(id: string) {
    const normalizedId = typeof id === 'string' ? id.trim() : ''

    if (!/^[1-9]\d*$/.test(normalizedId)) {
      throw new Error('A valid destination ID is required.')
    }

    return normalizedId
  }

  /** One page of the directory, filtered and sorted by the API. */
  async function listDestinations(
    query: DestinationQuery = {},
  ): Promise<DestinationPage> {
    const result = await api<ApiPaginated<ApiEstablishmentListItem>>(
      '/establishments',
      {
        query: {
          search: query.search?.trim() || undefined,
          category_id: query.categoryId,
          min_rating: query.minRating,
          sort: query.sort,
          page: query.page,
          limit: query.limit,
        },
      },
    )

    return {
      items: result.data.map(toDestination),
      page: result.meta.page,
      totalPages: result.meta.total_pages,
      total: result.meta.total,
    }
  }

  /**
   * Every listing, page by page. Only for features that still match records
   * against the whole directory; new code should use listDestinations.
   */
  async function getDestinations(): Promise<Destination[]> {
    const all: Destination[] = []
    let page = 1
    let totalPages = 1

    do {
      const result = await listDestinations({ page, limit: MAX_PAGE_SIZE })
      all.push(...result.items)
      totalPages = result.totalPages
      page++
    } while (page <= totalPages)

    return all
  }

  async function getDestinationById(id: string): Promise<Destination> {
    const normalizedId = normalizeId(id)
    const detail = await api<ApiEstablishmentDetail>(
      `/establishments/${normalizedId}`,
    )

    return toDestination(detail)
  }

  /** Featured places are the top-rated listings. */
  async function getFeaturedDestinations(limit = 8): Promise<Destination[]> {
    const result = await listDestinations({ sort: 'rating', limit })
    return result.items
  }

  async function getCategories(): Promise<Category[]> {
    const categories = await api<ApiCategory[]>('/categories')
    return categories.map(toCategory)
  }

  return {
    listDestinations,
    getDestinations,
    getDestinationById,
    getFeaturedDestinations,
    getCategories,
  }
}
