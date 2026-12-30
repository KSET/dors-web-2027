import { randomUUID } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import { Client, createUser, findUser, mailsTo, messagesWith, PASSWORD, tokenFrom, uniqueEmail } from './helpers'

const uniqueName = (name = 'Ana') => `${name} ${randomUUID()}`

const waitForMessage = (text: string) => vi.waitFor(async () => {
  const [message] = await messagesWith(text)
  expect(message).toBeDefined()
  return message!
})

async function waitForLaterMessages() {
  const name = uniqueName('Later')
  await createUser({ name })
  await waitForMessage(name)
}

const proposal = (changes = {}) => ({
  title: 'Containers at scale',
  track: 'talk',
  abstract: 'The abstract.',
  notes: 'The notes.',
  additionalSpeaker: '',
  licences: 'None',
  recordingConsent: true,
  conductConsent: true,
  imageId: null,
  reviewMaterialId: null,
  ...changes,
})

async function loginWithGoogle(profile: object) {
  const browser = new Client()
  const start = await browser.request('GET', '/auth/google')
  const state = new URL(start.headers.get('location')!).searchParams.get('state')!
  const code = Buffer.from(JSON.stringify(profile)).toString('base64url')
  const response = await browser.request('GET', `/auth/google?code=${code}&state=${encodeURIComponent(state)}`)
  return response.headers.get('location')
}

describe('telling Mattermost about a new user', () => {
  it('waits for the email confirmation and then posts once', async () => {
    const [name, email] = [uniqueName(), uniqueEmail()]
    const browser = new Client()
    await browser.post('/api/auth/register', { name, email, password: PASSWORD, passwordRepeat: PASSWORD })
    await waitForLaterMessages()
    expect(await messagesWith(name)).toEqual([])

    const token = tokenFrom((await mailsTo(email))[0])
    await browser.post('/api/auth/confirm', { token, password: PASSWORD })
    await browser.post('/api/auth/confirm', { token, password: PASSWORD }, 410)
    await browser.login(email)
    await waitForLaterMessages()
    expect(await messagesWith(name)).toEqual([{
      fallback: '👤 New user',
      color: '#6cb2ff',
      title: '👤 New user',
      title_link: 'https://dors.test/admin/users',
      fields: [{ title: 'Name', value: name, short: true }, { title: 'Signed up with', value: 'Email', short: true }],
    }])
  })

  it('posts a Google user once, even for parallel and later logins', async () => {
    const name = uniqueName('Iva')
    const google = { sub: randomUUID(), email: uniqueEmail(), email_verified: true, name }
    const locations = await Promise.all([1, 2, 3].map(() => loginWithGoogle(google)))
    expect(locations).toEqual(['/account', '/account', '/account'])
    await loginWithGoogle(google)
    await waitForLaterMessages()
    expect(await messagesWith(name)).toEqual([{
      fallback: '👤 New user',
      color: '#6cb2ff',
      title: '👤 New user',
      title_link: 'https://dors.test/admin/users',
      fields: [{ title: 'Name', value: name, short: true }, { title: 'Signed up with', value: 'Google', short: true }],
    }])
  })

  it('never posts the email', async () => {
    const email = uniqueEmail()
    await loginWithGoogle({ sub: randomUUID(), email, email_verified: true })
    expect((await findUser(email))!.name).toBe(email)
    await waitForLaterMessages()
    expect(await messagesWith(email.split('@')[0]!)).toEqual([])
  })
})

describe('telling Mattermost about a new proposal', () => {
  it('waits for the submission and then posts once', async () => {
    const [name, title, additionalSpeaker] = [uniqueName(), uniqueName('Containers'), uniqueEmail('speaker')]
    const { browser } = await createUser({ name })
    const body = proposal({ title, additionalSpeaker })
    const { id, updatedAt } = await browser.post('/api/proposals', body)
    await waitForLaterMessages()
    expect(await messagesWith(title)).toEqual([])

    const submitted = await browser.put(`/api/proposals/${id}`, { ...body, submit: true, updatedAt })
    await browser.put(`/api/proposals/${id}`, { ...body, submit: true, updatedAt })
    const { updatedAt: latest } = await browser.get(`/api/proposals/${id}`)
    expect(submitted.state).toBe('submitted')
    await browser.put(`/api/proposals/${id}`, { ...body, submit: true, abstract: 'Another abstract.', updatedAt: latest })
    await waitForLaterMessages()
    expect(await messagesWith(title)).toEqual([{
      fallback: '🎤 New proposal',
      color: '#0074ef',
      title: '🎤 New proposal',
      title_link: 'https://dors.test/admin/proposals',
      text: `#### ${title}`,
      fields: [{ title: 'Track', value: 'Talk', short: true }, { title: 'Author', value: name, short: true }],
    }])
  })

  it('posts once when the first save is a submission that is repeated at the same time', async () => {
    const title = uniqueName('Containers')
    const { browser } = await createUser()
    const body = proposal({ title, id: randomUUID(), submit: true })
    await Promise.all([1, 2, 3].map(() => browser.post('/api/proposals', body)))
    await waitForLaterMessages()
    expect(await messagesWith(title)).toHaveLength(1)
  })

  it('cannot be used to notify the channel', async () => {
    const id = randomUUID()
    const { browser } = await createUser()
    await browser.post('/api/proposals', proposal({ title: `@channel <!all> ${id}`, submit: true }))
    const message = await waitForMessage(id)
    expect(JSON.stringify(message)).not.toMatch(/@(channel|all)|<!/)
  })
})

describe('when Mattermost fails', () => {
  it.each(['Rejected', 'Unanswered'])('still creates the account and submits the proposal (%s)', async (kind) => {
    const name = uniqueName(kind)
    const start = Date.now()
    const { browser, user } = await createUser({ name })
    expect(user.name).toBe(name)
    const { id, state } = await browser.post('/api/proposals', proposal({ submit: true }))
    expect(state).toBe('submitted')
    expect(Date.now() - start).toBeLessThan(5_000)
    expect(await browser.get(`/api/proposals/${id}`)).toMatchObject({ state: 'submitted' })
    await vi.waitFor(async () => expect(await messagesWith(name)).toHaveLength(2))
  })
})
