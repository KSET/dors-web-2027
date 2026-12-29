<script setup lang="ts">
useHead({ title: 'Additional information' })

const { form, errors: laterErrors, loadContact } = useProposalForm()
const { loggedIn } = useUserSession()
const uploading = useUploading()
const draft = useDraftButton()
const { pending, message, fields, submit } = useFormSubmit(async () => {
  requireUploadsDone(uploading)
  validate(additionalSchema.extend(contactSchema.shape), form.value)
  await navigateTo(loggedIn.value ? '/open-call/profile' : '/open-call/account')
})
const errors = computed(() => ({ ...laterErrors.value, ...draft.fields.value, ...fields.value }))

// Without it, the fields stay as they are and saving leaves the empty ones of the profile alone.
onMounted(() => loadContact().catch(() => {}))
</script>

<template>
  <form class="column" novalidate @submit.prevent="submit">
    <UiPageIntro title="Tell us more!">
      <p>Before we can save your proposal, we have some more questions for you.</p>
    </UiPageIntro>
    <section class="section">
      <h2 class="small">
        About your proposal
      </h2>
      <div class="fields">
        <UiFormField v-model="form.licences" name="licences" label="Software licence(s)" type="text" maxlength="300" autocomplete="off" placeholder="Enter the licences…" :error="errors.licences">
          <template #note>
            If your presentation concerns specific software projects, please indicate
            the main software licences that they use, e.g. GPLv3, otherwise enter
            ‘None’
          </template>
        </UiFormField>
        <UiFileField v-model="form.reviewMaterial" name="reviewMaterial" label="Extra review material" kind="review-material" optional optional-label="Optional, only shown to reviewers" :error="errors.reviewMaterial">
          <template #note>
            Optional extra uploads for reviewing, which will not be published when
            the talk is scheduled. Please do not upload files larger than {{ MAX_UPLOAD_MB }}MB!
          </template>
        </UiFileField>
      </div>
      <UiCheckbox v-model="form.recordingConsent" name="recordingConsent" label="All presentations will be recorded and made available under Creative Commons licences, CC-BY-SA or CC-BY. Please confirm that you agree to this." required :error="errors.recordingConsent" />
      <UiCheckbox v-model="form.conductConsent" name="conductConsent" label="I have read the DORS Code of Conduct and agree to abide by it." required :error="errors.conductConsent">
        <template v-if="conference.codeOfConductUrl" #note>
          <a class="conduct" :href="conference.codeOfConductUrl" target="_blank" rel="noopener">{{ conference.codeOfConductUrl }}</a>
        </template>
      </UiCheckbox>
    </section>
    <section class="section">
      <h2>About yourself</h2>
      <ContactFields v-model:matrix-id="form.matrixId" v-model:contact-details="form.contactDetails" :errors="errors" />
    </section>
    <FormMessages :status="draft.status.value" :message="message || draft.message.value" />
    <FormActions back="/open-call" :pending="pending" pending-label="Checking…">
      <DraftButton :label="draft.label.value" :pending="draft.pending.value" @save="draft.submit" />
    </FormActions>
  </form>
</template>

<style scoped>
.conduct {
  text-decoration: underline;
}
</style>
