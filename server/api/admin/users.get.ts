import { and, desc, eq, ilike, inArray, isNotNull, or, sql } from 'drizzle-orm'
import { defineEventHandler, getQuery } from 'nuxt/server'
import { z } from 'zod'
import { profiles, proposals, users } from '../../database/schema'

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
        profile: {
          biography: profiles.biography,
          pictureId: profiles.pictureId,
          useGravatar: profiles.useGravatar,
          availability: profiles.availability,
          matrixId: profiles.matrixId,
          contactDetails: profiles.contactDetails,
        },
      })
      .from(users)
      .leftJoin(profiles, eq(profiles.userId, users.id))
      .where(matches)
      .orderBy(desc(users.createdAt), desc(users.id))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.$count(users, matches),
  ]))
  const theirProposals = await queryDb(db => db
    .select({ id: proposals.id, userId: proposals.userId, title: proposals.title, state: proposals.state })
    .from(proposals)
    .where(and(inArray(proposals.userId, rows.map(({ id }) => id)), eq(proposals.year, conferenceYear)))
    .orderBy(desc(proposals.createdAt), desc(proposals.id)))

  return {
    users: rows.map(({ profile, ...user }) => ({
      ...user,
      biography: profile?.biography ?? '',
      pictureId: profile?.pictureId ?? null,
      useGravatar: profile?.useGravatar ?? false,
      availability: profile?.availability.filter(slot => allSlots.includes(slot)) ?? [],
      matrixId: profile?.matrixId ?? '',
      contactDetails: profile?.contactDetails ?? '',
      proposals: theirProposals.filter(({ userId }) => userId === user.id).map(({ id, title, state }) => ({ id, title, state })),
    })),
    total,
    pageSize: PAGE_SIZE,
  }
})
