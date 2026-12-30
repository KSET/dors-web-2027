import { appendFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { text } from 'node:stream/consumers'

const WEBHOOK_PATH = '/hooks/test-secret'

export async function startMattermostServer(channel: string) {
  const server = createServer(async (request, response) => {
    if (request.method !== 'POST' || request.url !== WEBHOOK_PATH || request.headers['content-type'] !== 'application/json') {
      response.writeHead(400).end()
      return
    }
    const body = await text(request)
    await appendFile(channel, `${body}\n`)
    if (body.includes('Unanswered')) return
    response.writeHead(body.includes('Rejected') ? 500 : 200).end('ok')
  })
  await new Promise<void>(done => server.listen(0, '127.0.0.1', done))
  const { port } = server.address() as AddressInfo
  return {
    webhookUrl: `http://127.0.0.1:${port}${WEBHOOK_PATH}`,
    close: () => new Promise<void>((done) => {
      server.close(() => done())
      server.closeAllConnections()
    }),
  }
}
