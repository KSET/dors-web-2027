import { eq } from 'drizzle-orm'
import { createError, defineEventHandler, getRouterParam } from 'nuxt/server'
import { z } from 'zod'
import { uploads } from '../../database/schema'

export default defineEventHandler(async (event) => {
  const account = await requireAccount(event)
  const id = z.uuid().safeParse(getRouterParam(event, 'id'))
  const [upload] = id.success
    ? await queryDb(db => db.select().from(uploads).where(eq(uploads.id, id.data)))
    : []
  if (!upload || (upload.userId !== account.id && !account.isAdmin)) {
    throw createError({ status: 404, statusText: 'Not Found' })
  }
  const content = await readUpload(upload.id)
  if (!content) throw createError({ status: 404, statusText: 'Not Found' })
  return new Response(content, {
    headers: {
      'Content-Type': upload.type,
      'Content-Length': String(upload.size),
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(upload.name).replace(/['()*]/g, c => `%${c.charCodeAt(0).toString(16)}`)}`,
      'Content-Security-Policy': 'sandbox',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    },
  })
})
