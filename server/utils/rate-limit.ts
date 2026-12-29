import { getRequestIP, type RequestEvent } from 'nuxt/server'

interface Limit { max: number, windowMs: number }

const MINUTE = 60_000
export const LOGIN_PER_IP: Limit = { max: 30, windowMs: 15 * MINUTE }
export const LOGIN_PER_EMAIL_AND_IP: Limit = { max: 10, windowMs: 15 * MINUTE }
// High on purpose: a low limit would let anyone lock a user out.
export const LOGIN_PER_EMAIL: Limit = { max: 200, windowMs: 15 * MINUTE }
export const REGISTER_PER_IP: Limit = { max: 20, windowMs: 60 * MINUTE }
export const REGISTER_PER_EMAIL: Limit = { max: 5, windowMs: 60 * MINUTE }
export const FORGOT_PER_IP: Limit = { max: 20, windowMs: 60 * MINUTE }
export const FORGOT_PER_EMAIL: Limit = { max: 5, windowMs: 60 * MINUTE }
export const RESET_PER_IP: Limit = { max: 30, windowMs: 15 * MINUTE }
export const CONFIRM_PER_IP: Limit = { max: 30, windowMs: 15 * MINUTE }
export const UPLOAD_PER_USER: Limit = { max: 60, windowMs: 60 * MINUTE }
export const INVITE_PER_USER: Limit = { max: 10, windowMs: 60 * MINUTE }
export const INVITE_PER_EMAIL: Limit = { max: 5, windowMs: 60 * MINUTE }
export const ACCOUNT_CHANGE_PER_USER: Limit = { max: 10, windowMs: 15 * MINUTE }
export const EMAIL_CHANGE_PER_EMAIL: Limit = { max: 5, windowMs: 60 * MINUTE }

const MAX_KEYS = 10_000

// In memory, so it only works with a single container.
const hits = new Map<string, { count: number, resetAt: number }>()

export function consumeRateLimit(event: RequestEvent, key: string, { max, windowMs }: Limit) {
  const now = Date.now()
  let hit = hits.get(key)
  if (!hit || hit.resetAt <= now) {
    hit = { count: 0, resetAt: now + windowMs }
    if (!hits.has(key) && hits.size >= MAX_KEYS) makeRoom(now)
    hits.set(key, hit)
  }
  if (++hit.count <= max) return

  event.res.headers.set('Retry-After', String(Math.ceil((hit.resetAt - now) / 1000)))
  const minutes = Math.ceil((hit.resetAt - now) / MINUTE)
  throw formError(429, {
    message: `Too many attempts. Try again in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`,
  })
}

// Drops the lowest count, oldest first, so a flood of new keys does not reset the counters that matter.
function makeRoom(now: number) {
  let lowest: string | undefined
  let lowestCount = Infinity
  for (const [key, { count, resetAt }] of hits) {
    if (resetAt <= now) {
      hits.delete(key)
    }
    else if (count < lowestCount) {
      lowest = key
      lowestCount = count
    }
  }
  if (hits.size >= MAX_KEYS && lowest !== undefined) hits.delete(lowest)
}

export function resetRateLimit(key: string) {
  hits.delete(key)
}

// Only the last entry comes from Traefik; clients can forge the rest.
export function clientIP(event: RequestEvent) {
  const ip = event.req.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim()
    || getRequestIP(event)
    || 'unknown'
  return ip.includes(':') ? ipv6Network(ip) : ip
}

function ipv6Network(ip: string) {
  // IPv4-mapped, like ::ffff:192.0.2.1
  if (ip.includes('.')) return ip.slice(ip.lastIndexOf(':') + 1)
  const [head = '', tail] = ip.split('%')[0]!.split('::')
  const start = head ? head.split(':') : []
  const end = tail ? tail.split(':') : []
  const groups = [...start, ...Array<string>(8 - start.length - end.length).fill('0'), ...end]
  return `${groups.slice(0, 4).map(group => parseInt(group, 16).toString(16)).join(':')}::/64`
}
