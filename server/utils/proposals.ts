import { and, eq } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { createError, getRouterParam, type RequestEvent } from 'nuxt/server'
import { z } from 'zod'
import { proposals, uploads, users, type User } from '../database/schema'

const MAX_PROPOSALS_PER_USER = 50
const MAX_FORM_BYTES = 128 * 1024

const saveSchema = z.object({
  submit: z.boolean().default(false),
  // Made by the browser, so that repeating the first save does not create another proposal.
  id: z.uuid().default(() => crypto.randomUUID()),
  updatedAt: z.iso.datetime().nullish(),
})

export function proposalId(event: RequestEvent) {
  const id = z.uuid().safeParse(getRouterParam(event, 'id'))
  if (!id.success) throw createError({ status: 404, statusText: 'Not Found' })
  return id.data
}

export const ownProposals = (userId: string) => and(eq(proposals.userId, userId), eq(proposals.year, conferenceYear))

export async function findProposal(userId: string, id: string) {
  const image = alias(uploads, 'image')
  const material = alias(uploads, 'material')
  const [row] = await queryDb(db => db
    .select({
      proposal: proposals,
      image: { id: image.id, name: image.name, size: image.size },
      reviewMaterial: { id: material.id, name: material.name, size: material.size },
    })
    .from(proposals)
    .leftJoin(image, eq(image.id, proposals.imageId))
    .leftJoin(material, eq(material.id, proposals.reviewMaterialId))
    .where(and(eq(proposals.id, id), ownProposals(userId))))
  if (!row) throw createError({ status: 404, statusText: 'Not Found' })
  return row
}

type Proposal = typeof proposals.$inferSelect

const hasContent = (proposal: Proposal, draft: ProposalDraft) => (Object.keys(draft) as (keyof ProposalDraft)[])
  .every(field => proposal[field] === draft[field])

// Drafts can be incomplete. A submitted proposal must stay complete and never goes back to a draft.
export async function saveProposal(event: RequestEvent, user: User, existingId?: string) {
  if (!proposalsOpen()) throw formError(403, { message: 'The submission deadline has passed.' })

  const input = await readForm(event, proposalDraftSchema.extend(saveSchema.shape), MAX_FORM_BYTES)
  const { submit, id: newId, updatedAt, ...draft } = input
  const id = existingId ?? newId
  await requireOwnUpload(user.id, 'image', 'session-image', draft.imageId)
  await requireOwnUpload(user.id, 'reviewMaterial', 'review-material', draft.reviewMaterialId)

  const { existing, saved, invite, firstSubmitted } = await queryDb(db => db.transaction(async (tx) => {
    // One save at a time for each user, so that the checks below still hold when the proposal is written.
    await tx.select({ id: users.id }).from(users).where(eq(users.id, user.id)).for('no key update')
    const [existing] = await tx.select().from(proposals).where(and(eq(proposals.id, id), ownProposals(user.id)))
    if (!existing && existingId) throw createError({ status: 404, statusText: 'Not Found' })
    // The same content again is a retry after a lost response, not a conflict.
    if (existing && existing.updatedAt.toISOString() !== updatedAt && !hasContent(existing, draft)) {
      throw formError(409, { message: 'This proposal was changed somewhere else, so your changes were not saved. Copy them, then open the proposal again from your account.' })
    }

    const submitted = submit || existing?.state === 'submitted'
    if (submitted) {
      const complete = proposalSchema.safeParse(draft)
      if (!complete.success) throw formError(422, { fields: fieldErrors(complete.error) })
    }
    const track = conference.tracks.find(({ id }) => id === draft.track)
    if (track && !track.open && draft.track !== existing?.track) {
      throw formError(422, { fields: { track: 'This track is closed. Choose another one.' } })
    }

    const speaker = draft.additionalSpeaker
    const invite = submitted && speaker !== '' && speaker !== user.email && speaker !== existing?.invitedSpeaker
    const firstSubmitted = submitted && existing?.state !== 'submitted'
    const now = new Date()
    const values = {
      ...draft,
      updatedAt: now,
      ...(firstSubmitted ? { state: 'submitted' as const, submittedAt: now } : {}),
      // Set before the email is sent, so that a retry in the meantime does not send another one.
      ...(invite ? { invitedSpeaker: speaker } : {}),
    }
    if (existing) {
      await tx.update(proposals).set(values).where(eq(proposals.id, id))
    }
    else {
      const count = await tx.$count(proposals, ownProposals(user.id))
      if (count >= MAX_PROPOSALS_PER_USER) throw formError(403, { message: `You already have ${count} proposals.` })
      await tx.insert(proposals).values({ ...values, id, userId: user.id, year: conferenceYear })
    }
    return { existing, saved: { id, state: submitted ? 'submitted' as const : 'draft' as const, updatedAt: now }, invite, firstSubmitted }
  }))

  if (firstSubmitted) {
    notifyProposalSubmitted(event, { title: draft.title, track: draft.track, author: user.name })
    sendProposalSubmittedEmail(event, user.email, id).catch((error) => {
      console.error('Proposal submitted email was not sent:', (error as Error).message)
    })
  }
  if (existing) await deleteReplacedUploads(user.id, [existing.imageId, existing.reviewMaterialId])
  const invitationFailed = invite && !await inviteSpeaker(event, user.id, id, draft.additionalSpeaker, existing?.invitedSpeaker ?? '')
  return { ...saved, invitationFailed }
}

// The proposal is already saved, so a failed invitation must not look like a failed submission.
async function inviteSpeaker(event: RequestEvent, userId: string, proposalId: string, email: string, previous: string) {
  try {
    consumeRateLimit(event, `invite:user:${userId}`, INVITE_PER_USER)
    consumeRateLimit(event, `invite:email:${email}`, INVITE_PER_EMAIL)
    await sendSpeakerInvitationEmail(event, email)
    return true
  }
  catch (error) {
    console.error('Speaker invitation was not sent:', (error as Error).message)
    // Lets the next save send it again.
    await queryDb(db => db.update(proposals).set({ invitedSpeaker: previous })
      .where(and(eq(proposals.id, proposalId), eq(proposals.invitedSpeaker, email)))).catch(() => {})
    return false
  }
}
