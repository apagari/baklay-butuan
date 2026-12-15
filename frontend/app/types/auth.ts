export type UserRole = 'client' | 'establishment'

/** The signed-in account, converted from the API's user by the auth service. */
export interface AuthUser {
  id: string
  name: string
  email: string
  createdAt: string
  role: UserRole
  /** From the API's admin allow-list; admins can manage categories and take down content. */
  isAdmin: boolean
  /** Public image URL, or null. */
  profilePhoto: string | null
}

export interface LoginPayload {
  email: string
  password: string
}

export interface RegisterPayload {
  name: string
  email: string
  password: string
  role: UserRole
}

/** The API changes the name only; email changes are not supported. */
export interface UpdateProfilePayload {
  name: string
}
