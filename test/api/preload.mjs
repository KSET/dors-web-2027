// Loaded into the tested server before its own code. No request may leave the machine:
// Brevo and Google get fake answers, and everything else fails.
import { appendFileSync } from 'node:fs'

globalThis.fetch = async (input, init) => {
  const request = new Request(input, init)
  const { host, pathname } = new URL(request.url)

  if (host === 'api.brevo.com') {
    const { to, subject, textContent } = await request.json()
    const email = to[0].email
    if (email.startsWith('undeliverable')) return Response.json({ code: 'invalid_parameter' }, { status: 400 })
    appendFileSync(process.env.TEST_MAILBOX, `${JSON.stringify({ to: email, subject, text: textContent })}\n`)
    return Response.json({ messageId: 'test' }, { status: 201 })
  }
  // The tests put the wanted Google profile in the code, and it comes back as the token.
  if (host === 'oauth2.googleapis.com' && pathname === '/token') {
    const text = await request.text()
    const code = text.startsWith('{') ? JSON.parse(text).code : new URLSearchParams(text).get('code')
    return Response.json({ access_token: code, token_type: 'Bearer' })
  }
  if (host === 'www.googleapis.com' && pathname === '/oauth2/v3/userinfo') {
    const token = request.headers.get('authorization').replace('Bearer ', '')
    return Response.json(JSON.parse(Buffer.from(token, 'base64url').toString()))
  }
  throw new Error(`Blocked request to ${host} in tests`)
}
