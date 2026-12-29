import { and, eq, lt, ne, sql } from 'drizzle-orm'
import { defineEventHandler } from 'nuxt/server'
import { emailChanges, passwordResets, users } from '../database/schema'

const LINK_LIFETIME_MS = 24 * 60 * 60 * 1000

export default defineEventHandler(async (event) => {
  const user = await requireAccount(event)
  consumeRateLimit(event, `account:user:${user.id}`, ACCOUNT_CHANGE_PER_USER)
  if (!user.passwordHash) throw formError(403, { message: 'You log in with Google, so there is no password to change.' })

  const { currentPassword, email, password } = await readForm(event, accountSchema)
  if (!await verifyPassword(user.passwordHash, currentPassword)) {
    throw formError(401, { fields: { currentPassword: 'This is not your current password.' } })
  }

  const emailSent = email !== user.email
  let newChange = ''
  let emailChangeCancelled = false
  if (emailSent) {
    consumeRateLimit(event, `email-change:email:${email}`, EMAIL_CHANGE_PER_EMAIL)
    // The address changes only after its owner opens the link.
    const token = createToken()
    const tokenHash = await hashToken(token)
    await queryDb(async (db) => {
      await db.delete(emailChanges).where(lt(emailChanges.expiresAt, new Date()))
      await db.insert(emailChanges).values({ tokenHash, userId: user.id, email, expiresAt: new Date(Date.now() + LINK_LIFETIME_MS) })
    })
    // First, so that the address never changes without its owner hearing about it.
    await sendEmailChangeNoticeEmail(event, user.email)
    await sendEmailChangeEmail(event, email, token)
    newChange = tokenHash
  }

  if (password) {
    const passwordHash = await hashPassword(password)
    const { cancelled, updated } = await queryDb(db => db.transaction(async (tx) => {
      await tx.delete(passwordResets).where(eq(passwordResets.userId, user.id))
      // Someone who knew the old password may have asked for the other ones.
      const cancelled = await tx.delete(emailChanges)
        .where(and(eq(emailChanges.userId, user.id), ne(emailChanges.tokenHash, newChange)))
        .returning({ expiresAt: emailChanges.expiresAt })
      const [updated] = await tx.update(users)
        .set({ passwordHash, sessionVersion: sql`${users.sessionVersion} + 1` })
        .where(eq(users.id, user.id))
        .returning()
      return { cancelled, updated }
    }))
    emailChangeCancelled = !emailSent && cancelled.some(({ expiresAt }) => expiresAt > new Date())
    // The new version ended every session, this one included.
    if (updated) await startSession(event, updated)
  }
  return { emailSent, emailChangeCancelled }
})
