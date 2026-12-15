// Turns an API error into a sentence the user can read.
// The API answers { status_code, message, timestamp }; `message` is a string,
// or a list of strings when a form fails validation.

interface FetchErrorLike {
  data?: unknown
  response?: { status?: number }
  statusCode?: number
}

export function apiErrorStatus(error: unknown): number | null {
  const e = error as FetchErrorLike | null
  return e?.response?.status ?? e?.statusCode ?? null
}

export function apiErrorMessage(error: unknown, fallback: string): string {
  const e = error as FetchErrorLike | null
  const status = apiErrorStatus(error)

  // A fetch error with no response: offline, or the free-tier server is still waking up.
  if (e && typeof e === 'object' && 'request' in e && !e.response) {
    return "Can't reach the server. It may be starting up; please try again in a minute."
  }

  if (status === 429) {
    return 'Too many attempts. Please wait a minute and try again.'
  }

  const body = e?.data as { message?: unknown } | undefined
  const message = body?.message

  if (Array.isArray(message)) {
    const parts = message.filter((m): m is string => typeof m === 'string' && m.length > 0)
    if (parts.length) return parts.map(sentence).join(' ')
  }

  if (typeof message === 'string' && message.length > 0) {
    return sentence(message)
  }

  return fallback
}

/** "password must be longer than 8" → "Password must be longer than 8." */
function sentence(text: string): string {
  const trimmed = text.trim()
  const capitalised = trimmed.charAt(0).toUpperCase() + trimmed.slice(1)
  return /[.!?]$/.test(capitalised) ? capitalised : `${capitalised}.`
}
