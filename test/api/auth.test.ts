import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { describe, expect, it, vi } from 'vitest'
import { emailChanges, passwordResets, registrations } from '../../server/database/schema'
import { Client, createToken, createUser, db, findUser, hashToken, inOneHour, mailsTo, oneSecondAgo, PASSWORD, tokenFrom, uniqueEmail } from './helpers'

const NEW_PASSWORD = 'another long password'
const registration = (email: string) => ({ name: 'Ana Anić', email, password: PASSWORD, passwordRepeat: PASSWORD })
const reset = (token: string, password = NEW_PASSWORD) => ({ token, password, passwordRepeat: password })

const waitForReset = (email: string) => vi.waitFor(async () => {
  const mail = (await mailsTo(email)).find(({ subject }) => subject.startsWith('Reset'))
  expect(mail).toBeDefined()
  return mail!
})
const welcomesTo = async (email: string) => (await mailsTo(email)).filter(({ subject }) => subject === 'Welcome to DORS 2027')

describe('creating an account', () => {
  it('creates it only after the emailed link and the password', async () => {
    const email = uniqueEmail()
    const browser = new Client()
    await browser.post('/api/auth/register', registration(` ${email.toUpperCase()} `))
    expect(await findUser(email)).toBeUndefined()
    await browser.login(email, PASSWORD, 401)

    const token = tokenFrom((await mailsTo(email))[0])
    await browser.post('/api/auth/confirm', { token, password: PASSWORD })
    expect(await browser.get('/api/account')).toEqual({ name: 'Ana Anić', email, isAdmin: false })
    await new Client().login(email)
  })

  it('stores neither the password nor the token', async () => {
    const email = uniqueEmail()
    await new Client().post('/api/auth/register', registration(email))
    const token = tokenFrom((await mailsTo(email))[0])
    const [row] = await db.select().from(registrations).where(eq(registrations.email, email))
    expect(row!.tokenHash).toBe(hashToken(token))
    expect(JSON.stringify(row)).not.toContain(token)
    expect(JSON.stringify(row)).not.toContain(PASSWORD)
  })

  it('sends an email with the banner and a button to the same link', async () => {
    const email = uniqueEmail()
    await new Client().post('/api/auth/register', registration(email))
    const [mail] = await mailsTo(email)
    expect(mail!.html).toContain('src="https://dors.test/email-banner.jpg"')
    expect(mail!.html).toContain(`href="https://dors.test/confirm-email?token=${tokenFrom(mail)}"`)
  })

  it('names the invalid fields', async () => {
    const { data } = await new Client().post('/api/auth/register', { name: '', email: 'ana', password: 'short', passwordRepeat: 'other' }, 422)
    expect(data.fields).toEqual({
      name: 'Enter your full name.',
      email: 'Enter a valid email address, like name@example.com.',
      password: 'Use at least 8 characters.',
      passwordRepeat: 'The passwords do not match.',
    })
  })

  it('answers the same for an address that has an account, and tells only its owner', async () => {
    const { email } = await createUser()
    const known = await new Client().post('/api/auth/register', registration(email))
    const unknown = await new Client().post('/api/auth/register', registration(uniqueEmail()))
    expect(known).toEqual(unknown)
    expect((await mailsTo(email)).map(({ subject }) => subject)).toContain('You already have a DORS 2027 account')
    expect(await db.select().from(registrations).where(eq(registrations.email, email))).toEqual([])
  })

  it('welcomes the new user once, not again at the next login', async () => {
    const { email } = await createUser()
    await vi.waitFor(async () => expect(await welcomesTo(email)).toHaveLength(1))
    const [mail] = await welcomesTo(email)
    expect(mail!.text).toContain('https://dors.test/account')

    await new Client().login(email)
    await new Client().post('/api/auth/forgot-password', { email })
    await waitForReset(email)
    expect(await welcomesTo(email)).toHaveLength(1)
  })

  it('does not confirm with a wrong password, and lets the owner try again', async () => {
    const email = uniqueEmail()
    const browser = new Client()
    await browser.post('/api/auth/register', registration(email))
    const token = tokenFrom((await mailsTo(email))[0])
    const { data } = await browser.post('/api/auth/confirm', { token, password: 'wrong password' }, 401)
    expect(data.fields).toHaveProperty('password')
    expect(await findUser(email)).toBeUndefined()
    await browser.post('/api/auth/confirm', { token, password: PASSWORD })
  })

  it('rejects used and unknown links', async () => {
    const email = uniqueEmail()
    const browser = new Client()
    await browser.post('/api/auth/register', registration(email))
    const token = tokenFrom((await mailsTo(email))[0])
    await browser.post('/api/auth/confirm', { token, password: PASSWORD })
    await browser.post('/api/auth/confirm', { token, password: PASSWORD }, 410)
    await browser.post('/api/auth/confirm', { token: createToken(), password: PASSWORD }, 410)
  })

  it('rejects an expired link', async () => {
    const email = uniqueEmail()
    const browser = new Client()
    await browser.post('/api/auth/register', registration(email))
    const token = tokenFrom((await mailsTo(email))[0])
    await db.update(registrations).set({ expiresAt: oneSecondAgo() }).where(eq(registrations.email, email))
    await browser.post('/api/auth/confirm', { token, password: PASSWORD }, 410)
    expect(await findUser(email)).toBeUndefined()
  })

  it('says when the email could not be sent', async () => {
    const { data } = await new Client().post('/api/auth/register', registration(uniqueEmail('undeliverable')), 502)
    expect(data.message).toContain('could not send the email')
  })
})

