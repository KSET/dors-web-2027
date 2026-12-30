import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminBrowser } from '#components'
import UsersPage from '~/pages/admin/users.vue'
import { apiCalls, failure, fakeApi, logIn } from './helpers'

const { navigateTo, showError } = vi.hoisted(() => ({ navigateTo: vi.fn(), showError: vi.fn() }))
mockNuxtImport('navigateTo', () => navigateTo)
mockNuxtImport('showError', () => showError)

describe('AdminBrowser', () => {
  const items = [{ id: 'a' }, { id: 'b' }]
  const mountBrowser = (props = {}) => mountSuspended(AdminBrowser as never, {
    props: { noun: 'proposal', items, loading: false, failed: false, title: ({ id }: { id: string }) => id, link: (id = '') => `/?proposal=${id}`, ...props } as never,
    slots: { message: () => 'Message', reader: () => 'Text' },
    attachTo: document.body,
  })

  it.each([
    ['an open item', { openId: 'b' }, true],
    ['an item that is not in the list', { openId: 'c' }, true],
    ['the first load', { openId: 'b', items: undefined, loading: true }, false],
    ['a failed load', { openId: 'b', items: undefined, failed: true }, false],
    ['no open item', {}, false],
  ])('knows if there is something to read: %s', async (_, props, reading) => {
    const browser = await mountBrowser(props)
    expect(browser.get('.browser').classes('reading')).toBe(reading)
  })

  it('has no usable links to old items while others load', async () => {
    const browser = await mountBrowser({ loading: true })
    expect((browser.get('.list').element as HTMLElement).inert).toBe(true)
    expect((browser.get('.steps').element as HTMLElement).inert).toBe(true)
    await browser.setProps({ loading: false } as never)
    expect((browser.get('.list').element as HTMLElement).inert).toBe(false)
  })

  it('goes back to the top of the list when other items arrive', async () => {
    const browser = await mountBrowser()
    const list = browser.get('.list').element
    list.scrollTop = 500
    await browser.setProps({ items: [{ id: 'c' }] } as never)
    await flushPromises()
    expect(list.scrollTop).toBe(0)
  })
})

