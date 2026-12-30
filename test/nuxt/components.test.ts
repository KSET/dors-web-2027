import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises, type DOMWrapper } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AvailabilityField, FormMessages, ProposalsTable, UiFileField } from '#components'
import type { Attachment, UploadKind } from '#shared/utils/proposal'
import { logIn } from './helpers'

const { uploadFile } = vi.hoisted(() => ({ uploadFile: vi.fn() }))
mockNuxtImport('uploadFile', () => uploadFile)

describe('FormMessages', () => {
  it('is completely empty without a message, so that it takes no space', async () => {
    const messages = await mountSuspended(FormMessages, { props: { status: '', message: '' } })
    expect(messages.findAll('p').map(({ element }) => element.textContent)).toEqual(['', ''])
  })

  it('offers to log in again only when the session has ended', async () => {
    const messages = await mountSuspended(FormMessages, { props: { message: 'Try again.' } })
    expect(messages.get('[role="alert"]').text()).toBe('Try again.')
    await messages.setProps({ message: SESSION_ENDED })
    expect(messages.get('[role="alert"]').text()).toBe(`${SESSION_ENDED} Log in again in a new tab, then save here`)
  })
})

describe('AvailabilityField', () => {
  const DAY1 = '2027-04-06'
  const DAY2 = '2027-04-07'

  async function mountField(selected: string[] = []) {
    const model = ref(selected)
    const field = await mountSuspended(defineComponent({
      setup: () => () => h(AvailabilityField, { 'modelValue': model.value, 'onUpdate:modelValue': (value: string[]) => model.value = value }),
    }), { attachTo: document.body })
    const slot = (day: number, time: number) => field.get(`[data-slot="${day}-${time}"]`)
    return { field, model, slot }
  }

  describe('with a mouse', () => {
    it('marks every block between the start and the end of a drag', async () => {
      const { model, slot } = await mountField()
      await slot(0, 0).trigger('pointerdown', { button: 0, pointerType: 'mouse' })
      await slot(1, 1).trigger('pointerenter')
      window.dispatchEvent(new Event('pointerup'))
      expect(model.value).toEqual([`${DAY1}T09:00`, `${DAY1}T09:30`, `${DAY2}T09:00`, `${DAY2}T09:30`])
      await slot(1, 5).trigger('pointerenter')
      expect(model.value).toHaveLength(4)
    })

    it('unmarks blocks when the drag starts on a marked one', async () => {
      const { model, slot } = await mountField([`${DAY1}T09:00`, `${DAY1}T09:30`, `${DAY2}T09:00`])
      await slot(0, 0).trigger('pointerdown', { button: 0, pointerType: 'mouse' })
      await slot(0, 1).trigger('pointerenter')
      window.dispatchEvent(new Event('pointerup'))
      expect(model.value).toEqual([`${DAY2}T09:00`])
    })

    it('marks a block with one click, and does not unmark it right away', async () => {
      const { model, slot } = await mountField()
      await slot(0, 0).trigger('pointerdown', { button: 0, pointerType: 'mouse' })
      window.dispatchEvent(new Event('pointerup'))
      await slot(0, 0).trigger('click', { detail: 1 })
      expect(model.value).toEqual([`${DAY1}T09:00`])
      expect(slot(0, 0).attributes('aria-pressed')).toBe('true')
    })
  })

  it('marks one block for each tap', async () => {
    const { model, slot } = await mountField()
    await slot(0, 0).trigger('pointerdown', { button: 0, pointerType: 'touch' })
    await slot(0, 1).trigger('pointerenter')
    await slot(0, 0).trigger('click', { detail: 1 })
    expect(model.value).toEqual([`${DAY1}T09:00`])
  })

  describe('with a keyboard', () => {
    it('moves with the arrow keys, stays inside the grid and has one tab stop', async () => {
      const { field, model, slot } = await mountField()
      await slot(0, 0).trigger('keydown', { key: 'ArrowUp' })
      expect(document.activeElement).toBe(slot(0, 0).element)
      await slot(0, 0).trigger('keydown', { key: 'ArrowDown' })
      await slot(0, 1).trigger('keydown', { key: 'ArrowRight' })
      expect(document.activeElement).toBe(slot(1, 1).element)
      expect(field.findAll('[data-slot][tabindex="0"]')).toHaveLength(1)

      await slot(1, 1).trigger('click', { detail: 0 })
      expect(model.value).toEqual([`${DAY2}T09:30`])
      await slot(1, 1).trigger('click', { detail: 0 })
      expect(model.value).toEqual([])
    })
  })

  it('marks and unmarks a whole day', async () => {
    const { field, model } = await mountField([`${DAY2}T09:00`])
    const allDay = field.get<HTMLInputElement>(`#all-day-${DAY1}`)
    await allDay.setValue(true)
    expect(model.value).toHaveLength(slotTimes.length + 1)
    expect(allDay.element.checked).toBe(true)
    await allDay.setValue(false)
    expect(model.value).toEqual([`${DAY2}T09:00`])
  })
})

