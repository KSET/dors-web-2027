// Loaded into the tested server before its own code. No request may leave the machine:
// Google gets fake answers, and everything else fails. Emails go to the server in mail-server.ts.
const realFetch = globalThis.fetch
globalThis.fetch = async (input, init) => {
  const request = new Request(input, init)
  const { host, pathname } = new URL(request.url)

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
  if (request.url === process.env.NUXT_MATTERMOST_WEBHOOK_URL) return realFetch(request)
  throw new Error(`Blocked request to ${host} in tests`)
}
