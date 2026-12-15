/**
 * Code-only roles for @Roles(). Client and Establishment match the stored
 * users.role values; Admin is not stored: it is derived from ADMIN_EMAILS
 * (AuthUser.is_admin).
 */
export enum Role {
  Client = 'client',
  Establishment = 'establishment',
  Admin = 'admin',
}
