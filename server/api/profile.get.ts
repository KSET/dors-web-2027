import { eq } from 'drizzle-orm'
import { defineEventHandler } from 'nuxt/server'
import { profiles, uploads } from '../database/schema'

export default defineEventHandler(async (event) => {
  const user = await requireAccount(event)
  const [row] = await queryDb(db => db
    .select({ profile: profiles, picture: { id: uploads.id, name: uploads.name, size: uploads.size } })
    .from(profiles)
    .leftJoin(uploads, eq(uploads.id, profiles.pictureId))
    .where(eq(profiles.userId, user.id)))
  return {
    name: user.name,
    email: user.email,
    hasPassword: user.passwordHash !== null,
    biography: row?.profile.biography ?? '',
    picture: row?.picture ?? null,
    useGravatar: row?.profile.useGravatar ?? false,
    availability: row?.profile.availability.filter(slot => allSlots.includes(slot)) ?? [],
    matrixId: row?.profile.matrixId ?? '',
    contactDetails: row?.profile.contactDetails ?? '',
  }
})
