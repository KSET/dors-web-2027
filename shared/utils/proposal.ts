import { z } from 'zod'
import { allSlots, conference } from './conference'

export const MAX_UPLOAD_MB = 5
export const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024

export const uploadKinds = ['session-image', 'review-material', 'profile-picture'] as const
export type UploadKind = typeof uploadKinds[number]

// A null id means that the file is still only in the browser.
export interface Attachment {
  id: string | null
  name: string
  size: number
}

// Postgres text cannot contain null characters.
const text = (max: number) => z.string().trim().max(max, `Use at most ${max} characters.`)
  .regex(/^[^\0]*$/, 'Remove the invalid characters.')
const required = (max: number, message: string) => text(max).min(1, message)
const uploadId = z.uuid().nullable()

const optionalEmail = text(254).toLowerCase()
  .refine(value => !value || z.email().safeParse(value).success, 'Enter a valid email address, like name@example.com.')

export const proposalDraftSchema = z.object({
  title: text(200),
  track: text(100).refine(value => !value || conference.tracks.some(track => track.id === value), 'Choose a track from the list.'),
  abstract: text(5000),
  notes: text(5000),
  additionalSpeaker: optionalEmail,
  licences: text(300),
  recordingConsent: z.boolean(),
  conductConsent: z.boolean(),
  imageId: uploadId,
  reviewMaterialId: uploadId,
})

export const generalSchema = proposalDraftSchema.pick({ notes: true, additionalSpeaker: true }).extend({
  title: required(200, 'Enter a title.'),
  track: proposalDraftSchema.shape.track.refine(value => value !== '', 'Choose a track.'),
  abstract: required(5000, 'Enter an abstract.'),
})

export const contactSchema = z.object({
  matrixId: text(255).refine(value => !value || /^@[^:\s]+:\S+$/.test(value), 'Use the format @username:homeserver.tld.'),
  contactDetails: text(300),
})

export const additionalSchema = z.object({
  licences: required(300, 'Enter the licences, or “None”.'),
  recordingConsent: z.literal(true, 'Confirm this to submit a proposal.'),
  conductConsent: z.literal(true, 'Confirm this to submit a proposal.'),
})

export const proposalSchema = proposalDraftSchema.extend({ ...generalSchema.shape, ...additionalSchema.shape })

export const profileSchema = z.object({
  name: required(100, 'Enter your full name.'),
  biography: text(5000),
  pictureId: uploadId,
  useGravatar: z.boolean(),
  availability: z.array(z.enum(allSlots, 'The conference times have changed. Reload the page and mark your availability again.')).max(allSlots.length).transform(slots => [...new Set(slots)].sort()),
}).extend(contactSchema.shape)

export type ProposalDraft = z.output<typeof proposalDraftSchema>
export type Profile = z.output<typeof profileSchema>

export function fieldErrors(error: z.ZodError) {
  const fields: Record<string, string> = {}
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? '')
    if (field) fields[field] ??= issue.message
  }
  return fields
}
