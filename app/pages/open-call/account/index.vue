<script setup lang="ts">
definePageMeta({ middleware: 'proposing' })
useHead({ title: 'Account' })

const error = useGoogleError()
const draft = useDraftButton()
</script>

<template>
  <div class="column">
    <UiPageIntro title="That’s it!">
      <p>
        We now just need a way to contact you. To create your proposal, you need
        an account on this page. This not only gives us a way to contact you, it
        also gives you the possibility to edit your proposal or to view its
        current state.
      </p>
      <UiErrorText v-if="error" role="alert">
        {{ error }}
      </UiErrorText>
    </UiPageIntro>
    <LoginChoices email-path="/open-call/account/login" register-path="/open-call/account/register" />
    <FormMessages :status="draft.status.value" :message="draft.message.value" />
    <FormActions back="/open-call/additional">
      <DraftButton :label="draft.label.value" :pending="draft.pending.value" @save="draft.submit" />
      <!-- Logging in continues the form, so this button only shows where it leads. -->
      <template #submit>
        <UiButton class="wide" disabled>
          Continue
          <UiIcon name="check" />
        </UiButton>
        <UiButton class="narrow" variant="primary" disabled>
          Continue
          <UiIcon name="arrow-right" />
        </UiButton>
      </template>
    </FormActions>
  </div>
</template>

<style scoped>
.wide {
  display: none;
}
@media (min-width: 768px) {
  .wide {
    display: inline-flex;
  }
  .narrow {
    display: none;
  }
}
</style>
