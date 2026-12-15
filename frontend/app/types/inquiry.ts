export type InquiryStatus = 'open' | 'closed'

export interface InquiryMessage {
  id: string
  /** Numeric id, for asking only for newer messages. */
  seq: number
  inquiryId: string
  senderId: string
  text: string
  createdAt: string
  readAt: string | null
  mine: boolean
}

/** An inquiry thread as the app uses it, converted from the API. */
export interface Inquiry {
  id: string
  subject: string
  status: InquiryStatus
  createdAt: string
  destinationId: string
  place: { name: string; location: string; image: string; category: string }
  clientId: string
  clientName: string
  clientPhoto: string | null
  lastMessage: InquiryMessage | null
  unreadCount: number
}

/** What the inquiry form sends. The client comes from the sign-in. */
export interface InquiryRequest {
  destinationId: string
  subject: string
  message: string
}
