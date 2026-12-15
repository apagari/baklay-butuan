import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import type {
  AuthUser,
  LoginPayload,
  RegisterPayload,
  UpdateProfilePayload,
  UserRole
} from '~/types/auth'
import { useAuthService } from '~/services/auth.service'

function isUserRole(value: unknown): value is UserRole {
  return (
    value === 'client' ||
    value === 'establishment'
  )
}

/** Rejects malformed cookies, including accounts saved by the old mock login. */
function isAuthUser(value: unknown): value is AuthUser {
  if (!value || typeof value !== 'object') {
    return false
  }

  const user = value as Record<string, unknown>

  return (
    typeof user.id === 'string' &&
    user.id.trim().length > 0 &&
    typeof user.name === 'string' &&
    user.name.trim().length > 0 &&
    typeof user.email === 'string' &&
    user.email.trim().length > 0 &&
    typeof user.createdAt === 'string' &&
    user.createdAt.trim().length > 0 &&
    isUserRole(user.role) &&
    typeof user.isAdmin === 'boolean' &&
    (user.profilePhoto === null || typeof user.profilePhoto === 'string')
  )
}

export const useAuthStore = defineStore('auth', () => {
  const service = useAuthService()
  const token = useAuthToken()

  // The account shown in the UI. Kept as long as the token (1 day).
  const currentUser = useCookie<AuthUser | null>('auth-user', {
    default: () => null,
    maxAge: 60 * 60 * 24,
    path: '/',
    sameSite: 'lax'
  })

  watch(
    currentUser,
    value => {
      if (value !== null && !isAuthUser(value)) {
        currentUser.value = null
      }
    },
    { immediate: true, flush: 'sync' }
  )

  const loading = ref(false)
  const error = ref<string | null>(null)
  let authRequestId = 0

  // Signed in = a valid account and an API token. The API is the judge: a
  // request with an expired token gets a 401, and useApi() signs the user out.
  const isAuthenticated = computed(
    () => Boolean(token.value) && isAuthUser(currentUser.value)
  )
  const isClient = computed(
    () =>
      isAuthenticated.value &&
      currentUser.value?.role === 'client'
  )
  const isEstablishment = computed(
    () =>
      isAuthenticated.value &&
      currentUser.value?.role === 'establishment'
  )
  const isAdmin = computed(
    () => isAuthenticated.value && currentUser.value?.isAdmin === true
  )

  function hasRole(role: UserRole) {
    return (
      isAuthenticated.value &&
      currentUser.value?.role === role
    )
  }

  async function login(payload: LoginPayload) {
    if (loading.value) return null

    const requestId = ++authRequestId
    loading.value = true
    error.value = null

    try {
      const session = await service.login(payload)

      if (requestId !== authRequestId) return null

      token.value = session.token
      currentUser.value = session.user
      return currentUser.value
    } catch (loginError) {
      if (requestId !== authRequestId) return null

      error.value = apiErrorMessage(loginError, 'Failed to log in.')
      return null
    } finally {
      if (requestId === authRequestId) {
        loading.value = false
      }
    }
  }

  async function register(payload: RegisterPayload) {
    if (loading.value) return null

    const requestId = ++authRequestId
    loading.value = true
    error.value = null

    try {
      const session = await service.register(payload)

      if (requestId !== authRequestId) return null

      token.value = session.token
      currentUser.value = session.user
      return currentUser.value
    } catch (registrationError) {
      if (requestId !== authRequestId) return null

      error.value = apiErrorMessage(registrationError, 'Failed to register.')
      return null
    } finally {
      if (requestId === authRequestId) {
        loading.value = false
      }
    }
  }

  /** Refreshes the account from GET /users/me (name, photo, role, admin). */
  async function fetchProfile() {
    if (loading.value) return null

    const userId = currentUser.value?.id
    if (!isAuthenticated.value || !userId) {
      error.value = 'You must be logged in to access your profile.'
      return null
    }

    const requestId = ++authRequestId
    loading.value = true
    error.value = null

    try {
      const user = await service.getProfile()

      if (
        requestId !== authRequestId ||
        currentUser.value?.id !== userId
      ) {
        return null
      }

      currentUser.value = user
      return currentUser.value
    } catch (profileError) {
      if (requestId !== authRequestId) return null

      error.value = apiErrorMessage(profileError, 'Failed to retrieve profile.')
      return null
    } finally {
      if (requestId === authRequestId) {
        loading.value = false
      }
    }
  }

  async function updateProfile(payload: UpdateProfilePayload) {
    if (loading.value) return null

    const userId = currentUser.value?.id
    if (!isAuthenticated.value || !userId) {
      error.value = 'You must be logged in to access your profile.'
      return null
    }

    const requestId = ++authRequestId
    loading.value = true
    error.value = null

    try {
      const user = await service.updateProfile(payload)

      if (
        requestId !== authRequestId ||
        currentUser.value?.id !== userId
      ) {
        return null
      }

      currentUser.value = user
      return currentUser.value
    } catch (profileError) {
      if (requestId !== authRequestId) return null

      error.value = apiErrorMessage(profileError, 'Failed to update profile.')
      return null
    } finally {
      if (requestId === authRequestId) {
        loading.value = false
      }
    }
  }

  /** Returns an error message, or "" when the photo was saved. */
  async function uploadProfilePhoto(file: File): Promise<string> {
    const userId = currentUser.value?.id
    if (!isAuthenticated.value || !userId) return 'You must be logged in.'
    try {
      const user = await service.uploadProfilePhoto(file)
      if (currentUser.value?.id === userId) currentUser.value = user
      return ''
    } catch (photoError) {
      return apiErrorMessage(photoError, 'Unable to upload this photo.')
    }
  }

  /** Returns an error message, or "" when the password was changed. */
  async function changePassword(currentPassword: string, newPassword: string): Promise<string> {
    if (!isAuthenticated.value) return 'You must be logged in.'
    try {
      await service.changePassword(currentPassword, newPassword)
      return ''
    } catch (passwordError) {
      return apiErrorMessage(passwordError, 'Unable to change your password.')
    }
  }

  /** Deletes the account, then signs out. Returns an error message, or "". */
  async function deleteAccount(): Promise<string> {
    if (!isAuthenticated.value) return 'You must be logged in.'
    try {
      await service.deleteAccount()
      logout()
      return ''
    } catch (deleteError) {
      return apiErrorMessage(deleteError, 'Unable to delete your account.')
    }
  }

  /** Signs out locally. The API keeps no session, so there is nothing to call. */
  function logout() {
    authRequestId++
    token.value = null
    currentUser.value = null
    error.value = null
    loading.value = false
  }

  return {
    currentUser,
    isAuthenticated,
    isClient,
    isEstablishment,
    isAdmin,
    hasRole,
    loading,
    error,
    login,
    register,
    fetchProfile,
    updateProfile,
    uploadProfilePhoto,
    changePassword,
    deleteAccount,
    logout
  }
})
