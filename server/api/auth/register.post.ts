import { eq, lt } from 'drizzle-orm'
import { defineEventHandler } from 'nuxt/server'
import { registrations, users } from '../../database/schema'

const LINK_LIFETIME_MS = 24 * 60 * 60 * 1000

export default defineEventHandler(async (event) => {
  const { name, email, password } = await readForm(event, registerSchema)
  consumeRateLimit(event, `register:ip:${clientIP(event)}`, REGISTER_PER_IP)

  consumeRateLimit(event, `register:email:${email}`, REGISTER_PER_EMAIL)

  const token = createToken()
  const registration = {
    tokenHash: await hashToken(token),
    name,
    email,
    passwordHash: await hashPassword(password),
    expiresAt: new Date(Date.now() + LINK_LIFETIME_MS),
  }

  // After hashing and with the same response, so neither shows that the account exists.
  const [existing] = await queryDb(db => db.select({ id: users.id }).from(users).where(eq(users.email, email)))
  if (existing) {
    await sendAccountExistsEmail(event, email)
    return { ok: true }
  }

  await queryDb(async (db) => {
    await db.delete(registrations).where(lt(registrations.expiresAt, new Date()))
    await db.insert(registrations).values(registration)
  })
  await sendConfirmationEmail(event, email, token)
  return { ok: true }
})
