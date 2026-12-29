import { beforeEach, vi } from 'vitest'

interface Call { method: string, path: string, body: unknown }
type Answer = (call: Call) => unknown

const USER = { id: '6f0c2f4e-7a52-4a6a-9d0f-0d8a4b0f3c11', name: 'Ana Anić', sessionVersion: 0 }

let answers: Record<string, Answer> = {}
let calls: Call[] = []
const realFetch = globalThis.fetch

async function fakeFetch(input: RequestInfo | URL, init?: RequestInit) {
  const path = String(input instanceof Request ? input.url : input)
  if (!path.startsWith('/api/')) return realFetch(input, init)
  const body = init?.body as string | undefined
  const call = { method: init?.method ?? 'GET', path, body: body ? JSON.parse(body) as unknown : undefined }
  calls.push(call)
  const answer = answers[`${call.method} ${path}`]
  if (!answer) return failure(404)
  const result = await answer(call)
  return result instanceof Response ? result : Response.json(result)
}

export function fakeApi(added: Record<string, Answer>) {
  Object.assign(answers, added)
}

export const apiCalls = () => calls.filter(({ path }) => !path.startsWith('/api/_auth'))

export const failure = (status: number, data?: { message?: string, fields?: Record<string, string> }) =>
  Response.json({ status, message: data?.message ?? 'Error', data }, { status })

export function logIn(user: typeof USER | null = USER) {
  const session = user ? { id: 'session', user } : { id: 'session' }
  fakeApi({ 'GET /api/_auth/session': () => session, 'DELETE /api/_auth/session': () => ({}) })
  useUserSession().session.value = session as never
  return user
}


beforeEach(() => {
  vi.stubGlobal('fetch', fakeFetch)
  answers = {}
  calls = []
  localStorage.clear()
  clearNuxtState()
  logIn(null)
})
