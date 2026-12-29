import { desc } from 'drizzle-orm'
import { defineEventHandler } from 'nuxt/server'
import { proposals } from '../../database/schema'

export default defineEventHandler(async (event) => {
  const { id } = await requireAccount(event)
  return await queryDb(db => db
    .select({ id: proposals.id, title: proposals.title, state: proposals.state })
    .from(proposals)
    .where(ownProposals(id))
    .orderBy(desc(proposals.createdAt)))
})
