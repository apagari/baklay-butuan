import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import type { Inquiry, InquiryRequest, InquiryStatus } from '~/types/inquiry'
import { useInquiryService } from '~/services/inquiry.service'
import { useAuthStore } from '~/stores/auth'
import { apiErrorMessage } from '~/utils/api-error'
import { sortThreads } from '~/utils/inquiries'

// The inbox: every inquiry thread of the signed-in account, newest activity
// first. The API decides who sees which thread.
export const useInquiryStore = defineStore('inquiry', () => {
  const service = useInquiryService()
  const authStore = useAuthStore()

  const threads = ref<Inquiry[]>([])
  const loading = ref(false)
  const loaded = ref(false)
  const error = ref<string | null>(null)
  let version = 0

  const unreadTotal = computed(() =>
    threads.value.reduce((sum, thread) => sum + thread.unreadCount, 0),
  )

  watch(
    () => authStore.currentUser?.id,
    () => {
      version++
      threads.value = []
      loaded.value = false
      loading.value = false
      error.value = null
    },
    { flush: 'sync' },
  )

  const canUse = () => authStore.isClient || authStore.isEstablishment

  /** quiet: a background check that keeps the list on screen meanwhile. */
  async function fetchThreads(quiet = false) {
    if (!canUse()) return
    const request = ++version
    if (!quiet) loading.value = true
    if (!quiet) error.value = null
    try {
      const list = await service.listInquiries()
      if (request !== version) return
      threads.value = sortThreads(list)
      loaded.value = true
      error.value = null
    } catch (caught) {
      if (request === version && !quiet) {
        error.value = apiErrorMessage(caught, 'Failed to load your inquiries.')
      }
    } finally {
      if (request === version) loading.value = false
    }
  }

  function upsert(thread: Inquiry) {
    threads.value = sortThreads([thread, ...threads.value.filter(item => item.id !== thread.id)])
  }

  async function createInquiry(input: InquiryRequest): Promise<Inquiry | string> {
    try {
      const created = await service.createInquiry(input)
      upsert(created)
      return created
    } catch (caught) {
      return apiErrorMessage(caught, 'Unable to send your inquiry.')
    }
  }

  async function setStatus(id: string, status: InquiryStatus): Promise<Inquiry | string> {
    try {
      const updated = await service.setStatus(id, status)
      upsert(updated)
      return updated
    } catch (caught) {
      return apiErrorMessage(caught, 'Unable to update this inquiry.')
    }
  }

  return {
    threads,
    loading,
    loaded,
    error,
    unreadTotal,
    fetchThreads,
    upsert,
    createInquiry,
    setStatus,
  }
})
