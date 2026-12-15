import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type {
  Category,
  Destination,
  DestinationQuery,
} from '~/types/destination'
import { useDestinationService } from '~/services/destination.service'
import { apiErrorMessage } from '~/utils/api-error'

/** Listings per page on the Explore page. */
export const DIRECTORY_PAGE_SIZE = 12

export const useDestinationStore = defineStore('destination', () => {
  const service = useDestinationService()

  const destinations = ref<Destination[]>([])
  const page = ref(0)
  const totalPages = ref(0)
  const total = ref(0)
  const featuredDestinations = ref<Destination[]>([])
  const selectedDestination = ref<Destination | null>(null)
  const categories = ref<Category[]>([])
  const loading = ref(false)
  const loadingMore = ref(false)
  const error = ref<string | null>(null)
  let destinationsRequestVersion = 0
  let featuredRequestVersion = 0
  let selectedRequestVersion = 0
  let categoriesRequest: Promise<Category[]> | null = null
  let pendingRequestCount = 0
  let lastQuery: DestinationQuery = {}

  const hasMore = computed(() => page.value < totalPages.value)

  function beginRequest() {
    pendingRequestCount++
    loading.value = true
    error.value = null
  }

  function finishRequest() {
    pendingRequestCount = Math.max(0, pendingRequestCount - 1)
    loading.value = pendingRequestCount > 0
  }

  /** Loads the first page of listings that match the filters. */
  async function fetchDestinations(query: DestinationQuery = {}) {
    const requestVersion = ++destinationsRequestVersion
    lastQuery = { ...query, limit: query.limit ?? DIRECTORY_PAGE_SIZE }
    loadingMore.value = false
    beginRequest()

    try {
      const result = await service.listDestinations({ ...lastQuery, page: 1 })

      if (requestVersion === destinationsRequestVersion) {
        destinations.value = result.items
        page.value = result.page
        totalPages.value = result.totalPages
        total.value = result.total
      }
    } catch (caught) {
      if (requestVersion === destinationsRequestVersion) {
        destinations.value = []
        page.value = 0
        totalPages.value = 0
        total.value = 0
        error.value = apiErrorMessage(caught, 'Failed to load destinations.')
      }
    } finally {
      finishRequest()
    }
  }

  /** Appends the next page with the same filters. */
  async function fetchMoreDestinations() {
    if (!hasMore.value || loadingMore.value || loading.value) return

    const requestVersion = destinationsRequestVersion
    loadingMore.value = true
    error.value = null

    try {
      const result = await service.listDestinations({
        ...lastQuery,
        page: page.value + 1,
      })

      if (requestVersion === destinationsRequestVersion) {
        const known = new Set(destinations.value.map(item => item.id))
        destinations.value = [
          ...destinations.value,
          ...result.items.filter(item => !known.has(item.id)),
        ]
        page.value = result.page
        totalPages.value = result.totalPages
        total.value = result.total
      }
    } catch (caught) {
      if (requestVersion === destinationsRequestVersion) {
        error.value = apiErrorMessage(caught, 'Failed to load more places.')
      }
    } finally {
      if (requestVersion === destinationsRequestVersion) {
        loadingMore.value = false
      }
    }
  }

  async function fetchFeaturedDestinations() {
    const requestVersion = ++featuredRequestVersion
    beginRequest()

    try {
      const fetchedDestinations = await service.getFeaturedDestinations()

      if (requestVersion === featuredRequestVersion) {
        featuredDestinations.value = fetchedDestinations
      }
    } catch (caught) {
      if (requestVersion === featuredRequestVersion) {
        featuredDestinations.value = []
        error.value = apiErrorMessage(
          caught,
          'Failed to load featured destinations.',
        )
      }
    } finally {
      finishRequest()
    }
  }

  async function fetchDestinationById(id: string) {
    const requestVersion = ++selectedRequestVersion
    beginRequest()
    selectedDestination.value = null

    try {
      const fetchedDestination = await service.getDestinationById(id)

      if (requestVersion === selectedRequestVersion) {
        selectedDestination.value = fetchedDestination
      }
    } catch (caught) {
      if (requestVersion === selectedRequestVersion) {
        error.value = apiErrorMessage(
          caught,
          'Failed to load destination details.',
        )
      }
    } finally {
      finishRequest()
    }
  }

  /** Categories rarely change, so they load once per visit. */
  async function fetchCategories(): Promise<Category[]> {
    if (categories.value.length) return categories.value

    categoriesRequest ??= service
      .getCategories()
      .then((fetched) => {
        categories.value = fetched
        return fetched
      })
      .finally(() => {
        categoriesRequest = null
      })

    try {
      return await categoriesRequest
    } catch {
      return []
    }
  }

  function categoryByName(name: string): Category | undefined {
    const normalized = name.trim().toLowerCase()
    return categories.value.find(
      category => category.name.toLowerCase() === normalized,
    )
  }

  return {
    destinations,
    page,
    totalPages,
    total,
    hasMore,
    featuredDestinations,
    selectedDestination,
    categories,
    loading,
    loadingMore,
    error,
    fetchDestinations,
    fetchMoreDestinations,
    fetchFeaturedDestinations,
    fetchDestinationById,
    fetchCategories,
    categoryByName,
  }
})
