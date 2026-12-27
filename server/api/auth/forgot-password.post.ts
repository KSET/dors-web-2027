import { eq, lt } from 'drizzle-orm'
import { defineEventHandler, type RequestEvent } from 'nuxt/server'
import { passwordResets, users } from '../../database/schema'

const LINK_LIFETIME_MS = 60 * 60 * 1000

export default defineEventHandler(async (event) => {
  consumeRateLimit(event, `forgot:ip:${clientIP(event)}`, FORGOT_PER_IP)
  const { email } = await readForm(event, forgotPasswordSchema)
  consumeRateLimit(event, `forgot:email:${email}`, FORGOT_PER_EMAIL)

  const [user] = await queryDb(db => db.select({ id: users.id }).from(users).where(eq(users.email, email)))
  // Not awaited: neither response time nor a failed email may show that the account exists.
  if (user) {
    sendReset(event, user.id, email).catch((error) => {
      console.error('Password reset email was not sent:', (error as Error).message)
    })
  }
  return { ok: true }
})

async function sendReset(event: RequestEvent, userId: string, email: string) {
  const token = createToken()
  const reset = {
    tokenHash: await hashToken(token),
    userId,
    expiresAt: new Date(Date.now() + LINK_LIFETIME_MS),
  }
  await queryDb(async (db) => {
    await db.delete(passwordResets).where(lt(passwordResets.expiresAt, new Date()))
    await db.insert(passwordResets).values(reset)
  })
  await sendPasswordResetEmail(event, email, token)
}
