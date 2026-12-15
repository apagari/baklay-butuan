import type { ApiPaginated, ApiReview, ApiReviewPhoto } from '~/types/api'
import type { Review, ReviewInput, ReviewSort } from '~/types/review'
import { toReview } from '~/utils/review-adapter'

const MAX_PAGE_SIZE = 50

export interface ReviewPage {
  items: Review[]
  page: number
  totalPages: number
  total: number
}

export function useReviewService() {
  const api = useApi()

  function normalizeId(id: string, label: string) {
    const normalizedId = typeof id === 'string' ? id.trim() : ''

    if (!/^[1-9]\d*$/.test(normalizedId)) {
      throw new Error(`A valid ${label} ID is required.`)
    }

    return normalizedId
  }

  function toPage(result: ApiPaginated<ApiReview>): ReviewPage {
    return {
      items: result.data.map(toReview),
      page: result.meta.page,
      totalPages: result.meta.total_pages,
      total: result.meta.total,
    }
  }

  /** One page of a place's reviews. Public: no sign-in needed. */
  async function listForPlace(
    destinationId: string,
    options: { page?: number; limit?: number; sort?: ReviewSort } = {},
  ) {
    const result = await api<ApiPaginated<ApiReview>>(
      `/establishments/${normalizeId(destinationId, 'destination')}/reviews`,
      { query: options },
    )

    return toPage(result)
  }

  /** Every review the signed-in client wrote. */
  async function listMine(): Promise<Review[]> {
    const all: Review[] = []
    let page = 1
    let totalPages = 1

    do {
      const result = toPage(
        await api<ApiPaginated<ApiReview>>('/users/me/reviews', {
          query: { page, limit: MAX_PAGE_SIZE },
        }),
      )
      all.push(...result.items)
      totalPages = result.totalPages
      page++
    } while (page <= totalPages)

    return all
  }

  async function create(destinationId: string, input: ReviewInput) {
    const created = await api<ApiReview>(
      `/establishments/${normalizeId(destinationId, 'destination')}/reviews`,
      {
        method: 'POST',
        body: {
          rating: input.rating,
          review_title: input.title,
          review_text: input.text,
        },
      },
    )

    return toReview(created)
  }

  async function update(reviewId: string, input: ReviewInput) {
    const updated = await api<ApiReview>(
      `/reviews/${normalizeId(reviewId, 'review')}`,
      {
        method: 'PATCH',
        body: {
          rating: input.rating,
          review_title: input.title,
          review_text: input.text,
        },
      },
    )

    return toReview(updated)
  }

  /** The author deletes their review; an admin may remove any review. */
  async function remove(reviewId: string) {
    await api(`/reviews/${normalizeId(reviewId, 'review')}`, {
      method: 'DELETE',
    })
  }

  /** Adds up to five photos in one request (field "files"). */
  async function addPhotos(reviewId: string, files: File[]) {
    const form = new FormData()
    for (const file of files) form.append('files', file)

    const photos = await api<ApiReviewPhoto[]>(
      `/reviews/${normalizeId(reviewId, 'review')}/photos`,
      { method: 'POST', body: form },
    )

    return photos.map(photo => ({
      id: String(photo.photo_id),
      url: photo.photo_url,
    }))
  }

  async function removePhoto(reviewId: string, photoId: string) {
    await api(
      `/reviews/${normalizeId(reviewId, 'review')}/photos/${normalizeId(photoId, 'photo')}`,
      { method: 'DELETE' },
    )
  }

  async function get(reviewId: string) {
    return toReview(
      await api<ApiReview>(`/reviews/${normalizeId(reviewId, 'review')}`),
    )
  }

  return {
    listForPlace,
    listMine,
    get,
    create,
    update,
    remove,
    addPhotos,
    removePhoto,
  }
}
