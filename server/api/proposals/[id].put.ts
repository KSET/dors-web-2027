import { defineEventHandler } from 'nuxt/server'

export default defineEventHandler(async event => saveProposal(event, await requireAccount(event), proposalId(event)))
