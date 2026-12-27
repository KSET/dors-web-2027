import { eq } from 'drizzle-orm'
import { defineEventHandler } from 'nuxt/server'
import { users } from '../../database/schema'

// Verified when no account matches, so response time does not reveal which emails exist.
let dummyHash: Promise<string> | undefined

export default defineEventHandler(async (event) => {
  const ip = clientIP(event)
  consumeRateLimit(event, `login:ip:${ip}`, LOGIN_PER_IP)
  const { email, password } = await readForm(event, loginSchema)
  const emailKey = `login:email:${email}`
  const emailAndIpKey = `${emailKey}:ip:${ip}`
  consumeRateLimit(event, emailAndIpKey, LOGIN_PER_EMAIL_AND_IP)
  consumeRateLimit(event, emailKey, LOGIN_PER_EMAIL)

  const [user] = await queryDb(db => db.select().from(users).where(eq(users.email, email)))
  dummyHash ??= hashPassword(crypto.randomUUID())
  const valid = await verifyPassword(user?.passwordHash ?? await dummyHash, password)
  if (!user?.passwordHash || !valid) {
    throw formError(401, { message: 'Wrong email or password. If you just created your account, open the link in the confirmation email first.' })
  }

  resetRateLimit(emailAndIpKey)
  resetRateLimit(emailKey)
  await startSession(event, user)
  return { ok: true }
})
