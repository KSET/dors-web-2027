import { randomBytes, randomUUID, createHash } from 'node:crypto'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { request as httpRequest, type IncomingMessage } from 'node:http'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { afterAll, expect, inject } from 'vitest'
import { users } from '../../server/database/schema'

const client = postgres(inject('databaseUrl'), { max: 2 })
export const db = drizzle(client)
afterAll(() => client.end())

export const PASSWORD = 'correct horse battery'

export const uniqueEmail = (name = 'user') => `${name}-${randomUUID()}@example.com`

// Rate limits count per address, so every client gets its own.
const uniqueIp = () => `10.${[...randomBytes(3)].join('.')}`

interface RequestOptions {
  body?: unknown
  raw?: BodyInit
  headers?: Record<string, string>
}

export class Client {
  readonly cookies = new Map<string, string>()
  constructor(readonly ip = uniqueIp()) {}

  private headers() {
    return {
      'x-forwarded-for': this.ip,
      'cookie': [...this.cookies].map(([name, value]) => `${name}=${value}`).join('; '),
    }
  }

  async request(method: string, path: string, { body, raw, headers }: RequestOptions = {}) {
    const response = await fetch(inject('baseUrl') + path, {
      method,
      redirect: 'manual',
      headers: {
        ...this.headers(),
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        ...headers,
      },
      body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
    })
    for (const cookie of response.headers.getSetCookie()) {
      const [, name, value] = /^([^=]+)=([^;]*)/.exec(cookie)!
      if (value) this.cookies.set(name!, value)
      else this.cookies.delete(name!)
    }
    return response
  }

  async json(status: number, method: string, path: string, options?: RequestOptions): Promise<any> {
    const response = await this.request(method, path, options)
    const text = await response.text()
    expect(response.status, `${method} ${path}: ${text}`).toBe(status)
    return JSON.parse(text)
  }

  get = (path: string, status = 200) => this.json(status, 'GET', path)
  post = (path: string, body: unknown, status = 200) => this.json(status, 'POST', path, { body })
  put = (path: string, body: unknown, status = 200) => this.json(status, 'PUT', path, { body })
  patch = (path: string, body: unknown, status = 200) => this.json(status, 'PATCH', path, { body })

  login = (email: string, password = PASSWORD, status = 200) => this.post('/api/auth/login', { email, password }, status)

  async isLoggedIn() {
    const { status } = await this.request('GET', '/api/account')
    expect([200, 401]).toContain(status)
    return status === 200
  }

  upload(kind: string, content: BodyInit, name = 'file.png') {
    return this.request('POST', `/api/uploads?kind=${kind}`, { raw: content, headers: { 'x-file-name': encodeURIComponent(name) } })
  }

  // Sends only the headers. The server refuses large files before it reads them and closes the connection,
  // so with fetch, which is still sending the file, the answer can get lost.
  async announceUpload(kind: string, size: number) {
    const request = httpRequest(`${inject('baseUrl')}/api/uploads?kind=${kind}`, {
      method: 'POST',
      headers: { ...this.headers(), 'x-file-name': 'file.png', 'content-length': size },
      signal: AbortSignal.timeout(10_000),
    })
    request.flushHeaders()
    const [response] = await once(request, 'response') as [IncomingMessage]
    // The file never follows, so closing the connection here is not a failure.
    request.on('error', () => {})
    request.destroy()
    return response.statusCode
  }

  async uploadId(kind: string, content: BodyInit = PNG) {
    const response = await this.upload(kind, content)
    expect(response.status).toBe(200)
    return (await response.json() as { id: string }).id
  }
}

export const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex')

export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')
export const createToken = () => randomBytes(32).toString('hex')
export const inOneHour = () => new Date(Date.now() + 60 * 60 * 1000)
export const oneSecondAgo = () => new Date(Date.now() - 1000)

export async function mailsTo(email: string) {
  const lines = (await readFile(inject('mailbox'), 'utf8')).split('\n').filter(Boolean)
  return lines.map(line => JSON.parse(line) as { to: string, subject: string, text: string, html: string }).filter(({ to }) => to === email)
}

export async function messagesWith(text: string) {
  const lines = (await readFile(inject('channel'), 'utf8')).split('\n').filter(Boolean)
  return lines.filter(line => line.includes(text)).map(line => (JSON.parse(line) as { attachments: [Record<string, unknown>] }).attachments[0])
}

export function tokenFrom(mail: { text: string } | undefined) {
  const token = /https:\/\/dors\.test\/\S+\?token=([0-9a-f]{64})/.exec(mail?.text ?? '')?.[1]
  expect(token, 'link in the email').toBeDefined()
  return token!
}

// Registers through the API, so the password hash is a real one.
export async function createUser({ email = uniqueEmail(), name = 'Ana Anić', isAdmin = false } = {}) {
  const browser = new Client()
  await browser.post('/api/auth/register', { name, email, password: PASSWORD, passwordRepeat: PASSWORD })
  const token = tokenFrom((await mailsTo(email)).at(-1))
  await browser.post('/api/auth/confirm', { token, password: PASSWORD })
  const [user] = await db.update(users).set({ isAdmin }).where(eq(users.email, email)).returning()
  return { browser, user: user!, email }
}

export async function findUser(email: string) {
  const [user] = await db.select().from(users).where(eq(users.email, email))
  return user
}
