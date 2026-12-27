import { createError, defineEventHandler } from 'nuxt/server'
import { users } from '../database/schema'

export default defineEventHandler(async (event) => {
  const session = await requireUserSession(event)
  const [account] = await queryDb(db => db
    .select({ name: users.name, email: users.email, isAdmin: users.isAdmin })
    .from(users)
    .where(isSessionUser(session.user)))
  if (!account) throw createError({ status: 401, statusText: 'Unauthorized' })
  return account
})
