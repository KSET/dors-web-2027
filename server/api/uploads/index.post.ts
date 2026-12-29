import { eq, sum } from 'drizzle-orm'
import { defineEventHandler, getQuery } from 'nuxt/server'
import { z } from 'zod'
import { uploads } from '../../database/schema'

const MAX_BYTES_PER_USER = 1024 * 1024 * 1024

const querySchema = z.object({ kind: z.enum(uploadKinds) })

function fileName(header: string | null) {
  try {
    return decodeURIComponent(header ?? '').replace(/[\0-\x1F\x7F/\\]/g, '').trim().slice(0, 200) || 'file'
  }
  catch {
    return 'file'
  }
}

export default defineEventHandler(async (event) => {
  const { id: userId } = await requireAccount(event)
  const query = querySchema.safeParse(getQuery(event))
  if (!query.success) throw formError(422, { message: 'Unknown kind of file.' })
  const { kind } = query.data
  consumeRateLimit(event, `upload:user:${userId}`, UPLOAD_PER_USER)

  await deleteUnusedUploads(userId)
  const [used] = await queryDb(db => db.select({ bytes: sum(uploads.size) }).from(uploads).where(eq(uploads.userId, userId)))
  if (Number(used?.bytes ?? 0) + MAX_UPLOAD_BYTES > MAX_BYTES_PER_USER) {
    throw formError(413, { message: 'Your files take up too much space. Remove some of them first.' })
  }

  const id = crypto.randomUUID()
  const name = fileName(event.req.headers.get('x-file-name'))
  const size = await writeUpload(event, id)
  try {
    const type = kind === 'review-material' ? 'application/octet-stream' : await detectImageType(id)
    if (!type) throw formError(422, { message: 'Choose a PNG, JPEG, GIF or WebP image.' })
    await queryDb(db => db.insert(uploads).values({ id, userId, kind, name, type, size }))
  }
  catch (error) {
    await deleteUploadFile(id)
    throw error
  }
  return { id, name, size }
})
