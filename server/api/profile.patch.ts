import { eq } from 'drizzle-orm'
import { defineEventHandler } from 'nuxt/server'
import { profiles, users } from '../database/schema'

const MAX_FORM_BYTES = 64 * 1024

const patchSchema = profileSchema.partial()

export default defineEventHandler(async (event) => {
  const user = await requireAccount(event)
  const { name, ...input } = await readForm(event, patchSchema, MAX_FORM_BYTES)
  await requireOwnUpload(user.id, 'picture', 'profile-picture', input.pictureId)

  const [previous] = await queryDb(db => db.select({ pictureId: profiles.pictureId, availability: profiles.availability }).from(profiles).where(eq(profiles.userId, user.id)))
  const profile = input.availability
    ? { ...input, availability: [...(previous?.availability.filter(slot => !allSlots.includes(slot)) ?? []), ...input.availability] }
    : input
  await queryDb(db => db.transaction(async (tx) => {
    if (name !== undefined) await tx.update(users).set({ name }).where(eq(users.id, user.id))
    await tx.insert(profiles).values({ ...profile, userId: user.id })
      .onConflictDoUpdate({ target: profiles.userId, set: { ...profile, updatedAt: new Date() } })
  }))
  if (previous) await deleteReplacedUploads(user.id, [previous.pictureId])
  return { ok: true }
})
