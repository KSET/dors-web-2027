import { createError, type RequestEvent } from 'nuxt/server'
import { users } from '../database/schema'

// Reads the flag from the database every time, so revoking access takes effect immediately.
export async function requireAdmin(event: RequestEvent) {
  const session = await requireUserSession(event)
  const [account] = await queryDb(db => db
    .select({ isAdmin: users.isAdmin })
    .from(users)
    .where(isSessionUser(session.user)))
  if (!account) throw createError({ status: 401, statusText: 'Unauthorized' })
  if (!account.isAdmin) throw createError({ status: 403, statusText: 'Forbidden' })
}
