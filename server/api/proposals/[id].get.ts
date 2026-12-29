import { defineEventHandler } from 'nuxt/server'

export default defineEventHandler(async (event) => {
  const user = await requireAccount(event)
  const { proposal, image, reviewMaterial } = await findProposal(user.id, proposalId(event))
  const { id, state, updatedAt, title, track, abstract, notes, additionalSpeaker, licences, recordingConsent, conductConsent } = proposal
  return { id, state, updatedAt, title, track, abstract, notes, additionalSpeaker, licences, recordingConsent, conductConsent, image, reviewMaterial }
})
