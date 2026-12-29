import { and, eq, gt, sql } from 'drizzle-orm'
import { defineEventHandler } from 'nuxt/server'
import { emailChanges, passwordResets, users } from '../../database/schema'

export default defineEventHandler(async (event) => {
  consumeRateLimit(event, `reset:ip:${clientIP(event)}`, RESET_PER_IP)
  const { token, password } = await readForm(event, resetPasswordSchema)
  const tokenHash = await hashToken(token)
  const passwordHash = await hashPassword(password)

  const user = await queryDb(db => db.transaction(async (tx) => {
    // Deleting first means a link works only once, even in parallel requests.
    const [reset] = await tx.delete(passwordResets)
      .where(and(eq(passwordResets.tokenHash, tokenHash), gt(passwordResets.expiresAt, new Date())))
      .returning()
    if (!reset) return
    await tx.delete(passwordResets).where(eq(passwordResets.userId, reset.userId))
    // Someone who knew the old password may have asked to change the email.
    await tx.delete(emailChanges).where(eq(emailChanges.userId, reset.userId))
    const [updated] = await tx.update(users)
      .set({ passwordHash, sessionVersion: sql`${users.sessionVersion} + 1` })
      .where(eq(users.id, reset.userId))
      .returning()
    return updated
  }))
  if (!user) {
    throw formError(410, { message: 'This link has expired or was already used. Ask for a new one from the login page.' })
  }

  await startSession(event, user)
  return { ok: true }
})
