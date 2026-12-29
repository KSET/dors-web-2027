import { createWriteStream } from 'node:fs'
import { mkdir, open, rm } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { Readable, Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import type { ReadableStream as NodeReadableStream } from 'node:stream/web'
import { and, eq, inArray, lt, notExists, or } from 'drizzle-orm'
import { useRuntimeConfig, type RequestEvent } from 'nuxt/server'
import { profiles, proposals, uploads } from '../database/schema'

const DAY_MS = 24 * 60 * 60 * 1000

// Ids come from the database, so they are safe to use as file names.
const uploadPath = (id: string) => join(resolve(useRuntimeConfig().uploadsDir), id)

// Nothing if the file is missing, for example after restoring only the database.
export async function readUpload(id: string) {
  try {
    const file = await open(uploadPath(id))
    return Readable.toWeb(file.createReadStream()) as ReadableStream
  }
  catch (error) {
    if ((error as { code?: string }).code !== 'ENOENT') throw error
    console.error('Upload is missing from the uploads folder:', id)
  }
}

const deleteFile = (id: string) => rm(uploadPath(id), { force: true })

const tooLarge = () => formError(413, { message: `This file is larger than ${MAX_UPLOAD_MB} MB.` })

export async function writeUpload(event: RequestEvent, id: string) {
  if (Number(event.req.headers.get('content-length')) > MAX_UPLOAD_BYTES) {
    event.res.headers.set('Connection', 'close')
    throw tooLarge()
  }
  if (!event.req.body) throw formError(400, { message: 'This file is empty.' })

  const path = uploadPath(id)
  await mkdir(resolve(useRuntimeConfig().uploadsDir), { recursive: true })
  let size = 0
  let exceeded = false
  const limit = new Transform({
    transform(chunk: Uint8Array, _, done) {
      size += chunk.byteLength
      exceeded = size > MAX_UPLOAD_BYTES
      done(exceeded ? new Error('Too large') : null, chunk)
    },
  })
  try {
    await pipeline(Readable.fromWeb(event.req.body as NodeReadableStream), limit, createWriteStream(path, { flags: 'wx' }))
    if (!size) throw formError(400, { message: 'This file is empty.' })
  }
  catch (error) {
    await deleteFile(id)
    if (!exceeded) throw error
    event.res.headers.set('Connection', 'close')
    throw tooLarge()
  }
  return size
}

// Goes by the content, because the browser picks the type from the file name.
export async function detectImageType(id: string) {
  const file = await open(uploadPath(id))
  try {
    const { buffer, bytesRead } = await file.read(Buffer.alloc(12), 0, 12, 0)
    const start = buffer.subarray(0, bytesRead).toString('latin1')
    if (start.startsWith('\x89PNG\r\n\x1A\n')) return 'image/png'
    if (start.startsWith('\xFF\xD8\xFF')) return 'image/jpeg'
    if (/^GIF8[79]a/.test(start)) return 'image/gif'
    if (/^RIFF[^]{4}WEBP/.test(start)) return 'image/webp'
  }
  finally {
    await file.close()
  }
}

export async function requireOwnUpload(userId: string, field: string, kind: UploadKind, id: string | null | undefined) {
  if (!id) return
  const [upload] = await queryDb(db => db.select({ id: uploads.id }).from(uploads)
    .where(and(eq(uploads.id, id), eq(uploads.userId, userId), eq(uploads.kind, kind))))
  if (!upload) throw formError(422, { fields: { [field]: 'This file is no longer available. Upload it again.' } })
}

// Only deletes files that nothing uses. Without ids it deletes the ones that were abandoned over a day ago.
export async function deleteUnusedUploads(userId: string, ids?: (string | null)[]) {
  const candidates = ids?.filter(id => id !== null)
  if (candidates?.length === 0) return
  const deleted = await queryDb(db => db.delete(uploads).where(and(
    eq(uploads.userId, userId),
    candidates ? inArray(uploads.id, candidates) : lt(uploads.createdAt, new Date(Date.now() - DAY_MS)),
    notExists(db.select().from(proposals).where(or(eq(proposals.imageId, uploads.id), eq(proposals.reviewMaterialId, uploads.id)))),
    notExists(db.select().from(profiles).where(eq(profiles.pictureId, uploads.id))),
  )).returning({ id: uploads.id }))
  await Promise.all(deleted.map(({ id }) => deleteFile(id)))
}

// For files that a saved form no longer uses. The save already worked, so a failure here must not look like a failed save.
export async function deleteReplacedUploads(userId: string, ids: (string | null)[]) {
  try {
    await deleteUnusedUploads(userId, ids)
  }
  catch (error) {
    console.error('Replaced uploads were not deleted:', (error as Error).message)
  }
}

export { deleteFile as deleteUploadFile }
