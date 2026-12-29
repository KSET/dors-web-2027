<script setup lang="ts">
useHead({ title: 'Propose a talk' })

const { form, errors: laterErrors } = useProposalForm()
const uploading = useUploading()
const draft = useDraftButton()
const { pending, message, fields, submit } = useFormSubmit(async () => {
  requireUploadsDone(uploading)
  validate(generalSchema, form.value)
  await navigateTo('/open-call/additional')
})
const errors = computed(() => ({ ...laterErrors.value, ...draft.fields.value, ...fields.value }))

const tracks = conference.tracks.map(({ id, name, open }) => ({
  value: id,
  label: open ? name : `${name} (closed)`,
  disabled: !open,
}))
</script>

<template>
  <form class="column" novalidate @submit.prevent="submit">
    <UiPageIntro title="Hey, nice to meet you!">
      <p>
        We’re glad that you want to contribute to DORS with your proposal. Let’s
        get started, this won’t take long.
      </p>
      <UiErrorText v-if="!proposalsOpen()">
        The submission deadline has passed, so proposals can no longer be saved.
      </UiErrorText>
    </UiPageIntro>
    <div class="fields">
      <UiFormField v-model="form.title" name="title" label="Proposal Title" type="text" maxlength="200" autocomplete="off" placeholder="Enter a title…" :error="errors.title" />
      <UiSelectField v-model="form.track" name="track" label="Track" placeholder="Choose a track" :options="tracks" :error="errors.track">
        <template #before>
          Note that you cannot choose tracks that have closed their call for participation.
        </template>
      </UiSelectField>
      <UiMarkdownField v-model="form.abstract" name="abstract" label="Abstract" :maxlength="5000" placeholder="Describe your talk…" :error="errors.abstract">
        <template #note>
          Please make sure to include links to the projects you mention. This helps
          us build an idea of the project, community and submitter involvement. They
          are also very relevant for the visitors of DORS.
        </template>
      </UiMarkdownField>
      <UiMarkdownField v-model="form.notes" name="notes" label="Submission Notes" :maxlength="5000" placeholder="Enter anything else we should know…" optional :error="errors.notes">
        <template #note>
          These notes are meant for the organiser and won’t be made public.
        </template>
      </UiMarkdownField>
      <UiFileField v-model="form.image" name="image" label="Session Image" kind="session-image" optional :error="errors.image">
        <template #note>
          Use this if you want an illustration to go with your proposal. Please do
          not upload files larger than {{ MAX_UPLOAD_MB }}MB!
        </template>
      </UiFileField>
      <UiFormField v-model="form.additionalSpeaker" name="additionalSpeaker" label="Additional Speaker" type="email" maxlength="254" autocomplete="off" placeholder="Enter their email address…" optional :error="errors.additionalSpeaker">
        <template #note>
          If you have an additional speaker, please add their email address here,
          and we will invite them to create an account.
        </template>
      </UiFormField>
    </div>
    <FormMessages :status="draft.status.value" :message="message || draft.message.value" />
    <FormActions :pending="pending" pending-label="Checking…">
      <DraftButton :label="draft.label.value" :pending="draft.pending.value" @save="draft.submit" />
    </FormActions>
  </form>
</template>
