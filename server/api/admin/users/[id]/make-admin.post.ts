import { eq } from 'drizzle-orm'
import { createError, defineEventHandler, getRouterParam } from 'nuxt/server'
import { z } from 'zod'
import { users } from '../../../../database/schema'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const id = z.uuid().safeParse(getRouterParam(event, 'id'))
  const [user] = id.success
    ? await queryDb(db => db.update(users).set({ isAdmin: true }).where(eq(users.id, id.data)).returning({ id: users.id }))
    : []
  if (!user) throw createError({ status: 404, statusText: 'Not Found' })
  return { ok: true }
})
