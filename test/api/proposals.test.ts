import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { describe, expect, it, vi } from 'vitest'
import { proposals, users } from '../../server/database/schema'
import { conferenceYear } from '../../shared/utils/conference'
import { Client, createUser, db, mailsTo, uniqueEmail } from './helpers'

const draft = (changes = {}) => ({
  title: 'Containers at scale',
  track: '',
  abstract: '',
  notes: '',
  additionalSpeaker: '',
  licences: '',
  recordingConsent: false,
  conductConsent: false,
  imageId: null,
  reviewMaterialId: null,
  ...changes,
})
const submission = (changes = {}) => draft({
  track: 'talk',
  abstract: 'How we run them.',
  licences: 'None',
  recordingConsent: true,
  conductConsent: true,
  submit: true,
  ...changes,
})

const mailsWith = async (email: string, subject: string) => (await mailsTo(email)).filter(mail => mail.subject === subject)
const receiptsTo = (email: string) => mailsWith(email, 'We received your DORS 2027 proposal')

describe('drafts', () => {
  it('can be incomplete, and can be changed', async () => {
    const { browser } = await createUser()
    const created = await browser.post('/api/proposals', draft())
    expect(created).toMatchObject({ state: 'draft', invitationFailed: false })

    const { updatedAt } = await browser.put(`/api/proposals/${created.id}`, draft({ title: ' New title ', updatedAt: created.updatedAt }))
    expect(await browser.get(`/api/proposals/${created.id}`)).toMatchObject({ title: 'New title', state: 'draft', updatedAt, image: null })
    expect(await browser.get('/api/proposals')).toEqual([{ id: created.id, title: 'New title', state: 'draft' }])
  })

  it('are listed newest first, and only for this conference', async () => {
    const { browser, user } = await createUser()
    await browser.post('/api/proposals', draft({ title: 'First' }))
    await browser.post('/api/proposals', draft({ title: 'Second' }))
    const old = randomUUID()
    await db.insert(proposals).values({ ...draft(), id: old, userId: user.id, year: conferenceYear - 1 })
    expect((await browser.get('/api/proposals')).map(({ title }: { title: string }) => title)).toEqual(['Second', 'First'])
    await browser.get(`/api/proposals/${old}`, 404)
  })

  it('are limited to 50 for each user', async () => {
    const { browser, user } = await createUser()
    await db.insert(proposals).values(Array.from({ length: 50 }, () => ({ ...draft(), userId: user.id, year: conferenceYear })))
    await browser.post('/api/proposals', draft(), 403)
  })
})

describe('submitting', () => {
  it('submits a complete proposal', async () => {
    const { browser } = await createUser()
    const { id, state } = await browser.post('/api/proposals', submission())
    expect(state).toBe('submitted')
    const [row] = await db.select().from(proposals).where(eq(proposals.id, id))
    expect(row).toMatchObject({ state: 'submitted', year: conferenceYear, submittedAt: expect.any(Date) })
  })

  it('names the missing fields and saves nothing', async () => {
    const { browser } = await createUser()
    const { data } = await browser.post('/api/proposals', draft({ submit: true }), 422)
    expect(Object.keys(data.fields).sort()).toEqual(['abstract', 'conductConsent', 'licences', 'recordingConsent', 'track'])
    expect(await browser.get('/api/proposals')).toEqual([])
  })

  it('never goes back to a draft, and must stay complete', async () => {
    const { browser } = await createUser()
    const { id, updatedAt } = await browser.post('/api/proposals', submission())
    await browser.put(`/api/proposals/${id}`, submission({ submit: false, abstract: '', updatedAt }), 422)
    const saved = await browser.put(`/api/proposals/${id}`, submission({ submit: false, title: 'Better title', updatedAt }))
    expect(saved.state).toBe('submitted')
    expect(await browser.get(`/api/proposals/${id}`)).toMatchObject({ title: 'Better title', state: 'submitted' })
  })
})

describe('saving from two places', () => {
  it('refuses to overwrite newer changes', async () => {
    const { browser } = await createUser()
    const { id, updatedAt } = await browser.post('/api/proposals', draft())
    // Timestamps have milliseconds, and the next one must differ.
    await new Promise(done => setTimeout(done, 5))
    await browser.put(`/api/proposals/${id}`, draft({ title: 'From the laptop', updatedAt }))
    await browser.put(`/api/proposals/${id}`, draft({ title: 'From the phone', updatedAt }), 409)
    await browser.put(`/api/proposals/${id}`, draft({ title: 'Without a time' }), 409)
    expect(await browser.get(`/api/proposals/${id}`)).toMatchObject({ title: 'From the laptop' })
  })

  it('accepts the same content again after a lost response', async () => {
    const { browser } = await createUser()
    const { id, updatedAt } = await browser.post('/api/proposals', draft())
    await new Promise(done => setTimeout(done, 5))
    const change = draft({ title: 'Changed', updatedAt })
    await browser.put(`/api/proposals/${id}`, change)
    await browser.put(`/api/proposals/${id}`, change)
  })

  it('creates one proposal when the first save is repeated, even at the same time', async () => {
    const { browser } = await createUser()
    const id = randomUUID()
    const body = draft({ id })
    const saved = await Promise.all([1, 2, 3].map(() => browser.post('/api/proposals', body)))
    expect(saved.map(proposal => proposal.id)).toEqual([id, id, id])
    expect(await browser.get('/api/proposals')).toHaveLength(1)
  })
})

