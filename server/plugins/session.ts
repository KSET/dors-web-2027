import { users } from '../database/schema'

const LOOKUP_TIMEOUT_MS = 3000

export default defineNitroPlugin(() => {
  sessionHooks.hook('fetch', async (session, event) => {
    const sessionUser = session.user
    if (!sessionUser) return
    const [user] = await queryDb(
      db => db.select({ id: users.id }).from(users).where(isSessionUser(sessionUser)),
      LOOKUP_TIMEOUT_MS,
    )
    if (!user) await clearUserSession(event)
  })
})
