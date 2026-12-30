import { asc, eq } from 'drizzle-orm'
import { createError, defineEventHandler, getRouterParam } from 'nuxt/server'
import { z } from 'zod'
import { users } from '../../../../database/schema'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const { user: admin } = await requireUserSession(event)
  const id = z.uuid().toLowerCase().safeParse(getRouterParam(event, 'id'))
  if (!id.success) throw createError({ status: 404, statusText: 'Not Found' })
  if (id.data === admin.id) throw formError(409, { message: 'You cannot remove your own admin access.' })
  const [user] = await queryDb(db => db.transaction(async (tx) => {
    const admins = await tx.select({ id: users.id }).from(users).where(eq(users.isAdmin, true)).orderBy(asc(users.id)).for('no key update')
    if (!admins.some(({ id }) => id === admin.id)) throw createError({ status: 403, statusText: 'Forbidden' })
    return tx.update(users).set({ isAdmin: false }).where(eq(users.id, id.data)).returning({ id: users.id })
  }))
  if (!user) throw createError({ status: 404, statusText: 'Not Found' })
  return { ok: true }
})
