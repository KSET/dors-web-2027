import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { AdminBrowser } from '#components'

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
