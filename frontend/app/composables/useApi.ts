// The one client for the Baklay Butuan API.
// - Base URL: runtimeConfig.public.apiBase (NUXT_PUBLIC_API_BASE), e.g. http://localhost:3001/api
// - Sends "Authorization: Bearer <token>" when signed in.
// - A 401 on a signed-in request means the token expired or the account is gone:
//   the session is cleared and the user is sent to /login.

type TokenRef = Ref<string | null>
const tokenRefs = new WeakMap<object, TokenRef>()

/**
 * The API's access token. It expires after 1 day, like the token itself.
 * Every caller gets the same ref: separate useCookie refs only catch up with
 * each other later, so a request sent right after signing in could go out
 * without the new token.
 */
export function useAuthToken(): TokenRef {
  const nuxtApp = useNuxtApp()
  let token = tokenRefs.get(nuxtApp)
  if (!token) {
    token = useCookie<string | null>('baklay-token', {
      default: () => null,
      maxAge: 60 * 60 * 24,
      path: '/',
      sameSite: 'lax'
    })
    tokenRefs.set(nuxtApp, token)
  }
  return token
}

export function useApi() {
  const nuxtApp = useNuxtApp()
  const config = useRuntimeConfig()
  const token = useAuthToken()

  return $fetch.create({
    baseURL: config.public.apiBase,

    onRequest({ options }) {
      if (!token.value) return
      const headers = new Headers(options.headers)
      headers.set('Authorization', `Bearer ${token.value}`)
      options.headers = headers
    },

    async onResponseError({ response, options }) {
      const sentToken = new Headers(options.headers).has('Authorization')
      if (response.status !== 401 || !sentToken) return

      await nuxtApp.runWithContext(async () => {
        useAuthStore().logout()
        await navigateTo('/login', { replace: true })
      })
    }
  })
}
