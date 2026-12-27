import { createError, defineEventHandler } from 'nuxt/server'

// CSRF protection. Browsers always send Sec-Fetch-Site.
export default defineEventHandler((event) => {
  if (event.req.method === 'GET' || event.req.method === 'HEAD') return
  const site = event.req.headers.get('sec-fetch-site')
  if (site && site !== 'same-origin') {
    throw createError({ status: 403, statusText: 'Forbidden' })
  }
})
