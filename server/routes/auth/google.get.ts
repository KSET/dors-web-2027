import { eq } from 'drizzle-orm'
import { defineEventHandler, sendRedirect } from 'nuxt/server'
import { z } from 'zod'
import { users } from '../../database/schema'

const googleUserSchema = z.object({
  sub: z.string().min(1),
  email: z.string().trim().toLowerCase().pipe(z.email()),
  email_verified: z.literal(true),
  name: z.string().trim().optional(),
})

const handleGoogleLogin = defineOAuthGoogleEventHandler({
  async onSuccess(event, { user: profile }) {
    const parsed = googleUserSchema.safeParse(profile)
    if (!parsed.success) {
      console.error('Google login: profile is incomplete or its email is unverified')
      return sendRedirect(event, '/login?error=google')
    }
    const { sub, email, name } = parsed.data

    const findByGoogleId = () => queryDb(db => db.select().from(users).where(eq(users.googleId, sub)))
    let [user] = await findByGoogleId()
    if (!user) {
      [user] = await queryDb(db => db.insert(users)
        .values({ googleId: sub, email, name: name || email })
        .onConflictDoNothing()
        .returning())
      // A parallel first login may have created the user.
      if (!user) [user] = await findByGoogleId()
      // The email belongs to another account. Never link the two.
      if (!user) return sendRedirect(event, '/login?error=email-taken')
    }

    await startSession(event, user)
    return sendRedirect(event, '/account')
  },
  onError(event, error) {
    console.error('Google login failed:', error.message)
    return sendRedirect(event, '/login?error=google')
  },
})

// onError only gets OAuth errors; database and network failures are thrown.
export default defineEventHandler(async (event) => {
  try {
    return await handleGoogleLogin(event)
  }
  catch (error) {
    console.error('Google login failed:', (error as Error).message)
    return sendRedirect(event, '/login?error=google')
  }
})
