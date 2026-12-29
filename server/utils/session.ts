import { and, eq } from 'drizzle-orm'
import { createError, type RequestEvent } from 'nuxt/server'
import { users, type User } from '../database/schema'

export async function startSession(event: RequestEvent, { id, name, sessionVersion }: User) {
  await replaceUserSession(event, { user: { id, name, sessionVersion } })
}

// Matches no user when the account is gone or its password was reset after this session started.
export function isSessionUser({ id, sessionVersion }: { id: string, sessionVersion?: number }) {
  // Sessions from before versions existed have none.
  return and(eq(users.id, id), eq(users.sessionVersion, sessionVersion ?? -1))
}

export async function requireAccount(event: RequestEvent) {
  const session = await requireUserSession(event)
  const [account] = await queryDb(db => db.select().from(users).where(isSessionUser(session.user)))
  if (!account) throw createError({ status: 401, statusText: 'Unauthorized' })
  return account
}
