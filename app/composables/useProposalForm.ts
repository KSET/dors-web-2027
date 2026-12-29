import type { ProfileForm } from '~/components/ProfileFields.vue'

type ProposalState = 'draft' | 'submitted'

interface ProposalForm {
  // Null until the proposal is saved to the account.
  id: string | null
  // The id that the first save asks for. It stays the same when that save is repeated.
  newId: string | null
  updatedAt: string | null
  state: ProposalState
  title: string
  track: string
  abstract: string
  notes: string
  additionalSpeaker: string
  licences: string
  recordingConsent: boolean
  conductConsent: boolean
  image: Attachment | null
  reviewMaterial: Attachment | null
  matrixId: string
  contactDetails: string
  // The account that this form belongs to. Null until someone logs in.
  ownerId: string | null
  saved: ProposalContent | null
  // What was sent last, if it is unknown whether the account has it.
  unconfirmed: ProposalContent | null
  savedContact: Contact | null
  profileEdits: Partial<ProfileForm>
}

const contentFields = [
  'title', 'track', 'abstract', 'notes', 'additionalSpeaker', 'licences',
  'recordingConsent', 'conductConsent', 'image', 'reviewMaterial',
] as const
type ProposalContent = Pick<ProposalForm, typeof contentFields[number]>

const contactFields = ['matrixId', 'contactDetails'] as const
type Contact = Pick<ProposalForm, typeof contactFields[number]>

// With the year, so that an old draft does not come back for the next conference.
const STORAGE_KEY = `dors-proposal-${conferenceYear}`
const files = [['image', 'session-image'], ['reviewMaterial', 'review-material']] as const

const emptyForm = (): ProposalForm => ({
  id: null,
  newId: null,
  updatedAt: null,
  state: 'draft',
  title: '',
  track: '',
  abstract: '',
  notes: '',
  additionalSpeaker: '',
  licences: '',
  recordingConsent: false,
  conductConsent: false,
  image: null,
  reviewMaterial: null,
  matrixId: '',
  contactDetails: '',
  ownerId: null,
  saved: null,
  unconfirmed: null,
  savedContact: null,
  profileEdits: {},
})

const isSame = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

const contentOf = (form: ProposalContent) => Object.fromEntries(contentFields.map(field => [field, form[field]])) as ProposalContent

function draftOf({ image, reviewMaterial, ...fields }: ProposalContent) {
  return { ...fields, imageId: image?.id ?? null, reviewMaterialId: reviewMaterial?.id ?? null }
}

// The server trims what it gets, so the sent content must be parsed before it is compared.
function isStored(sent: ProposalContent, stored: ProposalContent) {
  const parsed = proposalDraftSchema.safeParse(draftOf(sent))
  if (!parsed.success) return false
  const draft = draftOf(stored)
  return (Object.keys(draft) as (keyof typeof draft)[]).every(field => parsed.data[field] === draft[field])
}

// Unchanged fields are left out, so that saving a proposal does not undo newer changes on the profile page.
const contactEdits = (form: ProposalForm): Partial<Contact> => Object.fromEntries(
  contactFields.filter(field => form[field] !== (form.savedContact?.[field] ?? '')).map(field => [field, form[field]]),
)

const hasUnsavedChanges = (form: ProposalForm) => !isSame(contentOf(form), contentOf(form.saved ?? emptyForm()))
  || Object.keys(contactEdits(form)).length > 0
  || Object.keys(form.profileEdits).length > 0

function stepPath(field: string) {
  if (field === 'image' || field in generalSchema.shape) return '/open-call'
  if (field === 'reviewMaterial' || field in additionalSchema.shape || field in contactSchema.shape) return '/open-call/additional'
}

