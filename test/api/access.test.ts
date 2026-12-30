import { randomUUID } from 'node:crypto'
import { eq, inArray, sql } from 'drizzle-orm'
import { describe, expect, it, vi } from 'vitest'
import { profiles, proposals, users } from '../../server/database/schema'
import { allSlots, conferenceYear } from '../../shared/utils/conference'
import { Client, createUser, db, findUser, uniqueEmail } from './helpers'

describe('admin pages', () => {
  const search = (text: string, page = 1) => `/api/admin/users?search=${encodeURIComponent(text)}&page=${page}`

  describe('access', () => {
    it.each(['/api/admin/overview', '/api/admin/users', '/api/admin/proposals'])('is only for admins: %s', async (path) => {
      await new Client().get(path, 401)
      await (await createUser()).browser.get(path, 403)
      await (await createUser({ isAdmin: true })).browser.get(path)
    })

    it('ends as soon as it is taken away', async () => {
      const { browser, user } = await createUser({ isAdmin: true })
      await db.update(users).set({ isAdmin: false }).where(eq(users.id, user.id))
      await browser.get('/api/admin/users', 403)
    })
  })

  describe('making someone an admin', () => {
    const makeAdmin = (id: string) => `/api/admin/users/${id}/make-admin`
    const isAdmin = async (email: string) => (await findUser(email))!.isAdmin

    it('is only for admins', async () => {
      const { browser, user, email } = await createUser()
      await new Client().post(makeAdmin(user.id), {}, 401)
      await browser.post(makeAdmin(user.id), {}, 403)
      await (await createUser()).browser.post(makeAdmin(user.id), {}, 403)
      expect(await isAdmin(email)).toBe(false)
    })

    it('works at once in the session they already have, and changes nothing else', async () => {
      const { browser } = await createUser({ isAdmin: true })
      const [target, other] = [await createUser(), await createUser()]
      await target.browser.get('/api/admin/users', 403)
      await browser.post(makeAdmin(target.user.id), { isAdmin: false, name: 'Changed' })
      expect(await findUser(target.email)).toEqual({ ...target.user, isAdmin: true })
      expect(await isAdmin(other.email)).toBe(false)
      await target.browser.get('/api/admin/users')
    })

    it('can be repeated', async () => {
      const { browser } = await createUser({ isAdmin: true })
      const { user, email } = await createUser()
      await browser.post(makeAdmin(user.id), {})
      await browser.post(makeAdmin(user.id), {})
      expect(await findUser(email)).toEqual({ ...user, isAdmin: true })
    })

    it.each(['ana', randomUUID()])('does not find the user %s', async (id) => {
      const { browser } = await createUser({ isAdmin: true })
      await browser.post(makeAdmin(id), {}, 404)
    })
  })

  describe('removing an admin', () => {
    const removeAdmin = (id: string) => `/api/admin/users/${id}/remove-admin`

    it('is only for admins', async () => {
      const { user, email } = await createUser({ isAdmin: true })
      await new Client().post(removeAdmin(user.id), {}, 401)
      await (await createUser()).browser.post(removeAdmin(user.id), {}, 403)
      expect((await findUser(email))!.isAdmin).toBe(true)
    })

    it('works at once, changes nothing else and can be repeated', async () => {
      const { browser } = await createUser({ isAdmin: true })
      const [target, other] = [await createUser({ isAdmin: true }), await createUser({ isAdmin: true })]
      await target.browser.get('/api/admin/users')
      await browser.post(removeAdmin(target.user.id), {})
      await target.browser.get('/api/admin/users', 403)
      await browser.post(removeAdmin(target.user.id), {})
      expect(await findUser(target.email)).toEqual({ ...target.user, isAdmin: false })
      expect((await findUser(other.email))!.isAdmin).toBe(true)
    })

    it('keeps one of two admins who remove each other at the same moment', async () => {
      const [ana, ivo] = [await createUser({ isAdmin: true }), await createUser({ isAdmin: true })]
      let requests: Promise<Response>[] = []
      await db.transaction(async (tx) => {
        await tx.select().from(users).where(inArray(users.id, [ana.user.id, ivo.user.id])).orderBy(users.id).for('update')
        requests = [
          ana.browser.request('POST', removeAdmin(ivo.user.id), { body: {} }),
          ivo.browser.request('POST', removeAdmin(ana.user.id), { body: {} }),
        ]
        await vi.waitFor(async () => {
          const waiting = await db.execute(sql`select 1 from pg_stat_activity where datname = current_database() and wait_event_type = 'Lock'`)
          expect(waiting.length).toBeGreaterThanOrEqual(2)
        }, 5000)
      })
      const statuses = (await Promise.all(requests)).map(({ status }) => status)
      expect(statuses.sort()).toEqual([200, 403])
      const left = [await findUser(ana.email), await findUser(ivo.email)].filter(user => user!.isAdmin)
      expect(left).toHaveLength(1)
    })

    it('does not work on yourself, however the id is written', async () => {
      const { browser, user, email } = await createUser({ isAdmin: true })
      await browser.post(removeAdmin(user.id), {}, 409)
      await browser.post(removeAdmin(user.id.toUpperCase()), {}, 409)
      expect((await findUser(email))!.isAdmin).toBe(true)
    })

    it.each(['ana', randomUUID()])('does not find the user %s', async (id) => {
      const { browser } = await createUser({ isAdmin: true })
      await browser.post(removeAdmin(id), {}, 404)
    })
  })

  it('counts the users and the proposals of this conference', async () => {
    const { browser, user } = await createUser({ isAdmin: true })
    const before = await browser.get('/api/admin/overview')
    const content = { userId: user.id, title: '', track: '', abstract: '', notes: '', additionalSpeaker: '', licences: '', recordingConsent: false, conductConsent: false }
    await db.insert(proposals).values([
      { ...content, year: conferenceYear },
      { ...content, year: conferenceYear, state: 'submitted', submittedAt: new Date() },
    ])
    await createUser()
    const after = await browser.get('/api/admin/overview')
    expect(after.users).toBeGreaterThan(before.users)
    expect(after.proposals.draft).toBeGreaterThan(before.proposals.draft)
    expect(after.proposals.submitted).toBeGreaterThan(before.proposals.submitted)
  })

  describe('the list of users', () => {
    const emptyProfile = { biography: '', pictureId: null, useGravatar: false, availability: [], matrixId: '', contactDetails: '' }

    it('finds people by name or email in any case, without their secrets', async () => {
      const { browser, user, email } = await createUser({ isAdmin: true, name: `Željka ${randomUUID()}` })
      const expected = { id: user.id, name: user.name, email, isAdmin: true, hasPassword: true, hasGoogle: false, createdAt: user.createdAt.toISOString(), ...emptyProfile, proposals: [] }
      expect(await browser.get(search(email.toUpperCase()))).toEqual({ users: [expected], total: 1, pageSize: 50 })
      expect((await browser.get(search(user.name))).users).toEqual([expected])
    })

    it.each(['%', '_', '\\'])('looks for %s itself', async (character) => {
      const { browser } = await createUser({ isAdmin: true })
      const id = randomUUID()
      await createUser({ name: `${id} a${character}b` })
      await createUser({ name: `${id} axb` })
      expect((await browser.get(search(`${id} a${character}b`))).total).toBe(1)
    })

    it('has pages of 50, newest first, without repeating anyone', async () => {
      const { browser } = await createUser({ isAdmin: true })
      const name = randomUUID()
      await db.insert(users).values(Array.from({ length: 51 }, (_, i) => ({
        name, email: uniqueEmail(), googleId: randomUUID(), createdAt: new Date(Date.UTC(2020, 0, 1, 0, i)),
      })))
      const [first, second] = [await browser.get(search(name)), await browser.get(search(name, 2))]
      expect([first.users.length, second.users.length, first.total]).toEqual([50, 1, 51])
      const dates = [...first.users, ...second.users].map(({ createdAt }) => createdAt)
      expect(dates).toEqual([...new Set(dates)].sort().reverse())
    })

    it('has the profile and proposals of each person, only for this conference', async () => {
      const { browser } = await createUser({ isAdmin: true })
      const { user, email } = await createUser()
      const profile = { ...emptyProfile, biography: '**Bold** <img src=x onerror=alert(1)>', matrixId: '@ana:kset.org', contactDetails: 'Call me' }
      await db.insert(profiles).values({ ...profile, userId: user.id, availability: ['2020-01-01T09:00', allSlots[0]!] })
      const id = randomUUID()
      const content = { userId: user.id, title: 'Containers', track: '', abstract: '', notes: '', additionalSpeaker: '', licences: '', recordingConsent: false, conductConsent: false }
      await db.insert(proposals).values([{ ...content, id, year: conferenceYear }, { ...content, year: conferenceYear - 1 }])
      expect((await browser.get(search(email))).users).toEqual([
        expect.objectContaining({ ...profile, availability: [allSlots[0]], proposals: [{ id, title: 'Containers', state: 'draft' }] }),
      ])

      const response = await browser.request('GET', `/admin/users?${new URLSearchParams({ search: email, user: user.id })}`)
      const html = (await response.text()).replace(/<script[^]*?<\/script>/g, '')
      expect(html).toContain('<strong>Bold</strong>')
      expect(html).toContain('@ana:kset.org')
      expect(html).not.toContain('<img')
    })

    it('rejects an invalid page or search', async () => {
      const { browser } = await createUser({ isAdmin: true })
      await browser.get(search('', 0), 422)
      await browser.get(search('a\0b'), 422)
    })
  })

  describe('the list of proposals', () => {
    const list = (query: Record<string, string | number>) => `/api/admin/proposals?${new URLSearchParams(query as Record<string, string>)}`
    const titles = ({ proposals }: { proposals: { title: string }[] }) => proposals.map(({ title }) => title).sort()
    const proposal = (userId: string, changes = {}) => ({
      userId,
      year: conferenceYear,
      title: 'Containers at scale',
      track: 'talk',
      abstract: 'How we run them.',
      notes: '',
      additionalSpeaker: '',
      licences: 'None',
      recordingConsent: true,
      conductConsent: true,
      ...changes,
    })

    it('has the drafts and submitted proposals of everyone, only for this conference', async () => {
      const { browser } = await createUser({ isAdmin: true })
      const [ana, ivo] = [await createUser(), await createUser({ name: 'Ivo Ivić' })]
      const id = randomUUID()
      const imageId = await ana.browser.uploadId('session-image')
      const submittedAt = new Date()
      await db.insert(proposals).values([
        proposal(ana.user.id, { title: `${id} submitted`, state: 'submitted', submittedAt, imageId, createdAt: new Date(Date.UTC(2020, 0, 2)) }),
        proposal(ivo.user.id, { title: `${id} draft`, createdAt: new Date(Date.UTC(2020, 0, 1)) }),
        proposal(ivo.user.id, { title: `${id} old`, year: conferenceYear - 1 }),
      ])
      const content = { track: 'talk', abstract: 'How we run them.', notes: '', additionalSpeaker: '', licences: 'None', recordingConsent: true, conductConsent: true }
      expect(await browser.get(list({ search: id }))).toEqual({
        proposals: [
          { ...content, id: expect.any(String), title: `${id} submitted`, state: 'submitted', submittedAt: submittedAt.toISOString(), author: { name: 'Ana Anić', email: ana.email }, image: { id: imageId, name: 'file.png' }, reviewMaterial: null },
          { ...content, id: expect.any(String), title: `${id} draft`, state: 'draft', submittedAt: null, author: { name: 'Ivo Ivić', email: ivo.email }, image: null, reviewMaterial: null },
        ],
        total: 2,
        counts: { draft: 1, submitted: 1 },
        pageSize: 50,
      })
    })

    it('finds proposals by title, name or email in any case', async () => {
      const { browser } = await createUser({ isAdmin: true })
      const { user, email } = await createUser({ name: `Željka ${randomUUID()}` })
      const title = `Title ${randomUUID()}`
      await db.insert(proposals).values(proposal(user.id, { title }))
      for (const search of [title, user.name, email]) {
        expect(titles(await browser.get(list({ search: search.toUpperCase() })))).toEqual([title])
      }
    })

    it.each(['%', '_', '\\'])('looks for %s itself', async (character) => {
      const { browser, user } = await createUser({ isAdmin: true })
      const id = randomUUID()
      await db.insert(proposals).values([proposal(user.id, { title: `${id} a${character}b` }), proposal(user.id, { title: `${id} axb` })])
      expect((await browser.get(list({ search: `${id} a${character}b` }))).total).toBe(1)
    })

    it('can show only one state', async () => {
      const { browser, user } = await createUser({ isAdmin: true })
      const id = randomUUID()
      await db.insert(proposals).values([
        proposal(user.id, { title: `${id} draft` }),
        proposal(user.id, { title: `${id} submitted`, state: 'submitted', submittedAt: new Date() }),
      ])
      for (const state of ['draft', 'submitted']) {
        const answer = await browser.get(list({ search: id, state }))
        expect([titles(answer), answer.total, answer.counts]).toEqual([[`${id} ${state}`], 1, { draft: 1, submitted: 1 }])
      }
    })

    it('has pages of 50, without repeating any', async () => {
      const { browser, user } = await createUser({ isAdmin: true })
      const search = randomUUID()
      const createdAt = new Date()
      await db.insert(proposals).values(Array.from({ length: 51 }, (_, i) => proposal(user.id, { title: `${search} ${i}`, createdAt })))
      const [first, second] = [await browser.get(list({ search })), await browser.get(list({ search, page: 2 }))]
      expect([first.proposals.length, second.proposals.length, first.total]).toEqual([50, 1, 51])
      expect(new Set([...titles(first), ...titles(second)]).size).toBe(51)
    })

    it('opens the first proposal, or the one in the link', async () => {
      const { browser, user } = await createUser({ isAdmin: true })
      const search = randomUUID()
      const [first, second] = [randomUUID(), randomUUID()]
      await db.insert(proposals).values([
        proposal(user.id, { id: first, title: `${search} a`, abstract: 'First abstract', createdAt: new Date(Date.UTC(2020, 0, 2)) }),
        proposal(user.id, { id: second, title: `${search} b`, abstract: 'Second abstract', createdAt: new Date(Date.UTC(2020, 0, 1)) }),
      ])
      const open = async (query: Record<string, string>) => {
        const response = await browser.request('GET', `/admin/proposals?${new URLSearchParams({ search, ...query })}`)
        return (await response.text()).replace(/<script[^]*?<\/script>/g, '')
      }
      expect(await open({})).toContain('First abstract')
      const html = await open({ proposal: second })
      expect(html).toContain('Second abstract')
      expect(html).not.toContain('First abstract')
      expect(await open({ proposal: randomUUID() })).toContain('This proposal is not in this list.')
    })

    it('can show only the proposals of one user, as the links on the page of that user do', async () => {
      const { browser } = await createUser({ isAdmin: true })
      const [{ user, email }, other] = [await createUser(), await createUser()]
      const [id, title] = [randomUUID(), randomUUID()]
      await db.insert(proposals).values([proposal(user.id, { id, title }), proposal(other.user.id, { title: `${title} of ${email}` })])
      expect(titles(await browser.get(list({ user: user.id })))).toEqual([title])
      expect(titles(await browser.get(list({ user: user.id, state: 'submitted' })))).toEqual([])
      const response = await browser.request('GET', `/admin/users?${new URLSearchParams({ search: email })}`)
      expect((await response.text()).replaceAll('&amp;', '&')).toContain(`href="/admin/proposals?user=${user.id}&proposal=${id}"`)
    })

    it.each([{ page: 0 }, { state: 'accepted' }, { state: '' }, { user: 'ana' }, { search: 'a\0b' }, { search: 'a'.repeat(101) }])('rejects the invalid query %j', async (query) => {
      const { browser } = await createUser({ isAdmin: true })
      await browser.get(list(query as Record<string, string | number>), 422)
    })

    it('is a page that works without JavaScript and escapes the text of speakers', async () => {
      const { browser, user } = await createUser({ isAdmin: true })
      const title = `<b>${randomUUID()}</b>`
      await db.insert(proposals).values(proposal(user.id, { title, track: '', abstract: '**Bold** <img src=x onerror=alert(1)> [link](javascript:alert(1))' }))
      const response = await browser.request('GET', `/admin/proposals?${new URLSearchParams({ search: title, state: 'draft' })}`)
      const html = (await response.text()).replace(/<script[^]*?<\/script>/g, '')
      expect(response.status).toBe(200)
      expect(html).toContain('<strong>Bold</strong>')
      expect(html).toContain('Not chosen')
      expect(html).toMatch(/<input type="hidden" name="state" value="draft"/)
      expect(html).not.toMatch(/<b>|<img|href="javascript:/)
    })
  })
})

describe('requests from other sites', () => {
  it.each(['cross-site', 'same-site', 'none'])('refuses to change anything for %s', async (site) => {
    const { browser } = await createUser()
    const response = await browser.request('PATCH', '/api/profile', { body: { name: 'Changed' }, headers: { 'sec-fetch-site': site } })
    expect(response.status).toBe(403)
    expect(await browser.get('/api/account')).toMatchObject({ name: 'Ana Anić' })
  })

  it('accepts its own pages', async () => {
    const { browser } = await createUser()
    const response = await browser.request('PATCH', '/api/profile', { body: { name: 'Changed' }, headers: { 'sec-fetch-site': 'same-origin' } })
    expect(response.status).toBe(200)
  })
})

describe('rate limits', () => {
  it('stops guessing a password from one address, but not its owner elsewhere', async () => {
    const { email } = await createUser()
    const attacker = new Client()
    for (let i = 0; i < 10; i++) await attacker.login(email, 'wrong password', 401)
    const response = await attacker.request('POST', '/api/auth/login', { body: { email, password: 'wrong password' } })
    expect(response.status).toBe(429)
    expect(Number(response.headers.get('retry-after'))).toBeGreaterThan(0)
    await new Client().login(email)
  })

  it('starts again after a successful login', async () => {
    const { email } = await createUser()
    const browser = new Client()
    for (let i = 0; i < 9; i++) await browser.login(email, 'wrong password', 401)
    await browser.login(email)
    await browser.login(email, 'wrong password', 401)
  })

  it('cannot be avoided with a forged address', async () => {
    const email = uniqueEmail()
    const { ip } = new Client()
    const login = (i: number) => new Client(`1.2.3.${i}, ${ip}`).request('POST', '/api/auth/login', { body: { email, password: 'x' } })
    for (let i = 0; i < 10; i++) expect((await login(i)).status).toBe(401)
    expect((await login(10)).status).toBe(429)
  })

  it('counts a whole IPv6 network as one address', async () => {
    const email = uniqueEmail()
    const network = `2001:db8:${Math.floor(Math.random() * 0xFFFF).toString(16)}:1`
    const login = (i: number) => new Client(`${network}::${i + 1}`).request('POST', '/api/auth/login', { body: { email, password: 'x' } })
    for (let i = 0; i < 10; i++) expect((await login(i)).status).toBe(401)
    expect((await login(10)).status).toBe(429)
  })
})

it('refuses a form that is too large', async () => {
  await new Client().post('/api/auth/login', { email: uniqueEmail(), password: 'a'.repeat(20_000) }, 413)
})
