import { and, eq, gt } from 'drizzle-orm'
import { defineEventHandler } from 'nuxt/server'
import { registrations, users } from '../../database/schema'

export default defineEventHandler(async (event) => {
  consumeRateLimit(event, `confirm:ip:${clientIP(event)}`, CONFIRM_PER_IP)
  const { token, password } = await readForm(event, confirmSchema)
  const tokenHash = await hashToken(token)

  const [registration] = await queryDb(db => db.select().from(registrations)
    .where(and(eq(registrations.tokenHash, tokenHash), gt(registrations.expiresAt, new Date()))))
  if (!registration) {
    throw formError(410, { message: 'This link has expired or was already used. Log in, or create your account again.' })
  }
  // Otherwise an address owner could confirm an account whose password a stranger knows.
  if (!await verifyPassword(registration.passwordHash, password)) {
    throw formError(401, { fields: { password: 'This is not the password you chose when you created the account.' } })
  }

  const { name, email, passwordHash } = registration
  const user = await queryDb(db => db.transaction(async (tx) => {
    const [created] = await tx.insert(users)
      .values({ name, email, passwordHash })
      .onConflictDoNothing({ target: users.email })
      .returning()
    await tx.delete(registrations).where(eq(registrations.email, email))
    return created
  }))
  if (!user) throw formError(409, { message: 'An account with this email already exists. Log in instead.' })

  await startSession(event, user)
  notifyUserCreated(event, name, 'email')
  sendWelcomeEmail(event, email).catch((error) => {
    console.error('Welcome email was not sent:', (error as Error).message)
  })
  return { ok: true }
})
