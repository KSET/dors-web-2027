import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { users } from '../../server/database/schema'
import { Client, createUser, db, uniqueEmail } from './helpers'

describe('admin pages', () => {
  const search = (text: string, page = 1) => `/api/admin/users?search=${encodeURIComponent(text)}&page=${page}`

  describe('access', () => {
    it('is only for admins', async () => {
      await new Client().get('/api/admin/users', 401)
      await (await createUser()).browser.get('/api/admin/users', 403)
      await (await createUser({ isAdmin: true })).browser.get('/api/admin/users')
    })

    it('ends as soon as it is taken away', async () => {
      const { browser, user } = await createUser({ isAdmin: true })
      await db.update(users).set({ isAdmin: false }).where(eq(users.id, user.id))
      await browser.get('/api/admin/users', 403)
    })
  })

  describe('the list of users', () => {
    it('finds people by name or email in any case, without their secrets', async () => {
      const { browser, user, email } = await createUser({ isAdmin: true, name: `Željka ${randomUUID()}` })
      const expected = { id: user.id, name: user.name, email, isAdmin: true, hasPassword: true, hasGoogle: false, createdAt: user.createdAt.toISOString() }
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

    it('rejects an invalid page or search', async () => {
      const { browser } = await createUser({ isAdmin: true })
      await browser.get(search('', 0), 422)
      await browser.get(search('a\0b'), 422)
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
