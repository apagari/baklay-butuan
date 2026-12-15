import type { ApiBooking, ApiPaginated } from '~/types/api'
import type { Booking, BookingRequest, BookingStatus } from '~/types/booking'
import { toBooking } from '~/utils/bookings'

const MAX_PAGE_SIZE = 50

export function useBookingService() {
  const api = useApi()

  function normalizeId(id: string, label: string) {
    const normalizedId = typeof id === 'string' ? id.trim() : ''
    if (!/^[1-9]\d*$/.test(normalizedId)) {
      throw new Error(`A valid ${label} ID is required.`)
    }
    return Number(normalizedId)
  }

  /**
   * Every booking the signed-in account can see: a client's own requests, or
   * the requests for an establishment account's listings.
   */
  async function listBookings(): Promise<Booking[]> {
    const all: Booking[] = []
    let page = 1
    let totalPages = 1

    do {
      const result = await api<ApiPaginated<ApiBooking>>('/bookings', {
        query: { page, limit: MAX_PAGE_SIZE },
      })
      all.push(...result.data.map(toBooking))
      totalPages = result.meta.total_pages
      page++
    } while (page <= totalPages)

    return all
  }

  /** How many requests are waiting, without loading them. */
  async function countPending(): Promise<number> {
    const result = await api<ApiPaginated<ApiBooking>>('/bookings', {
      query: { status: 'pending', limit: 1 },
    })
    return result.meta.total
  }

  async function createBooking(request: BookingRequest) {
    const body: Record<string, unknown> = {
      establishment_id: normalizeId(request.destinationId, 'destination'),
      booking_date: request.bookingDate,
      party_size: request.partySize,
    }
    if (request.bookingTime) body.booking_time = request.bookingTime
    if (request.endDate) body.end_date = request.endDate
    if (request.specialRequest?.trim()) body.special_request = request.specialRequest.trim()

    return toBooking(await api<ApiBooking>('/bookings', { method: 'POST', body }))
  }

  async function updateStatus(id: string, status: Exclude<BookingStatus, 'pending'>) {
    return toBooking(
      await api<ApiBooking>(`/bookings/${normalizeId(id, 'booking')}/status`, {
        method: 'PATCH',
        body: { status },
      }),
    )
  }

  return { listBookings, countPending, createBooking, updateStatus }
}
