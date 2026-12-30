import { eq } from 'drizzle-orm'
import { defineEventHandler, getCookie, sendRedirect, type RequestEvent } from 'nuxt/server'
import { z } from 'zod'
import { users } from '../../database/schema'

const googleUserSchema = z.object({
  sub: z.string().min(1),
  email: z.string().trim().toLowerCase().pipe(z.email()),
  email_verified: z.literal(true),
  name: z.string().trim().optional(),
})

const isProposing = (event: RequestEvent) => getCookie(event, PROPOSING_COOKIE) === 'true'

const redirectToError = (event: RequestEvent, error: 'google' | 'email-taken') =>
  sendRedirect(event, `${isProposing(event) ? '/open-call/account' : '/login'}?error=${error}`)

const handleGoogleLogin = defineOAuthGoogleEventHandler({
  async onSuccess(event, { user: profile }) {
    const parsed = googleUserSchema.safeParse(profile)
    if (!parsed.success) {
      console.error('Google login: profile is incomplete or its email is unverified')
      return redirectToError(event, 'google')
    }
    const { sub, email, name } = parsed.data

    const findByGoogleId = () => queryDb(db => db.select().from(users).where(eq(users.googleId, sub)))
    let [user] = await findByGoogleId()
    let isNew = false
    if (!user) {
      [user] = await queryDb(db => db.insert(users)
        .values({ googleId: sub, email, name: name || email })
        .onConflictDoNothing()
        .returning())
      isNew = user !== undefined
      // A parallel first login may have created the user.
      if (!user) [user] = await findByGoogleId()
      // The email belongs to another account. Never link the two.
      if (!user) return redirectToError(event, 'email-taken')
    }

    await startSession(event, user)
    if (isNew) {
      notifyUserCreated(event, user.name, 'Google')
      sendWelcomeEmail(event, email).catch((error) => {
        console.error('Welcome email was not sent:', (error as Error).message)
      })
    }
    return sendRedirect(event, isProposing(event) ? '/open-call/profile' : '/account')
  },
  onError(event, error) {
    console.error('Google login failed:', error.message)
    return redirectToError(event, 'google')
  },
})

// onError only gets OAuth errors; database and network failures are thrown.
export default defineEventHandler(async (event) => {
  try {
    return await handleGoogleLogin(event)
  }
  catch (error) {
    console.error('Google login failed:', (error as Error).message)
    return redirectToError(event, 'google')
  }
})
