import { and, eq, gt } from 'drizzle-orm'
import { defineEventHandler } from 'nuxt/server'
import { emailChanges, passwordResets, users } from '../../database/schema'

export default defineEventHandler(async (event) => {
  consumeRateLimit(event, `confirm:ip:${clientIP(event)}`, CONFIRM_PER_IP)
  const { token } = await readForm(event, confirmNewEmailSchema)
  const tokenHash = await hashToken(token)

  const result = await queryDb(db => db.transaction(async (tx) => {
    const [change] = await tx.delete(emailChanges)
      .where(and(eq(emailChanges.tokenHash, tokenHash), gt(emailChanges.expiresAt, new Date())))
      .returning()
    if (!change) return 'expired'
    const [taken] = await tx.select({ id: users.id }).from(users).where(eq(users.email, change.email))
    if (taken) return 'taken'
    await tx.delete(emailChanges).where(eq(emailChanges.userId, change.userId))
    // Reset links that were sent to the old address must stop working.
    await tx.delete(passwordResets).where(eq(passwordResets.userId, change.userId))
    await tx.update(users).set({ email: change.email }).where(eq(users.id, change.userId))
    return 'changed'
  }))
  if (result === 'expired') throw formError(410, { message: 'This link has expired or was already used. Change your email again from your profile.' })
  if (result === 'taken') throw formError(409, { message: 'Another account already uses this email address.' })
  return { ok: true }
})
