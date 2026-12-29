import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiCalls, failure, fakeApi, logIn } from './helpers'

const { uploadFile } = vi.hoisted(() => ({ uploadFile: vi.fn() }))
mockNuxtImport('uploadFile', () => uploadFile)

const STORAGE_KEY = 'dors-proposal-2027'
const ID = '0f8fad5b-d9cb-469f-a165-70867728950e'
const FIRST = '2027-01-01T10:00:00.000Z'
const SECOND = '2027-01-01T11:00:00.000Z'

const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEY)!) as Record<string, unknown>
const store = (form: object) => localStorage.setItem(STORAGE_KEY, JSON.stringify(form))

const content = (changes = {}) => ({
  title: 'Talk', track: 'talk', abstract: 'About it.', notes: '', additionalSpeaker: '', licences: 'None',
  recordingConsent: true, conductConsent: true, image: null, reviewMaterial: null, ...changes,
})
const saved = (changes = {}) => ({ id: ID, state: 'draft', updatedAt: FIRST, invitationFailed: false, ...changes })

beforeEach(async () => {
  uploadFile.mockReset()
  await removeAllFiles()
  await useRouter().push('/')
})

describe('keeping the form in the browser', () => {
  it('comes back after a reload', () => {
    store({ title: 'Kept', abstract: 'Text' })
    const { form, restore } = useProposalForm()
    restore()
    expect(form.value).toMatchObject({ title: 'Kept', abstract: 'Text', state: 'draft' })
  })

  it('keeps what was typed before it was restored', () => {
    store({ title: 'Kept', abstract: 'Text' })
    const { form, restore } = useProposalForm()
    form.value.title = 'Typed'
    restore()
    expect(form.value).toMatchObject({ title: 'Typed', abstract: 'Text' })
  })

  it('starts empty when the storage is damaged', () => {
    localStorage.setItem(STORAGE_KEY, '{')
    const { form, restore } = useProposalForm()
    restore()
    expect(form.value.title).toBe('')
  })

  it('goes to the account that logs in', () => {
    store({ title: 'Kept', ownerId: null })
    const user = logIn()!
    const { form, restore } = useProposalForm()
    restore()
    expect(form.value).toMatchObject({ title: 'Kept', ownerId: user.id })
  })

  it('is discarded when it belongs to someone else', () => {
    store({ title: 'Secret', ownerId: 'someone-else' })
    const user = logIn()!
    const { form, restore } = useProposalForm()
    restore()
    expect(form.value).toMatchObject({ title: '', ownerId: user.id })
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
  })
})

describe('saving to the account', () => {
  beforeEach(() => {
    logIn()
  })

  it('creates the proposal once and updates it from then on', async () => {
    fakeApi({
      'POST /api/proposals': () => saved(),
      [`PUT /api/proposals/${ID}`]: () => saved({ updatedAt: SECOND }),
    })
    const { form, save } = useProposalForm()
    form.value.title = 'Talk'
    await save(false)
    form.value.title = 'Better talk'
    await save(false)

    const [create, update] = apiCalls()
    expect(create).toMatchObject({ method: 'POST', body: { title: 'Talk', submit: false, id: expect.any(String), imageId: null } })
    expect(update).toMatchObject({ method: 'PUT', body: { title: 'Better talk', updatedAt: FIRST } })
    expect(form.value).toMatchObject({ id: ID, updatedAt: SECOND, unconfirmed: null })
    expect(stored()).toMatchObject({ id: ID, title: 'Better talk' })
  })

  it('opens the step with the error before a submission, without asking the server', async () => {
    const { form, errors, save } = useProposalForm()
    Object.assign(form.value, content({ title: '' }))
    await expect(save(true)).rejects.toThrow()
    expect(errors.value).toEqual({ title: 'Enter a title.' })
    expect(useRouter().currentRoute.value.path).toBe('/open-call')

    Object.assign(form.value, content({ licences: '' }))
    await expect(save(true)).rejects.toThrow()
    expect(errors.value).toEqual({ licences: 'Enter the licences, or “None”.' })
    expect(useRouter().currentRoute.value.path).toBe('/open-call/additional')
    expect(apiCalls().filter(({ method }) => method !== 'GET')).toEqual([])
  })

  it('opens the step with an error that the server found', async () => {
    fakeApi({ 'POST /api/proposals': () => failure(422, { fields: { track: 'This track is closed. Choose another one.' } }) })
    const { form, errors, save } = useProposalForm()
    Object.assign(form.value, content())
    await expect(save(true)).rejects.toThrow()
    expect(errors.value).toEqual({ track: 'This track is closed. Choose another one.' })
    expect(useRouter().currentRoute.value.path).toBe('/open-call')
    expect(form.value).toMatchObject({ id: null, unconfirmed: null })
  })

  it('sends only the contact details that changed', async () => {
    fakeApi({ 'PATCH /api/profile': () => ({ ok: true }), 'POST /api/proposals': () => saved() })
    const { form, save } = useProposalForm()
    Object.assign(form.value, content({ matrixId: '@ana:kset.org' }))
    await save(false)
    expect(apiCalls()[0]).toMatchObject({ method: 'PATCH', path: '/api/profile', body: { matrixId: '@ana:kset.org' } })
    expect(Object.keys(apiCalls()[0]!.body as object)).toEqual(['matrixId'])
  })
})