describe('admin access on the Users page', () => {
  const person = (id: string, name: string) => ({
    id, name, email: `${id}@example.com`, isAdmin: false, createdAt: '2026-12-01T10:00:00.000Z', hasPassword: true, hasGoogle: false,
    biography: '', pictureId: null, useGravatar: false, availability: [], matrixId: '', contactDetails: '', proposals: [],
  })
  const grantPath = '/api/admin/users/ana/make-admin'
  let users: ReturnType<typeof person>[]
  let page: VueWrapper
  const works = { [`POST ${grantPath}`]: () => {
    users = users.map(user => user.id === 'ana' ? { ...user, isAdmin: true } : user)
    return { ok: true }
  } }

  const grants = () => apiCalls().filter(({ method }) => method !== 'GET')
  const button = (text: string) => page.findAll('.reader button').find(button => button.text() === text)
  const click = (text: string) => button(text)!.trigger('click')
  const confirmation = () => page.find('.reader [role="group"]')
  const messageOf = (role: string) => page.get(`.admin-access [role="${role}"]`).text()

  async function openPerson(id: string) {
    await useRouter().push(`/admin/users?user=${id}`)
    await vi.waitFor(() => expect(page.get('.reader h2').text()).toBe(users.find(user => user.id === id)!.name))
  }

  beforeEach(async () => {
    navigateTo.mockReset()
    showError.mockReset()
    clearNuxtData()
    logIn()
    users = [person('ana', 'Ana Anić'), person('ivo', 'Ivo Ivić')]
    fakeApi({
      'GET /api/admin/users?search&page=1': () => ({ users, total: users.length, pageSize: 50 }),
      ...works,
    })
    page = await mountSuspended(UsersPage, { route: '/admin/users?user=ana', attachTo: document.body })
    await vi.waitFor(() => expect(button('Make admin')).toBeDefined())
  })
  afterEach(() => page.unmount())

  it('asks first, and sends nothing after cancelling', async () => {
    await click('Make admin')
    await flushPromises()
    expect(confirmation().text()).toMatch(/Make Ana Anić an admin\?.*ana@example\.com/)
    expect(confirmation().element.contains(document.activeElement)).toBe(true)
    await click('Cancel')
    await flushPromises()
    expect(confirmation().exists()).toBe(false)
    expect(document.activeElement).toBe(button('Make admin')!.element)
    expect(grants()).toEqual([])
  })

  it('shows the person as an admin, and sends a double click only once', async () => {
    await click('Make admin')
    const confirm = button('Make admin')!
    await Promise.all([confirm.trigger('click'), confirm.trigger('click')])
    await vi.waitFor(() => expect(messageOf('status')).toBe('Ana Anić is now an admin.'))
    expect(grants()).toEqual([{ method: 'POST', path: grantPath, body: undefined }])
    expect(page.get('.facts').text()).toContain('AccessAdmin')
    expect(page.get('[data-id="ana"] .tag').text()).toBe('Admin')
    expect(button('Make admin')).toBeUndefined()
    expect(button('Remove admin')).toBeDefined()

    await openPerson('ivo')
    expect(messageOf('status')).toBe('Not an admin.')
  })

  it('shows an error, and can try again', async () => {
    fakeApi({ [`POST ${grantPath}`]: () => failure(500) })
    await click('Make admin')
    await click('Make admin')
    await vi.waitFor(() => expect(messageOf('alert')).toBe('Something went wrong. Try again in a few minutes.'))
    expect(page.get('.facts').text()).not.toContain('Access')

    fakeApi(works)
    await click('Make admin')
    await vi.waitFor(() => expect(messageOf('status')).toBe('Ana Anić is now an admin.'))
    expect(page.find('.admin-access [role="alert"]').exists()).toBe(false)
  })

  it('does not keep the confirmation or an error for another person', async () => {
    fakeApi({ [`POST ${grantPath}`]: () => failure(500) })
    await click('Make admin')
    await click('Make admin')
    await vi.waitFor(() => expect(messageOf('alert')).not.toBe(''))
    for (const id of ['ivo', 'ana']) {
      await openPerson(id)
      expect(confirmation().exists()).toBe(false)
      expect(page.find('.admin-access [role="alert"]').exists()).toBe(false)
      expect(button('Make admin')).toBeDefined()
    }
  })

  it('removes an admin after asking', async () => {
    const removePath = '/api/admin/users/ana/remove-admin'
    await click('Make admin')
    await click('Make admin')
    await vi.waitFor(() => expect(button('Remove admin')).toBeDefined())
    fakeApi({ [`POST ${removePath}`]: () => {
      users = users.map(user => ({ ...user, isAdmin: false }))
      return { ok: true }
    } })
    await click('Remove admin')
    expect(confirmation().text()).toMatch(/Remove Ana Anić as an admin\?.*ana@example\.com/)
    expect(grants()).toHaveLength(1)
    await click('Remove admin')
    await vi.waitFor(() => expect(messageOf('status')).toBe('Ana Anić is no longer an admin.'))
    expect(grants().at(-1)).toEqual({ method: 'POST', path: removePath, body: undefined })
    expect(page.get('.facts').text()).not.toContain('Access')
    expect(button('Make admin')).toBeDefined()
  })

  it('keeps the same person open when someone newer has registered', async () => {
    await useRouter().push('/admin/users')
    users = [person('new', 'New Person'), ...users]
    await click('Make admin')
    await click('Make admin')
    await vi.waitFor(() => expect(messageOf('status')).toBe('Ana Anić is now an admin.'))
    expect(page.get('.reader h2').text()).toBe('Ana Anić')
  })

  it('shows that the change was saved even when the list cannot be loaded any more', async () => {
    fakeApi({ 'GET /api/admin/users?search&page=1': () => failure(503) })
    await click('Make admin')
    await click('Make admin')
    await vi.waitFor(() => expect(messageOf('status')).toBe('Ana Anić is now an admin.'))
    expect(page.get('[data-id="ana"] .tag').text()).toBe('Admin')
  })

  it('shows an error that arrives after another person was opened', async () => {
    let fail = () => {}
    fakeApi({ [`POST ${grantPath}`]: () => new Promise((done) => {
      fail = () => done(failure(503))
    }) })
    await click('Make admin')
    await click('Make admin')
    await vi.waitFor(() => expect(grants()).toHaveLength(1))
    await openPerson('ivo')
    expect(page.get('.notice').text()).toBe('')
    fail()
    await vi.waitFor(() => expect(page.get('.notice').text()).toBe('Ana Anić could not be made an admin. Something went wrong. Try again in a few minutes.'))
    expect(messageOf('status')).toBe('Not an admin.')
  })

  it('has no button for your own access', async () => {
    users = [...users, { ...person(useUserSession().user.value!.id, 'Me'), isAdmin: true }]
    await refreshNuxtData('admin-users')
    await openPerson(useUserSession().user.value!.id)
    expect(messageOf('status')).toBe('You cannot remove your own admin access.')
    expect(page.findAll('.admin-access button')).toEqual([])
  })

  it.each([
    [401, () => expect(navigateTo).toHaveBeenCalledWith('/login')],
    [403, () => expect(showError).toHaveBeenCalledWith({ status: 403, statusText: 'Forbidden' })],
  ])('handles the lost access of the admin: %i', async (status, handled) => {
    fakeApi({ [`POST ${grantPath}`]: () => failure(status) })
    await click('Make admin')
    await click('Make admin')
    await vi.waitFor(handled)
  })
})
