<script setup lang="ts">
definePageMeta({ middleware: 'proposal-account' })
useHead({ title: 'Profile' })

const { form, restore, save, reset } = useProposalForm()
const { loggedIn } = useUserSession()
const { data, error, refresh, profile, edits, saveProfile } = await useProfile()
await useEndedSession(error, '/open-call/account')
const proposing = useProposing()
const saving = useProposalSaving()
const draft = useDraftButton(saveProfile)

const { pending, message, fields, submit } = useFormSubmit(async () => {
  const submitted = form.value
  await saveProfile()
  if (form.value !== submitted) return
  const { invitationFailed } = await save(true)
  // Another proposal was opened in the meantime, so leave that one alone.
  if (form.value !== submitted) return
  await reset()
  await navigateTo({ path: '/open-call/done', query: invitationFailed ? { invitation: 'failed' } : {} })
}, saving)
const errors = computed(() => ({ ...draft.fields.value, ...fields.value }))

onMounted(() => {
  // The Account step still needs it if the session ended.
  if (loggedIn.value) proposing.value = null
  // Going to another step must not lose what was typed here.
  restore()
  const { availability, ...others } = form.value.profileEdits
  Object.assign(profile.value, others)
  // The conference times can change after someone marked them.
  if (availability) profile.value.availability = availability.filter(slot => allSlots.includes(slot))
  watch(edits, (value) => {
    form.value.profileEdits = value
  })
})
</script>

<template>
  <form v-if="data" class="column" novalidate @submit.prevent="submit">
    <UiPageIntro title="Tell us something about yourself!">
      <p>
        This information will be publicly displayed next to your session—you can
        always edit it for as long as proposals are still open.
      </p>
    </UiPageIntro>
    <ProfileFields v-model="profile" :errors="errors" />
    <FormMessages :status="draft.status.value" :message="message || draft.message.value" />
    <FormActions back="/open-call/additional" :pending="pending" :blocked="saving" pending-label="Submitting…">
      <DraftButton :label="draft.label.value" :pending="draft.pending.value" @save="draft.submit" />
    </FormActions>
  </form>
  <LoadError v-else title="Profile" @retry="refresh()">
    Your profile could not be loaded. Try again in a few minutes.
  </LoadError>
</template>
