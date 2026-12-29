import { count, eq } from 'drizzle-orm'
import { defineEventHandler } from 'nuxt/server'
import { proposals, users } from '../../database/schema'

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const [userCount, states] = await queryDb(db => Promise.all([
    db.$count(users),
    db
      .select({ state: proposals.state, count: count() })
      .from(proposals)
      .where(eq(proposals.year, conferenceYear))
      .groupBy(proposals.state),
  ]))
  return {
    users: userCount,
    proposals: { draft: 0, submitted: 0, ...Object.fromEntries(states.map(({ state, count }) => [state, count])) },
  }
})
