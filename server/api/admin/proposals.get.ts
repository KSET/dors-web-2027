import { and, count, desc, eq, ilike, or } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { defineEventHandler, getQuery } from 'nuxt/server'
import { z } from 'zod'
import { proposals, proposalState, uploads, users } from '../../database/schema'

const PAGE_SIZE = 50

const querySchema = z.object({
  search: z.string().trim().max(100).regex(/^[^\0]*$/).optional(),
  state: z.enum(proposalState.enumValues).optional(),
  user: z.uuid().optional(),
  page: z.coerce.number().int().min(1).default(1),
})

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const query = querySchema.safeParse(getQuery(event))
  if (!query.success) throw formError(422, { message: 'Invalid search, state, user or page' })
  const { search, state, user, page } = query.data

  const pattern = search && `%${search.replace(/[\\%_]/g, '\\$&')}%`
  const found = and(
    eq(proposals.year, conferenceYear),
    user ? eq(proposals.userId, user) : undefined,
    pattern ? or(ilike(proposals.title, pattern), ilike(users.name, pattern), ilike(users.email, pattern)) : undefined,
  )
  const matches = and(found, state && eq(proposals.state, state))
  const image = alias(uploads, 'image')
  const material = alias(uploads, 'material')

  const [rows, states] = await queryDb(db => Promise.all([
    db
      .select({
        id: proposals.id,
        title: proposals.title,
        track: proposals.track,
        state: proposals.state,
        submittedAt: proposals.submittedAt,
        abstract: proposals.abstract,
        notes: proposals.notes,
        additionalSpeaker: proposals.additionalSpeaker,
        licences: proposals.licences,
        recordingConsent: proposals.recordingConsent,
        conductConsent: proposals.conductConsent,
        author: { name: users.name, email: users.email },
        image: { id: image.id, name: image.name },
        reviewMaterial: { id: material.id, name: material.name },
      })
      .from(proposals)
      .innerJoin(users, eq(users.id, proposals.userId))
      .leftJoin(image, eq(image.id, proposals.imageId))
      .leftJoin(material, eq(material.id, proposals.reviewMaterialId))
      .where(matches)
      .orderBy(desc(proposals.createdAt), desc(proposals.id))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db
      .select({ state: proposals.state, count: count() })
      .from(proposals)
      .innerJoin(users, eq(users.id, proposals.userId))
      .where(found)
      .groupBy(proposals.state),
  ]))
  const counts = { draft: 0, submitted: 0, ...Object.fromEntries(states.map(({ state, count }) => [state, count])) }
  return { proposals: rows, total: state ? counts[state] : counts.draft + counts.submitted, counts, pageSize: PAGE_SIZE }
})