describe('FileField', () => {
  const png = (size = 2048) => new File([new Uint8Array(size)], 'cat.png', { type: 'image/png' })

  async function mountField(kind: UploadKind = 'session-image') {
    const model = ref<Attachment | null>(null)
    const field = await mountSuspended(defineComponent({
      setup: () => () => h(UiFileField, {
        'name': 'image', 'label': 'Image', kind, 'modelValue': model.value,
        'onUpdate:modelValue': (value: Attachment | null) => model.value = value,
      }),
    }))
    async function choose(file: File) {
      const input = field.get('input[type="file"]') as DOMWrapper<HTMLInputElement>
      Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
      await input.trigger('change')
    }
    return { field, model, choose }
  }

  beforeEach(async () => {
    uploadFile.mockReset()
    await removeAllFiles()
  })

  describe('before uploading', () => {
    it.each([
      ['empty files', png(0), 'This file is empty.'],
      ['files over 5 MB', png(MAX_UPLOAD_BYTES + 1), 'This file is larger than 5 MB.'],
      ['other types', new File(['x'], 'cat.svg', { type: 'image/svg+xml' }), 'Choose a PNG, JPEG, GIF or WebP image.'],
    ])('refuses %s', async (_, file, message) => {
      logIn()
      const { field, model, choose } = await mountField()
      await choose(file)
      expect(field.get('#image-error').text()).toBe(message)
      expect(field.get('input').attributes('aria-invalid')).toBe('true')
      expect(uploadFile).not.toHaveBeenCalled()
      expect(model.value).toBeNull()
    })

    it('accepts any type as review material', async () => {
      logIn()
      uploadFile.mockResolvedValue({ id: 'a', name: 'slides.pdf', size: 1 })
      const { model, choose } = await mountField('review-material')
      await choose(new File(['x'], 'slides.pdf', { type: 'application/pdf' }))
      await vi.waitFor(() => expect(model.value?.id).toBe('a'))
    })
  })

  it('shows the progress, then the file, which can be removed', async () => {
    logIn()
    let finish = (_: Attachment) => {}
    uploadFile.mockImplementation((_kind, _file, onProgress: (percent: number) => void) => {
      onProgress(40)
      return new Promise<Attachment>(done => finish = done)
    })
    const { field, model, choose } = await mountField()
    await choose(png())
    expect(field.get('[role="status"]').text()).toBe('Uploading… 40 %')
    expect(useUploading().value).toBe(1)

    finish({ id: 'a', name: 'cat.png', size: 2048 })
    await vi.waitFor(() => expect(field.text()).toContain('cat.png (2 KB)'))
    expect(useUploading().value).toBe(0)
    await field.get('button').trigger('click')
    expect(model.value).toBeNull()
  })

  it('shows why the server refused the file', async () => {
    logIn()
    uploadFile.mockRejectedValue(formFailure({ message: 'Your files take up too much space.' }, 413))
    const { field, model, choose } = await mountField()
    await choose(png())
    await vi.waitFor(() => expect(field.text()).toContain('Your files take up too much space.'))
    expect(model.value).toBeNull()
    expect(useUploading().value).toBe(0)
  })

  it('keeps the file in the browser of someone who is not logged in', async () => {
    const { model, choose } = await mountField()
    await choose(png())
    await vi.waitFor(() => expect(model.value).toEqual({ id: null, name: 'cat.png', size: 2048 }))
    expect(uploadFile).not.toHaveBeenCalled()
    expect(await loadFile('image')).toBeDefined()
  })
})

describe('ProposalsTable', () => {
  const proposals = [
    { id: 'a1', title: 'Containers', state: 'submitted' as const },
    { id: 'b2', title: '', state: 'draft' as const },
  ]

  it('lists the proposals with their state and a link to edit them', async () => {
    const table = await mountSuspended(ProposalsTable, { props: { proposals } })
    const rows = table.findAll('tbody tr')
    expect(rows.map(row => row.findAll('td').map(cell => cell.text()))).toEqual([['Containers', 'Submitted'], ['Untitled', 'Draft']])
    expect(table.get('[aria-label="Edit Containers"]').attributes('href')).toBe('/open-call?proposal=a1')
    expect(table.find('[aria-label="Edit Untitled"]').exists()).toBe(true)
  })

  it('copies a full link and says so', async () => {
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    const table = await mountSuspended(ProposalsTable, { props: { proposals } })
    await table.get('[aria-label="Copy link to Containers"]').trigger('click')
    await flushPromises()
    expect(writeText).toHaveBeenCalledWith(`${location.origin}/open-call?proposal=a1`)
    expect(table.get('[role="status"]').text()).toContain('Link copied.')
  })

  it('says when the browser does not allow copying', async () => {
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('Denied'))
    const table = await mountSuspended(ProposalsTable, { props: { proposals } })
    await table.get('[aria-label="Copy link to Containers"]').trigger('click')
    await flushPromises()
    expect(table.get('[role="status"]').text()).toBe('The link could not be copied.')
  })
})