describe('a save whose response was lost', () => {
  beforeEach(() => {
    logIn()
  })

  it('repeats the first save with the same id', async () => {
    fakeApi({ 'POST /api/proposals': () => failure(503) })
    const { form, save } = useProposalForm()
    form.value.title = 'Talk'
    await expect(save(false)).rejects.toThrow()
    const { id } = apiCalls()[0]!.body as { id: string }
    expect(stored()).toMatchObject({ newId: id, unconfirmed: { title: 'Talk' } })

    // It never reached the account.
    fakeApi({ [`GET /api/proposals/${id}`]: () => failure(404), 'POST /api/proposals': () => saved({ id }) })
    await save(false)
    expect(apiCalls().at(-1)).toMatchObject({ method: 'POST', body: { id } })
    expect(form.value).toMatchObject({ id, unconfirmed: null })
  })

  it('continues from that save when it had worked', async () => {
    fakeApi({ 'POST /api/proposals': () => failure(503) })
    const { form, save } = useProposalForm()
    Object.assign(form.value, content({ title: ' Talk ' }))
    await expect(save(false)).rejects.toThrow()
    const { id } = apiCalls()[0]!.body as { id: string }

    form.value.title = 'Changed since'
    fakeApi({
      // The server trimmed the title.
      [`GET /api/proposals/${id}`]: () => ({ id, state: 'draft', updatedAt: FIRST, ...content() }),
      [`PUT /api/proposals/${id}`]: () => saved({ id, updatedAt: SECOND }),
    })
    await save(false)
    expect(apiCalls().at(-1)).toMatchObject({ method: 'PUT', body: { title: 'Changed since', updatedAt: FIRST } })
  })
})

describe('files that were chosen before logging in', () => {
  const attachment = { id: null, name: 'cat.png', size: 3 }
  const file = new File(['cat'], 'cat.png', { type: 'image/png' })

  beforeEach(() => {
    logIn()
    fakeApi({ 'POST /api/proposals': () => saved() })
  })

  it('are uploaded with the first save', async () => {
    await storeFile('image', file)
    uploadFile.mockResolvedValue({ ...attachment, id: ID })
    const { form, save } = useProposalForm()
    Object.assign(form.value, content({ image: attachment }))
    await save(false)
    expect(uploadFile.mock.calls[0]![0]).toBe('session-image')
    expect(apiCalls()[0]!.body).toMatchObject({ imageId: ID })
    expect(await loadFile('image')).toBeUndefined()
  })

  it('must be added again when the browser lost them', async () => {
    const { form, errors, save } = useProposalForm()
    Object.assign(form.value, content({ image: attachment }))
    await expect(save(false)).rejects.toThrow()
    expect(errors.value).toEqual({ image: 'This file is no longer available. Add it again.' })
    expect(form.value.image).toBeNull()
    expect(apiCalls()).toEqual([])
  })
})

describe('discarding changes', () => {
  it('asks only when something would be lost', () => {
    const confirm = vi.fn(() => false)
    vi.stubGlobal('confirm', confirm)
    const { form, confirmDiscard } = useProposalForm()
    expect(confirmDiscard('open the other proposal')).toBe(true)
    expect(confirm).not.toHaveBeenCalled()
    form.value.title = 'Talk'
    expect(confirmDiscard('open the other proposal')).toBe(false)
    expect(confirm).toHaveBeenCalledTimes(1)
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('unsaved changes to “Talk”. Discard them and open the other proposal?'))
    vi.unstubAllGlobals()
  })

  it('continues the same proposal unless it was changed somewhere else', async () => {
    let updatedAt = FIRST
    fakeApi({ [`GET /api/proposals/${ID}`]: () => ({ id: ID, state: 'draft', updatedAt, ...content() }) })
    const { form, canContinue } = useProposalForm()
    Object.assign(form.value, { id: ID, updatedAt: FIRST, ...content({ title: 'Changed' }), saved: content() })
    expect(await canContinue(ID)).toBe(true)
    expect(await canContinue('another')).toBe(false)
    updatedAt = SECOND
    expect(await canContinue(ID)).toBe(false)
  })
})
