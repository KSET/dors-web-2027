import { desc, ilike, isNotNull, or, sql } from 'drizzle-orm'
import { defineEventHandler, getQuery } from 'nuxt/server'
import { z } from 'zod'
import { users } from '../../database/schema'

const PAGE_SIZE = 50

const querySchema = z.object({
  // Postgres text cannot contain null characters.
  search: z.string().trim().max(100).regex(/^[^\0]*$/).optional(),
  page: z.coerce.number().int().min(1).default(1),
})

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const query = querySchema.safeParse(getQuery(event))
  if (!query.success) throw formError(422, { message: 'Invalid search or page' })
  const { search, page } = query.data

  const pattern = search && `%${search.replace(/[\\%_]/g, '\\$&')}%`
  const matches = pattern ? or(ilike(users.name, pattern), ilike(users.email, pattern)) : undefined

  const [rows, total] = await queryDb(db => Promise.all([
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        createdAt: users.createdAt,
        isAdmin: users.isAdmin,
        hasPassword: sql<boolean>`${isNotNull(users.passwordHash)}`,
        hasGoogle: sql<boolean>`${isNotNull(users.googleId)}`,
      })
      .from(users)
      .where(matches)
      .orderBy(desc(users.createdAt), desc(users.id))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.$count(users, matches),
  ]))
  return { users: rows, total, pageSize: PAGE_SIZE }
})