describe('logging in', () => {
  it('ignores the case of the email and spaces around it', async () => {
    const { email } = await createUser()
    const browser = new Client()
    await browser.login(` ${email.toUpperCase()} `)
    expect(await browser.isLoggedIn()).toBe(true)
  })

  it('answers the same for a wrong password and an unknown email', async () => {
    const { email } = await createUser()
    const wrong = await new Client().login(email, 'wrong password', 401)
    const unknown = await new Client().login(uniqueEmail(), 'wrong password', 401)
    expect(wrong).toEqual(unknown)
  })

  it('ends with logging out', async () => {
    const { browser } = await createUser()
    expect((await browser.request('DELETE', '/api/_auth/session')).ok).toBe(true)
    expect(await browser.isLoggedIn()).toBe(false)
  })
})

describe('resetting a password', () => {
  it('sets the new password, logs in and ends the older sessions', async () => {
    const { email, browser: old } = await createUser()
    const browser = new Client()
    await browser.post('/api/auth/forgot-password', { email })
    const token = tokenFrom(await waitForReset(email))
    await browser.post('/api/auth/reset-password', reset(token))

    expect(await browser.isLoggedIn()).toBe(true)
    expect(await old.isLoggedIn()).toBe(false)
    expect((await old.get('/api/_auth/session')).user).toBeUndefined()
    await new Client().login(email, PASSWORD, 401)
    await new Client().login(email, NEW_PASSWORD)
  })

  it('answers the same for an unknown email, and sends nothing', async () => {
    const { email } = await createUser()
    const unknownEmail = uniqueEmail()
    const known = await new Client().post('/api/auth/forgot-password', { email })
    expect(await new Client().post('/api/auth/forgot-password', { email: unknownEmail })).toEqual(known)
    // The known one was asked for first, so by now the other would have arrived too.
    await waitForReset(email)
    expect(await mailsTo(unknownEmail)).toEqual([])
  })

  it('works only once, even for links used at the same time', async () => {
    const { user } = await createUser()
    const token = createToken()
    await db.insert(passwordResets).values({ tokenHash: hashToken(token), userId: user.id, expiresAt: inOneHour() })
    const responses = await Promise.all([1, 2, 3].map(() => new Client().request('POST', '/api/auth/reset-password', { body: reset(token) })))
    expect(responses.map(({ status }) => status).sort()).toEqual([200, 410, 410])
  })

  it('rejects an expired link and keeps the password', async () => {
    const { user, email } = await createUser()
    const token = createToken()
    await db.insert(passwordResets).values({ tokenHash: hashToken(token), userId: user.id, expiresAt: oneSecondAgo() })
    await new Client().post('/api/auth/reset-password', reset(token), 410)
    await new Client().login(email)
  })

  it('cancels the other reset links and any email change', async () => {
    const { user } = await createUser()
    const [token, other, change] = [createToken(), createToken(), createToken()]
    await db.insert(passwordResets).values([token, other].map(value => ({ tokenHash: hashToken(value), userId: user.id, expiresAt: inOneHour() })))
    await db.insert(emailChanges).values({ tokenHash: hashToken(change), userId: user.id, email: uniqueEmail(), expiresAt: inOneHour() })
    await new Client().post('/api/auth/reset-password', reset(token))
    await new Client().post('/api/auth/reset-password', reset(other), 410)
    await new Client().post('/api/auth/confirm-new-email', { token: change }, 410)
  })
})

