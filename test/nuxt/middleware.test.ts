import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { RouteMiddleware } from '#app'
import auth from '~/middleware/auth'
import guest from '~/middleware/guest'
import notProposing from '~/middleware/not-proposing'
import proposalAccount from '~/middleware/proposal-account'
import proposing from '~/middleware/proposing'
import { failure, fakeApi, logIn } from './helpers'

const { navigateTo } = vi.hoisted(() => ({ navigateTo: vi.fn((path: string) => path) }))
mockNuxtImport('navigateTo', () => navigateTo)

async function run(middleware: RouteMiddleware) {
  const route = useRoute()
  return await useNuxtApp().runWithContext(() => middleware(route, route))
}

beforeEach(() => {
  useProposing().value = null
})

describe('for visitors', () => {
  it.each([
    ['auth', auth, '/login'],
    ['proposal-account', proposalAccount, '/open-call/account'],
    ['guest', guest, undefined],
    ['proposing', proposing, undefined],
  ])('%s', async (_, middleware, path) => {
    expect(await run(middleware)).toBe(path)
  })
})

describe('for logged-in people', () => {
  it.each([
    ['auth', auth, undefined],
    ['proposal-account', proposalAccount, undefined],
    ['guest', guest, '/account'],
    ['proposing', proposing, '/open-call/profile'],
  ])('%s', async (_, middleware, path) => {
    logIn()
    expect(await run(middleware)).toBe(path)
  })
})

it('remembers that someone logs in to finish a proposal, until they open the general login', async () => {
  await run(proposing)
  expect(useProposing().value).toBe(true)
  await run(notProposing)
  expect(useProposing().value).toBeFalsy()
})

it('does not send people to login when the session could not be checked', async () => {
  fakeApi({ 'GET /api/_auth/session': () => failure(503) })
  await useUserSession().fetch()
  await expect(run(auth)).rejects.toMatchObject({ status: 503 })
})