// The proposal being written. It stays in the browser until it is submitted, so it survives reloads and logging in.
export function useProposalForm() {
  const form = useState('proposal', emptyForm)
  // Errors that were found after leaving the step with the field.
  const errors = useState<Record<string, string>>('proposal-errors', () => ({}))
  const restored = useState('proposal-restored', () => false)
  const { loggedIn, user } = useUserSession()
  const router = useRouter()

  // Safe to call again: it reads the storage once, and always checks who the form belongs to.
  function restore() {
    if (!restored.value) {
      restored.value = true
      readStorage()
    }
    const userId = user.value?.id
    if (!userId || form.value.ownerId === userId) return
    // Someone else used this browser before.
    if (form.value.ownerId) void reset()
    else form.value.ownerId = userId
  }

  function readStorage() {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<ProposalForm> | null
      if (!stored) return
      // Keep anything typed before this ran.
      const empty = emptyForm()
      const typed = Object.entries(form.value).filter(([field, value]) => !isSame(value, empty[field as keyof ProposalForm]))
      form.value = { ...empty, ...stored, ...(stored.id ? {} : Object.fromEntries(typed)) }
    }
    catch {
      // Storage is blocked or damaged: start empty.
    }
  }

  function keep() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(form.value))
      return true
    }
    catch {
      return false
    }
  }

  async function reset() {
    form.value = { ...emptyForm(), ownerId: user.value?.id ?? null }
    errors.value = {}
    try {
      localStorage.removeItem(STORAGE_KEY)
      await removeAllFiles()
    }
    catch {
      // Storage is blocked, so there was nothing to remove.
    }
  }

  function confirmDiscard(next: string) {
    restore()
    if (!hasUnsavedChanges(form.value)) return true
    return confirm(`The form still has unsaved changes to “${form.value.title || 'Untitled'}”. Discard them and ${next}? Choose Cancel to go back to them.`)
  }

  const confirmOpen = (id: string) => confirmDiscard(form.value.id === id ? 'open its latest saved version' : 'open the other proposal')

  // False if the proposal was changed somewhere else, because then these changes can not be saved.
  async function canContinue(id: string) {
    restore()
    if (form.value.id !== id || !hasUnsavedChanges(form.value)) return false
    const { updatedAt } = await $fetch(`/api/proposals/${id}`)
    return form.value.id === id && form.value.updatedAt === updatedAt
  }

  async function startNew() {
    if (confirmDiscard('create a new proposal')) await reset()
    await navigateTo('/open-call')
  }

  async function open(id: string) {
    const [proposal, profile] = await Promise.all([$fetch(`/api/proposals/${id}`), $fetch('/api/profile')])
    await reset()
    const { matrixId, contactDetails } = profile
    form.value = { ...form.value, ...proposal, saved: contentOf(proposal), matrixId, contactDetails, savedContact: { matrixId, contactDetails } }
  }

  async function refreshSaved() {
    const proposal = form.value
    const { id, updatedAt } = proposal
    const isUnchanged = () => !proposal.unconfirmed && proposal.updatedAt === updatedAt && isSame(contentOf(proposal), proposal.saved)
    if (!id || !loggedIn.value || !isUnchanged()) return
    const latest = await $fetch(`/api/proposals/${id}`)
    if (isUnchanged()) Object.assign(proposal, latest, { saved: contentOf(latest) })
  }

  async function loadContact() {
    restore()
    if (!loggedIn.value) return
    const proposal = form.value
    const before = proposal.savedContact
    const { matrixId, contactDetails } = await $fetch('/api/profile')
    // Saved in the meantime, so this answer may be older.
    if (proposal.savedContact !== before) return
    const edits = contactEdits(proposal)
    proposal.savedContact = { matrixId, contactDetails }
    Object.assign(proposal, { matrixId, contactDetails, ...edits })
  }

  async function uploadFiles(proposal: ProposalForm) {
    for (const [field, kind] of files) {
      const attachment = proposal[field]
      if (!attachment || attachment.id) continue
      const file = await loadFile(field).catch(() => undefined)
      if (!file) {
        proposal[field] = null
        throw formFailure({ fields: { [field]: 'This file is no longer available. Add it again.' } })
      }
      try {
        proposal[field] = await uploadFile(kind, file)
      }
      catch (error) {
        if (isSessionEnded(error)) throw error
        throw formFailure({ fields: { [field]: readFormError(error).message } })
      }
      await removeFile(field).catch(() => {})
    }
  }

  // If the response to an earlier save was lost, finds out whether that save worked.
  // Otherwise the next one would look like a conflict with it.
  async function confirmLastSave(proposal: ProposalForm) {
    const id = proposal.id ?? proposal.newId
    if (!proposal.unconfirmed || !id) return
    try {
      const { state, updatedAt, ...stored } = await $fetch(`/api/proposals/${id}`)
      const content = contentOf(stored)
      if (isStored(proposal.unconfirmed, content)) Object.assign(proposal, { id, state, updatedAt, saved: content, unconfirmed: null })
    }
    catch (error) {
      // It did not reach the account.
      if ((error as { status?: number }).status !== 404) throw error
    }
  }

  async function saveToAccount(submit: boolean) {
    // The form can be replaced while this runs, and the result belongs to the old one.
    const proposal = form.value
    const { matrixId, contactDetails } = proposal
    const contact = contactEdits(proposal)
    if (submit) {
      validate(generalSchema, proposal)
      validate(additionalSchema, proposal)
    }
    validate(contactSchema, { matrixId, contactDetails })
    await uploadFiles(proposal)
    if (Object.keys(contact).length) {
      await $fetch('/api/profile', { method: 'PATCH', body: contact })
      proposal.savedContact = { matrixId, contactDetails }
    }

    await confirmLastSave(proposal)
    const { id, updatedAt, unconfirmed } = proposal
    if (!id) proposal.newId ??= crypto.randomUUID()
    const content = contentOf(proposal)
    proposal.unconfirmed = content
    // Now, because the response may never arrive.
    if (form.value === proposal) keep()
    const body = { ...draftOf(content), submit }
    let saved
    try {
      saved = id
        ? await $fetch(`/api/proposals/${id}`, { method: 'PUT', body: { ...body, updatedAt } })
        : await $fetch('/api/proposals', { method: 'POST', body: { ...body, id: proposal.newId } })
    }
    catch (error) {
      const { status } = error as { status?: number }
      // The server refused this save, but an earlier one can still turn out to have worked.
      if (status && status < 500) proposal.unconfirmed = unconfirmed
      throw error
    }
    proposal.id = saved.id
    proposal.state = saved.state
    proposal.updatedAt = saved.updatedAt
    proposal.saved = content
    proposal.unconfirmed = null
    if (form.value === proposal) {
      errors.value = {}
      // The page that watches the form may be closed by now.
      keep()
    }
    return saved
  }

  async function save(submit: boolean) {
    try {
      return await saveToAccount(submit)
    }
    catch (error) {
      const { fields } = readFormError(error)
      const path = Object.keys(fields).map(stepPath).find(Boolean)
      if (path) {
        errors.value = fields
        if (router.currentRoute.value.path !== path) await router.push(path)
      }
      throw error
    }
  }

  return { form, errors, restore, keep, reset, confirmDiscard, confirmOpen, canContinue, startNew, open, refreshSaved, loadContact, save }
}
