import type { ApiInquiry, ApiInquiryMessage, ApiMessagePage, ApiPaginated } from '~/types/api'
import type { Inquiry, InquiryRequest, InquiryStatus } from '~/types/inquiry'
import { toInquiry, toInquiryMessage } from '~/utils/inquiries'

const MAX_PAGE_SIZE = 50

export function useInquiryService() {
  const api = useApi()

  function normalizeId(id: string, label: string) {
    const normalizedId = typeof id === 'string' ? id.trim() : ''
    if (!/^[1-9]\d*$/.test(normalizedId)) {
      throw new Error(`A valid ${label} ID is required.`)
    }
    return normalizedId
  }

  /**
   * Every thread the signed-in account is part of: a client's own, or those
   * for an establishment account's listings.
   */
  async function listInquiries(): Promise<Inquiry[]> {
    const all: Inquiry[] = []
    let page = 1
    let totalPages = 1

    do {
      const result = await api<ApiPaginated<ApiInquiry>>('/inquiries', {
        query: { page, limit: MAX_PAGE_SIZE },
      })
      all.push(...result.data.map(toInquiry))
      totalPages = result.meta.total_pages
      page++
    } while (page <= totalPages)

    return all
  }

  async function getInquiry(id: string) {
    return toInquiry(await api<ApiInquiry>(`/inquiries/${normalizeId(id, 'inquiry')}`))
  }

  /** Opens a thread with its first message. */
  async function createInquiry(request: InquiryRequest) {
    return toInquiry(
      await api<ApiInquiry>(
        `/establishments/${normalizeId(request.destinationId, 'destination')}/inquiries`,
        {
          method: 'POST',
          body: { subject: request.subject, message_text: request.message },
        },
      ),
    )
  }

  /**
   * Messages after the last one already shown (0 for all), oldest first.
   * Reading them marks the other side's messages as read.
   */
  async function listMessages(id: string, afterSeq = 0) {
    const messages = []
    let after = afterSeq
    let more = true

    while (more) {
      const result = await api<ApiMessagePage>(
        `/inquiries/${normalizeId(id, 'inquiry')}/messages`,
        { query: { after_message_id: after, limit: 100 } },
      )
      const page = result.data.map(toInquiryMessage)
      messages.push(...page)
      more = result.meta.has_more && page.length > 0
      after = page.at(-1)?.seq ?? after
    }

    return messages
  }

  async function sendMessage(id: string, text: string) {
    return toInquiryMessage(
      await api<ApiInquiryMessage>(`/inquiries/${normalizeId(id, 'inquiry')}/messages`, {
        method: 'POST',
        body: { message_text: text },
      }),
    )
  }

  /** Either side may close or reopen a thread. */
  async function setStatus(id: string, status: InquiryStatus) {
    return toInquiry(
      await api<ApiInquiry>(`/inquiries/${normalizeId(id, 'inquiry')}/status`, {
        method: 'PATCH',
        body: { status },
      }),
    )
  }

  return { listInquiries, getInquiry, createInquiry, listMessages, sendMessage, setStatus }
}