const googleProfile = (email: string, changes = {}) => ({ sub: randomUUID(), email, email_verified: true, name: 'Iva Ivić', ...changes })

async function loginWithGoogle(browser: Client, user: object) {
  const start = await browser.request('GET', '/auth/google')
  const google = new URL(start.headers.get('location')!)
  expect(google.host).toBe('accounts.google.com')
  const code = Buffer.from(JSON.stringify(user)).toString('base64url')
  const response = await browser.request('GET', `/auth/google?code=${code}&state=${encodeURIComponent(google.searchParams.get('state')!)}`)
  return response.headers.get('location')
}

describe('logging in with Google', () => {
  it('creates an account once and finds it again', async () => {
    const google = googleProfile(uniqueEmail())
    const browser = new Client()
    expect(await loginWithGoogle(browser, google)).toBe('/account')
    expect(await browser.get('/api/account')).toMatchObject({ name: 'Iva Ivić', email: google.email })
    const created = await findUser(google.email)
    expect(await loginWithGoogle(new Client(), { ...google, email: uniqueEmail() })).toBe('/account')
    expect(await findUser(google.email)).toEqual(created)
  })

  it('welcomes the new user once, not again at the next login', async () => {
    const google = googleProfile(uniqueEmail())
    await loginWithGoogle(new Client(), google)
    await vi.waitFor(async () => expect(await welcomesTo(google.email)).toHaveLength(1))

    await loginWithGoogle(new Client(), google)
    await new Client().post('/api/auth/forgot-password', { email: google.email })
    await waitForReset(google.email)
    expect(await welcomesTo(google.email)).toHaveLength(1)
  })

  it('goes back to the proposal form when it started there', async () => {
    const browser = new Client()
    browser.cookies.set('dors-proposing', 'true')
    expect(await loginWithGoogle(browser, googleProfile(uniqueEmail()))).toBe('/open-call/profile')
  })

  it('never links an account that uses the same email', async () => {
    const { email } = await createUser()
    const browser = new Client()
    expect(await loginWithGoogle(browser, googleProfile(email))).toBe('/login?error=email-taken')
    expect(await browser.isLoggedIn()).toBe(false)
    expect((await findUser(email))!.googleId).toBeNull()
  })

  it('rejects an email that Google did not verify', async () => {
    const email = uniqueEmail()
    expect(await loginWithGoogle(new Client(), googleProfile(email, { email_verified: false }))).toBe('/login?error=google')
    expect(await findUser(email)).toBeUndefined()
  })

  it('rejects an answer that this browser did not ask for', async () => {
    const email = uniqueEmail()
    const code = Buffer.from(JSON.stringify(googleProfile(email))).toString('base64url')
    const response = await new Client().request('GET', `/auth/google?code=${code}&state=forged`)
    expect(response.headers.get('location')).toBe('/login?error=google')
    expect(await findUser(email)).toBeUndefined()
  })

  it('has no password to change', async () => {
    const browser = new Client()
    const google = googleProfile(uniqueEmail())
    await loginWithGoogle(browser, google)
    await browser.put('/api/account', { currentPassword: 'x', email: google.email, password: '', passwordRepeat: '' }, 403)
    expect(await browser.get('/api/profile')).toMatchObject({ hasPassword: false })
  })
})
