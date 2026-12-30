import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RequestEvent } from 'nuxt/server'
import { mattermostText, notifyProposalSubmitted, notifyUserCreated } from '../../server/utils/mattermost'
import { conference } from '../../shared/utils/conference'

const config = vi.hoisted(() => ({ mattermost: { webhookUrl: '' } }))
vi.mock('nuxt/server', () => ({ useRuntimeConfig: () => config }))

const realFetch = globalThis.fetch
const WEBHOOK_URL = 'https://mattermost.test/hooks/secret'
const visible = (text: string) => text.replaceAll('\u200B', '·')

describe('mattermostText', () => {
  it('puts everything on one line', () => {
    expect(mattermostText(' Ana\r\n\r\n# Anić\u2028\t\u0085x ')).toBe('Ana \\# Anić x')
  })

  it('escapes Markdown', () => {
    expect(mattermostText('**a** _b_ `c` ~~d~~ | \\')).toBe('\\*\\*a\\*\\* \\_b\\_ \\`c\\` \\~\\~d\\~\\~ \\| \\\\')
    expect(visible(mattermostText('![x](https://evil.test)'))).toBe('\\!\\[x\\]\\(https:·//evil\\.test\\)')
    expect(mattermostText('www.evil.test')).toBe('www\\.evil\\.test')
  })

  it.each([
    ['@channel', '@·channel'],
    ['hi @all, @here', 'hi @·all, @·here'],
    ['@@channel', '@·@·channel'],
    ['\\@channel', '\\\\@·channel'],
    ['&#64;channel', '&·\\#64;channel'],
    ['<!channel>', '<·\\!channel>'],
    ['<@ana>', '<·@·ana>'],
  ])('neutralises the mention in %s', (text, expected) => {
    expect(visible(mattermostText(text))).toBe(expected)
  })

  it('leaves ordinary text alone', () => {
    expect(mattermostText('Ana-Marija Šarić, 100% "O\'Neil"')).toBe('Ana-Marija Šarić, 100% "O\'Neil"')
  })
})

describe('notifications', () => {
  const event = {} as RequestEvent
  const fetchMock = vi.fn<typeof fetch>()
  const logError = vi.spyOn(console, 'error')
  const sentCard = () => (JSON.parse(fetchMock.mock.calls[0]![1]!.body as string) as { attachments: [{ text?: string, fields: { title: string, value: string }[] }] }).attachments[0]

  beforeEach(() => {
    config.mattermost.webhookUrl = WEBHOOK_URL
    fetchMock.mockReset().mockResolvedValue(new Response('ok'))
    logError.mockReset().mockImplementation(() => {})
    vi.stubGlobal('fetch', fetchMock)
    vi.stubGlobal('appOrigin', () => 'https://dors.test')
    vi.stubGlobal('conference', conference)
  })
  afterEach(() => vi.unstubAllGlobals())

  it('does nothing in production when the URL is empty', async () => {
    config.mattermost.webhookUrl = ''
    notifyUserCreated(event, 'Ana Anić', 'email')
    await new Promise(done => setTimeout(done))
    expect(fetchMock).not.toHaveBeenCalled()
    expect(logError).not.toHaveBeenCalled()
  })

  it('never sends an email that is used as a name', () => {
    notifyUserCreated(event, 'ana@example.com', 'Google')
    expect(sentCard().fields[0]).toMatchObject({ title: 'Name', value: '(no name)' })

    fetchMock.mockClear()
    notifyProposalSubmitted(event, { title: 'Containers', track: 'talk', author: 'ana@example.com' })
    expect(sentCard()).toMatchObject({ text: '#### Containers', fields: [{ value: 'Talk' }, { title: 'Author', value: '(no name)' }] })
  })

  it.each([
    ['Ana <ana@example.com>', 'Ana'],
    ['ana@example.com Anić', 'Anić'],
    ['Ana (ana@example.com) Anić', 'Ana Anić'],
    [' <ana@example.com> ', '(no name)'],
  ])('removes the email from the name %s', (name, expected) => {
    notifyUserCreated(event, name, 'email')
    expect(sentCard().fields[0]).toMatchObject({ title: 'Name', value: expected })
  })

  it.each([
    ['a failed request', new TypeError(`Failed to parse URL from ${WEBHOOK_URL}`)],
    ['a timeout', new DOMException(WEBHOOK_URL, 'TimeoutError')],
  ])('logs %s without the URL', async (_, error) => {
    fetchMock.mockRejectedValue(error)
    notifyUserCreated(event, 'Ana Anić', 'email')
    await vi.waitFor(() => expect(logError).toHaveBeenCalledOnce())
    expect(logError.mock.calls[0]).toEqual(['Mattermost message was not sent:', error.name])
  })

  it('logs a rejected message without the URL', async () => {
    fetchMock.mockResolvedValue(new Response('no', { status: 500 }))
    notifyUserCreated(event, 'Ana Anić', 'email')
    await vi.waitFor(() => expect(logError).toHaveBeenCalledOnce())
    expect(logError.mock.calls[0]).toEqual(['Mattermost did not accept the message:', 500])
  })

  it('logs a redirect instead of following it', async () => {
    const requests: string[] = []
    const server = createServer((request, response) => {
      requests.push(`${request.method} ${request.url}`)
      if (request.url === '/old') response.writeHead(301, { location: '/new' }).end()
      else response.end('ok')
    })
    await new Promise<void>(done => server.listen(0, '127.0.0.1', done))
    try {
      vi.stubGlobal('fetch', realFetch)
      config.mattermost.webhookUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/old`
      notifyUserCreated(event, 'Ana Anić', 'email')
      await vi.waitFor(() => expect(logError).toHaveBeenCalledOnce())
      expect(logError.mock.calls[0]).toEqual(['Mattermost did not accept the message:', 301])
      expect(requests).toEqual(['POST /old'])
    }
    finally {
      server.close()
      server.closeAllConnections()
    }
  })
})
