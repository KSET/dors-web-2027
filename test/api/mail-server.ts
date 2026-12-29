import { appendFile } from 'node:fs/promises'
import type { AddressInfo } from 'node:net'
import { simpleParser } from 'mailparser'
import { SMTPServer } from 'smtp-server'

export const SMTP_LOGIN = 'test-login'
export const SMTP_KEY = 'test-key'

export async function startMailServer(mailbox: string) {
  const server = new SMTPServer({
    disabledCommands: ['STARTTLS'],
    allowInsecureAuth: true,
    onAuth({ username, password }, _session, done) {
      if (username === SMTP_LOGIN && password === SMTP_KEY) done(null, { user: username })
      else done(new Error('Wrong login'))
    },
    onRcptTo({ address }, _session, done) {
      done(address.startsWith('undeliverable') ? new Error('Undeliverable') : null)
    },
    onData(stream, session, done) {
      simpleParser(stream)
        .then(({ subject, text, html }) => appendFile(mailbox, session.envelope.rcptTo
          .map(({ address }) => `${JSON.stringify({ to: address, subject, text, html })}\n`).join('')))
        .then(() => done(), done)
    },
  })
  // A dropped connection must not end the test run.
  server.on('error', () => {})
  await new Promise<void>(done => server.listen(0, '127.0.0.1', done))
  const { port } = server.server.address() as AddressInfo
  return { port, close: () => new Promise<void>(done => server.close(() => done())) }
}
