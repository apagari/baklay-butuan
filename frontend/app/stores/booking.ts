import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type { Booking, BookingRequest, BookingStatus } from '~/types/booking'
import { useBookingService } from '~/services/booking.service'
import { useAuthStore } from '~/stores/auth'
import { apiErrorMessage } from '~/utils/api-error'

// Bookings for the signed-in account. The API decides which bookings it may
// see and which status changes it may make; this store only keeps the list.
export const useBookingStore = defineStore('booking', () => {
  const service = useBookingService()
  const authStore = useAuthStore()

  const bookings = ref<Booking[]>([])
  const pendingCount = ref(0)
  const loading = ref(false)
  const loaded = ref(false)
  const error = ref<string | null>(null)
  let version = 0

  watch(
    () => authStore.currentUser?.id,
    () => {
      version++
      bookings.value = []
      pendingCount.value = 0
      loaded.value = false
      loading.value = false
      error.value = null
    },
    { flush: 'sync' },
  )

  const canBook = () => authStore.isClient || authStore.isEstablishment

  function countPendingIn(list: Booking[]) {
    return list.filter(booking => booking.status === 'pending').length
  }

  async function fetchBookings() {
    if (!canBook()) return
    const request = ++version
    loading.value = true
    error.value = null
    try {
      const list = await service.listBookings()
      if (request !== version) return
      bookings.value = list.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      pendingCount.value = countPendingIn(bookings.value)
      loaded.value = true
    } catch (caught) {
      if (request === version) error.value = apiErrorMessage(caught, 'Failed to load bookings.')
    } finally {
      if (request === version) loading.value = false
    }
  }

  /** For the navigation badge: one small request. */
  async function refreshPendingCount() {
    if (!canBook()) return
    const request = version
    try {
      const count = await service.countPending()
      if (request === version) pendingCount.value = count
    } catch {
      // The badge simply stays as it was.
    }
  }

  async function createBooking(input: BookingRequest) {
    error.value = null
    try {
      const created = await service.createBooking(input)
      bookings.value = [created, ...bookings.value.filter(item => item.id !== created.id)]
      pendingCount.value = countPendingIn(bookings.value)
      return created
    } catch (caught) {
      error.value = apiErrorMessage(caught, 'Unable to send your booking request.')
      return null
    }
  }

  /** Returns the updated booking, or the server's reason it was refused. */
  async function updateStatus(
    id: string,
    status: Exclude<BookingStatus, 'pending'>,
  ): Promise<{ booking: Booking } | { message: string }> {
    try {
      const updated = await service.updateStatus(id, status)
      bookings.value = bookings.value.map(item => (item.id === id ? updated : item))
      pendingCount.value = countPendingIn(bookings.value)
      return { booking: updated }
    } catch (caught) {
      const message = apiErrorMessage(caught, 'Unable to update this booking.')
      // Someone may have changed it first; show the current state.
      void fetchBookings()
      return { message }
    }
  }

  return {
    bookings,
    pendingCount,
    loading,
    loaded,
    error,
    fetchBookings,
    refreshPendingCount,
    createBooking,
    updateStatus,
  }
})
