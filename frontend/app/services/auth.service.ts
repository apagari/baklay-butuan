import type {
  AuthUser,
  LoginPayload,
  RegisterPayload,
  UpdateProfilePayload
} from '~/types/auth'
import type { ApiAuthResponse, ApiUser } from '~/types/api'

/** API user → the app's AuthUser (string id, camelCase). */
export function toAuthUser(user: ApiUser): AuthUser {
  return {
    id: String(user.user_id),
    name: user.full_name,
    email: user.email,
    createdAt: user.created_at,
    role: user.role,
    isAdmin: user.is_admin,
    profilePhoto: user.profile_photo
  }
}

export interface AuthSession {
  token: string
  user: AuthUser
}

function toSession(response: ApiAuthResponse): AuthSession {
  return { token: response.access_token, user: toAuthUser(response.user) }
}

export function useAuthService() {
  const api = useApi()

  /** POST /auth/login. A wrong email or password is a 401 with a message. */
  async function login(payload: LoginPayload): Promise<AuthSession> {
    const response = await api<ApiAuthResponse>('/auth/login', {
      method: 'POST',
      body: {
        email: payload.email.trim().toLowerCase(),
        password: payload.password
      }
    })
    return toSession(response)
  }

  /** POST /auth/register. A taken email is a 409. */
  async function register(payload: RegisterPayload): Promise<AuthSession> {
    const response = await api<ApiAuthResponse>('/auth/register', {
      method: 'POST',
      body: {
        full_name: payload.name.trim(),
        email: payload.email.trim().toLowerCase(),
        password: payload.password,
        role: payload.role
      }
    })
    return toSession(response)
  }

  /** GET /users/me: the signed-in account, as the API has it now. */
  async function getProfile(): Promise<AuthUser> {
    return toAuthUser(await api<ApiUser>('/users/me'))
  }

  /** PATCH /users/me. Only the name can change; email changes are not supported. */
  async function updateProfile(payload: UpdateProfilePayload): Promise<AuthUser> {
    const user = await api<ApiUser>('/users/me', {
      method: 'PATCH',
      body: { full_name: payload.name.trim() }
    })
    return toAuthUser(user)
  }

  /** POST /users/me/profile-photo: one JPEG, PNG or WebP image up to 5 MB. */
  async function uploadProfilePhoto(file: File): Promise<AuthUser> {
    const form = new FormData()
    form.append('file', file)
    return toAuthUser(await api<ApiUser>('/users/me/profile-photo', { method: 'POST', body: form }))
  }

  /** PATCH /users/me/password. A wrong current password is a 400, not a sign-out. */
  async function changePassword(currentPassword: string, newPassword: string) {
    await api('/users/me/password', {
      method: 'PATCH',
      body: { current_password: currentPassword, new_password: newPassword }
    })
  }

  /** DELETE /users/me: the account and everything it made. */
  async function deleteAccount() {
    await api('/users/me', { method: 'DELETE' })
  }

  return {
    login,
    register,
    getProfile,
    updateProfile,
    uploadProfilePhoto,
    changePassword,
    deleteAccount
  }
}
