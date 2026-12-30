import { useRuntimeConfig, type RequestEvent } from 'nuxt/server'

const TIMEOUT_MS = 5_000
const ZERO_WIDTH_SPACE = '\u200B'

export function mattermostText(text: string) {
  return text
    .replace(/[\s\p{Cc}]+/gu, ' ')
    .trim()
    .replace(/[\\`*_[\]()#|~!.]/g, '\\$&')
    .replace(/[@&<:]/g, `$&${ZERO_WIDTH_SPACE}`)
}

const withoutEmails = (text: string) => text.replace(/\S+/g, word => /[^@]@[^@]/.test(word) ? '' : word)
const displayName = (name: string) => mattermostText(withoutEmails(name)) || '(no name)'

interface Card {
  heading: string
  color: string
  path: string
  text?: string
  fields: Record<string, string>
}

export function notifyUserCreated(event: RequestEvent, name: string, method: 'email' | 'Google') {
  notify(event, {
    heading: '👤 New user',
    color: '#6cb2ff',
    path: '/admin/users',
    fields: { 'Name': displayName(name), 'Signed up with': method === 'email' ? 'Email' : method },
  })
}

export function notifyProposalSubmitted(event: RequestEvent, proposal: { title: string, track: string, author: string }) {
  const track = conference.tracks.find(({ id }) => id === proposal.track)?.name ?? proposal.track
  notify(event, {
    heading: '🎤 New proposal',
    color: '#0074ef',
    path: '/admin/proposals',
    text: `#### ${mattermostText(proposal.title)}`,
    fields: { Track: mattermostText(track), Author: displayName(proposal.author) },
  })
}

function notify(event: RequestEvent, card: Card) {
  const sending = postCard(event, card)
  const { waitUntil } = event as RequestEvent & { waitUntil?: (promise: Promise<void>) => void }
  waitUntil?.(sending)
}

async function postCard(event: RequestEvent, { heading, color, path, text, fields }: Card) {
  try {
    const { webhookUrl } = useRuntimeConfig().mattermost
    if (!webhookUrl && !import.meta.dev) return

    const attachment = {
      fallback: heading,
      color,
      title: heading,
      title_link: new URL(path, appOrigin(event)).href,
      text,
      fields: Object.entries(fields).map(([title, value]) => ({ title, value, short: true })),
    }
    if (!webhookUrl) {
      console.info('Mattermost is not configured.', attachment)
      return
    }
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ attachments: [attachment] }),
      redirect: 'manual',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!response.ok) console.error('Mattermost did not accept the message:', response.status)
    await response.body?.cancel()
  }
  catch (error) {
    const { name, cause } = error as { name?: string, cause?: { code?: string } }
    console.error('Mattermost message was not sent:', cause?.code ?? name)
  }
}