describe('proposals of other users', () => {
  it('cannot be read or changed', async () => {
    const [owner, other] = [await createUser(), await createUser()]
    const { id, updatedAt } = await owner.browser.post('/api/proposals', draft())
    await other.browser.get(`/api/proposals/${id}`, 404)
    await other.browser.put(`/api/proposals/${id}`, draft({ title: 'Stolen', updatedAt }), 404)
    expect(await other.browser.get('/api/proposals')).toEqual([])
    expect(await owner.browser.get(`/api/proposals/${id}`)).toMatchObject({ title: 'Containers at scale' })
  })

  it('cannot be taken over by creating one with the same id', async () => {
    const [owner, other] = [await createUser(), await createUser()]
    const { id } = await owner.browser.post('/api/proposals', draft())
    const response = await other.browser.request('POST', '/api/proposals', { body: draft({ id, title: 'Stolen' }) })
    expect(response.ok).toBe(false)
    expect(await owner.browser.get(`/api/proposals/${id}`)).toMatchObject({ title: 'Containers at scale' })
  })

  it('need a login', async () => {
    const browser = new Client()
    await browser.get('/api/proposals', 401)
    await browser.post('/api/proposals', draft(), 401)
    await browser.get(`/api/proposals/${randomUUID()}`, 401)
    await browser.put(`/api/proposals/${randomUUID()}`, draft(), 401)
  })

  it('answers 404 for an id that is not one', async () => {
    const { browser } = await createUser()
    await browser.get('/api/proposals/1', 404)
  })
})

describe('telling the author that a proposal was submitted', () => {
  it('waits for the submission and then sends one email', async () => {
    const { browser, email } = await createUser()
    const { id, updatedAt } = await browser.post('/api/proposals', draft())
    const submitted = await browser.put(`/api/proposals/${id}`, submission({ updatedAt }))
    await browser.put(`/api/proposals/${id}`, submission({ title: 'New', updatedAt: submitted.updatedAt }))

    const last = await browser.post('/api/proposals', submission())
    await vi.waitFor(async () => {
      const links = (await receiptsTo(email)).map(({ text }) => /\?proposal=(\S+)/.exec(text)?.[1])
      expect(links.sort()).toEqual([id, last.id].sort())
    })
  })

  it('links to a proposal that was submitted on its first save', async () => {
    const { browser, email } = await createUser()
    const { id } = await browser.post('/api/proposals', submission())
    await vi.waitFor(async () => expect(await receiptsTo(email)).toHaveLength(1))
    const [mail] = await receiptsTo(email)
    expect(mail!.text).toContain(`https://dors.test/open-call?proposal=${id}`)
  })

  it('keeps the submission when the email fails', async () => {
    const { browser, user } = await createUser()
    await db.update(users).set({ email: uniqueEmail('undeliverable') }).where(eq(users.id, user.id))
    const { id, state } = await browser.post('/api/proposals', submission())
    expect(state).toBe('submitted')
    expect(await browser.get(`/api/proposals/${id}`)).toMatchObject({ state: 'submitted' })
  })
})

describe('inviting an additional speaker', () => {
  it('waits for the submission and then sends one email', async () => {
    const { browser } = await createUser()
    const additionalSpeaker = uniqueEmail('speaker')
    const { id, updatedAt } = await browser.post('/api/proposals', draft({ additionalSpeaker }))
    expect(await mailsTo(additionalSpeaker)).toEqual([])
    const submitted = await browser.put(`/api/proposals/${id}`, submission({ additionalSpeaker, updatedAt }))
    await browser.put(`/api/proposals/${id}`, submission({ additionalSpeaker, title: 'New', updatedAt: submitted.updatedAt }))
    expect(await mailsTo(additionalSpeaker)).toHaveLength(1)
  })

  it('does not invite the author', async () => {
    const { browser, email } = await createUser()
    await browser.post('/api/proposals', submission({ additionalSpeaker: email }))
    expect(await mailsWith(email, 'You were added as a speaker for DORS 2027')).toEqual([])
  })

  it('keeps the submission when the email fails, and tries again on the next save', async () => {
    const { browser } = await createUser()
    const additionalSpeaker = uniqueEmail('undeliverable')
    const saved = await browser.post('/api/proposals', submission({ additionalSpeaker }))
    expect(saved).toMatchObject({ state: 'submitted', invitationFailed: true })
    const again = await browser.put(`/api/proposals/${saved.id}`, submission({ additionalSpeaker, updatedAt: saved.updatedAt }))
    expect(again.invitationFailed).toBe(true)
  })
})
