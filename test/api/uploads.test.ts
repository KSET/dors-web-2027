import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { describe, expect, inject, it, vi } from 'vitest'
import { uploads } from '../../server/database/schema'
import { MAX_UPLOAD_BYTES } from '../../shared/utils/proposal'
import { Client, createUser, db, PNG } from './helpers'

const onDisk = (id: string) => join(inject('uploadsDir'), id)
const uploadsOf = (userId: string) => db.select().from(uploads).where(eq(uploads.userId, userId))
const proposal = (files: object) => ({
  title: 'Talk', track: '', abstract: '', notes: '', additionalSpeaker: '', licences: '',
  recordingConsent: false, conductConsent: false, imageId: null, reviewMaterialId: null, ...files,
})

describe('uploading', () => {
  it('stores the file and gives it back as a download', async () => {
    const { browser } = await createUser()
    const response = await browser.upload('session-image', PNG, 'ana\'s šalica.png')
    const { id, ...file } = await response.json() as { id: string }
    expect(file).toEqual({ name: 'ana\'s šalica.png', size: PNG.length })
    expect(await readFile(onDisk(id))).toEqual(PNG)

    const download = await browser.request('GET', `/api/uploads/${id}`)
    expect(Buffer.from(await download.arrayBuffer())).toEqual(PNG)
    expect(Object.fromEntries(download.headers)).toMatchObject({
      'content-type': 'image/png',
      'content-disposition': 'attachment; filename*=UTF-8\'\'ana%27s%20%C5%A1alica.png',
      'content-security-policy': 'sandbox',
      'x-content-type-options': 'nosniff',
    })
  })

  it.each([
    ['image/jpeg', Buffer.from('ffd8ffe000104a464946', 'hex')],
    ['image/gif', Buffer.from('GIF89a......')],
    ['image/webp', Buffer.from('RIFF\x01\x02\x03\x04WEBPVP8 ')],
  ])('recognises %s by its content', async (type, content) => {
    const { browser, user } = await createUser()
    await browser.uploadId('profile-picture', content)
    expect(await uploadsOf(user.id)).toMatchObject([{ type }])
  })

  it('rejects other content with the name of an image, and leaves nothing behind', async () => {
    const { browser, user } = await createUser()
    const response = await browser.upload('session-image', '<svg onload="alert(1)"></svg>', 'cat.png')
    expect(response.status).toBe(422)
    expect(await uploadsOf(user.id)).toEqual([])
    // Other tests are uploading too, but every file that stays must be in the database.
    await vi.waitFor(async () => {
      const files = await readdir(inject('uploadsDir'))
      const known = (await db.select({ id: uploads.id }).from(uploads)).map(({ id }) => id)
      expect(files.filter(id => !known.includes(id))).toEqual([])
    })
  })

  it('accepts any review material, but never says that it is a web page', async () => {
    const { browser, user } = await createUser()
    expect((await browser.upload('review-material', '<h1>Slides</h1>', 'slides.html')).status).toBe(200)
    expect(await uploadsOf(user.id)).toMatchObject([{ type: 'application/octet-stream' }])
  })

  it('removes folders from the file name', async () => {
    const { browser } = await createUser()
    const response = await browser.upload('review-material', 'x', '../../etc/passwd')
    expect(await response.json()).toMatchObject({ name: '....etcpasswd' })
  })

  it('rejects empty files, unknown kinds and visitors', async () => {
    const { browser } = await createUser()
    expect((await browser.upload('review-material', '')).status).toBe(400)
    expect((await browser.upload('virus', PNG)).status).toBe(422)
    expect((await new Client().upload('session-image', PNG)).status).toBe(401)
  })

  it('accepts exactly 5 MB and nothing larger', async () => {
    const { browser, user } = await createUser()
    expect((await browser.upload('review-material', Buffer.alloc(MAX_UPLOAD_BYTES))).status).toBe(200)
    expect(await browser.announceUpload('review-material', MAX_UPLOAD_BYTES + 1)).toBe(413)
    expect(await uploadsOf(user.id)).toHaveLength(1)
  })
})

describe('downloading', () => {
  it('is only for the owner and admins', async () => {
    const [owner, other, admin] = [await createUser(), await createUser(), await createUser({ isAdmin: true })]
    const path = `/api/uploads/${await owner.browser.uploadId('review-material')}`
    expect((await owner.browser.request('GET', path)).status).toBe(200)
    expect((await admin.browser.request('GET', path)).status).toBe(200)
    expect((await other.browser.request('GET', path)).status).toBe(404)
    expect((await new Client().request('GET', path)).status).toBe(401)
  })

  it('answers 404 for files that do not exist', async () => {
    const { browser } = await createUser()
    await browser.get(`/api/uploads/${randomUUID()}`, 404)
    await browser.get('/api/uploads/passwd', 404)
  })
})

describe('files of a proposal', () => {
  it('deletes a file when another one replaces it', async () => {
    const { browser } = await createUser()
    const [first, second] = [await browser.uploadId('session-image'), await browser.uploadId('session-image')]
    const { id, updatedAt } = await browser.post('/api/proposals', proposal({ imageId: first }))
    expect(await browser.get(`/api/proposals/${id}`)).toMatchObject({ image: { id: first, name: 'file.png', size: PNG.length } })
    await browser.put(`/api/proposals/${id}`, proposal({ imageId: second, updatedAt }))
    expect(existsSync(onDisk(first))).toBe(false)
    expect(existsSync(onDisk(second))).toBe(true)
    await browser.get(`/api/uploads/${first}`, 404)
  })

  it('keeps a replaced file that another proposal still uses', async () => {
    const { browser } = await createUser()
    const imageId = await browser.uploadId('session-image')
    const { id, updatedAt } = await browser.post('/api/proposals', proposal({ imageId }))
    await browser.post('/api/proposals', proposal({ imageId }))
    await browser.put(`/api/proposals/${id}`, proposal({ updatedAt }))
    expect(existsSync(onDisk(imageId))).toBe(true)
  })

  it('must belong to the author and have the right kind', async () => {
    const [author, other] = [await createUser(), await createUser()]
    const foreign = await other.browser.uploadId('session-image')
    const material = await author.browser.uploadId('review-material')
    for (const imageId of [foreign, material, randomUUID()]) {
      const { data } = await author.browser.post('/api/proposals', proposal({ imageId }), 422)
      expect(Object.keys(data.fields)).toEqual(['image'])
    }
  })
})

it('deletes files that were abandoned over a day ago at the next upload', async () => {
  const { browser } = await createUser()
  const [abandoned, recent] = [await browser.uploadId('session-image'), await browser.uploadId('session-image')]
  await db.update(uploads).set({ createdAt: new Date(Date.now() - 25 * 60 * 60 * 1000) }).where(eq(uploads.id, abandoned))
  await browser.uploadId('session-image')
  expect(existsSync(onDisk(abandoned))).toBe(false)
  expect(existsSync(onDisk(recent))).toBe(true)
})
