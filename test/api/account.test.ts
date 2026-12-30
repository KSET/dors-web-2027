import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { describe, expect, inject, it } from 'vitest'
import { emailChanges, profiles } from '../../server/database/schema'
import { allSlots } from '../../shared/utils/conference'
import { Client, createToken, createUser, db, findUser, hashToken, mailsTo, oneSecondAgo, PASSWORD, tokenFrom, uniqueEmail } from './helpers'

const NEW_PASSWORD = 'another long password'
const change = (email: string, password = '', currentPassword = PASSWORD) => ({ currentPassword, email, password, passwordRepeat: password })

describe('changing the password', () => {
  it('keeps this session and ends the others', async () => {
    const { browser, email } = await createUser()
    const other = new Client()
    await other.login(email)
    expect(await browser.put('/api/account', change(email, NEW_PASSWORD))).toEqual({ emailSent: false, emailChangeCancelled: false })
    expect(await browser.isLoggedIn()).toBe(true)
    expect(await other.isLoggedIn()).toBe(false)
    await new Client().login(email, PASSWORD, 401)
    await new Client().login(email, NEW_PASSWORD)
  })

  it('needs the current password', async () => {
    const { browser, email } = await createUser()
    const { data } = await browser.put('/api/account', change(email, NEW_PASSWORD, 'wrong password'), 401)
    expect(data.fields).toHaveProperty('currentPassword')
    await new Client().login(email)
  })

  it('cancels an email change that was asked for earlier', async () => {
    const { browser, email } = await createUser()
    const newEmail = uniqueEmail('new')
    await browser.put('/api/account', change(newEmail))
    expect(await browser.put('/api/account', change(email, NEW_PASSWORD))).toEqual({ emailSent: false, emailChangeCancelled: true })
    await new Client().post('/api/auth/confirm-new-email', { token: tokenFrom((await mailsTo(newEmail))[0]) }, 410)
  })

  it('needs a login', async () => {
    await new Client().put('/api/account', change(uniqueEmail()), 401)
  })
})

describe('changing the email', () => {
  it('waits for the new address to be confirmed, and warns the old one', async () => {
    const { browser, email, user } = await createUser()
    const newEmail = uniqueEmail('new')
    expect(await browser.put('/api/account', change(newEmail))).toMatchObject({ emailSent: true })
    expect((await browser.get('/api/account')).email).toBe(email)
    expect((await mailsTo(email)).map(({ subject }) => subject)).toContain('Your DORS 2027 email is about to change')

    const token = tokenFrom((await mailsTo(newEmail))[0])
    await new Client().post('/api/auth/confirm-new-email', { token })
    expect((await findUser(newEmail))!.id).toBe(user.id)
    await new Client().login(newEmail)
    await new Client().login(email, PASSWORD, 401)
    await new Client().post('/api/auth/confirm-new-email', { token }, 410)
  })

  it('does not take the address of another account', async () => {
    const [mine, other] = [await createUser(), await createUser()]
    await mine.browser.put('/api/account', change(other.email))
    const token = tokenFrom((await mailsTo(other.email)).find(({ subject }) => subject === 'Confirm your new email for DORS 2027'))
    await new Client().post('/api/auth/confirm-new-email', { token }, 409)
    expect((await findUser(other.email))!.id).toBe(other.user.id)
    expect((await findUser(mine.email))!.id).toBe(mine.user.id)
  })

  it('rejects an expired link', async () => {
    const { user, email } = await createUser()
    const token = createToken()
    await db.insert(emailChanges).values({ tokenHash: hashToken(token), userId: user.id, email: uniqueEmail(), expiresAt: oneSecondAgo() })
    await new Client().post('/api/auth/confirm-new-email', { token }, 410)
    expect(await findUser(email)).toBeDefined()
  })

  it('can change the email and the password together', async () => {
    const { browser } = await createUser()
    const newEmail = uniqueEmail('new')
    await browser.put('/api/account', change(newEmail, NEW_PASSWORD))
    await new Client().post('/api/auth/confirm-new-email', { token: tokenFrom((await mailsTo(newEmail))[0]) })
    await new Client().login(newEmail, NEW_PASSWORD)
  })
})

describe('the profile', () => {
  const [slot1, slot2] = allSlots as [string, string]

  it('starts empty, with the name and email of the account', async () => {
    const { browser, email } = await createUser()
    expect(await browser.get('/api/profile')).toEqual({
      name: 'Ana Anić', email, hasPassword: true, biography: '', picture: null,
      useGravatar: false, availability: [], matrixId: '', contactDetails: '',
    })
  })

  it('changes only the fields that were sent', async () => {
    const { browser } = await createUser()
    await browser.patch('/api/profile', { biography: 'Engineer', availability: [slot2, slot1] })
    await browser.patch('/api/profile', { name: 'Ana Horvat', matrixId: '@ana:kset.org' })
    expect(await browser.get('/api/profile')).toMatchObject({
      name: 'Ana Horvat', biography: 'Engineer', availability: [slot1, slot2], matrixId: '@ana:kset.org',
    })
    expect(await browser.get('/api/account')).toMatchObject({ name: 'Ana Horvat' })
  })

  it('saves nothing when one field is invalid', async () => {
    const { browser } = await createUser()
    const { data } = await browser.patch('/api/profile', { name: 'New name', matrixId: 'ana' }, 422)
    expect(Object.keys(data.fields)).toEqual(['matrixId'])
    expect(await browser.get('/api/profile')).toMatchObject({ name: 'Ana Anić' })
  })

  it('hides availability from another conference, but keeps it', async () => {
    const { browser, user } = await createUser()
    await db.insert(profiles).values({ userId: user.id, availability: ['2026-04-06T09:00'] })
    await browser.patch('/api/profile', { availability: [slot1] })
    expect((await browser.get('/api/profile')).availability).toEqual([slot1])
    const [row] = await db.select().from(profiles).where(eq(profiles.userId, user.id))
    expect(row!.availability).toEqual(['2026-04-06T09:00', slot1])
  })

  it('replaces the picture and deletes the old file', async () => {
    const { browser } = await createUser()
    const [first, second] = [await browser.uploadId('profile-picture'), await browser.uploadId('profile-picture')]
    await browser.patch('/api/profile', { pictureId: first })
    await browser.patch('/api/profile', { pictureId: second })
    expect((await browser.get('/api/profile')).picture.id).toBe(second)
    expect(existsSync(join(inject('uploadsDir'), first))).toBe(false)
  })

  it('rejects the picture of another user', async () => {
    const [mine, other] = [await createUser(), await createUser()]
    const pictureId = await other.browser.uploadId('profile-picture')
    const { data } = await mine.browser.patch('/api/profile', { pictureId }, 422)
    expect(data.fields).toHaveProperty('picture')
  })

  it('needs a login', async () => {
    await new Client().get('/api/profile', 401)
    await new Client().patch('/api/profile', { name: 'X' }, 401)
  })
})
