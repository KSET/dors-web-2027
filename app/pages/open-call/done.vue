<script setup lang="ts">
definePageMeta({ middleware: 'auth' })
useHead({ title: 'Done!' })

const route = useRoute()
const { startNew } = useProposalForm()
const { data: proposals, error, refresh } = await useFetch('/api/proposals', { key: 'proposals' })
await useEndedSession(error, '/login')
</script>

<template>
  <div v-if="proposals" class="column">
    <UiPageIntro title="Done!">
      <p>
        Congratulations, you’ve submitted your proposal!
        <template v-if="proposalsOpen()">
          You can continue to make changes to it up to the submission deadline,
          and you will be notified of any changes or questions.
        </template>
        <template v-else>
          The submission deadline has passed, so it can no longer be changed.
          You will be notified of any changes or questions.
        </template>
      </p>
      <UiErrorText v-if="route.query.invitation === 'failed'" role="alert">
        We could not email an invitation to your additional speaker. To send it
        again, edit the proposal and save it in a few minutes.
      </UiErrorText>
    </UiPageIntro>
    <ProposalsTable :proposals="proposals" />
    <div class="new">
      <UiButton @click="startNew">
        Create a new proposal
      </UiButton>
    </div>
  </div>
  <LoadError v-else title="Your proposals" @retry="refresh()">
    Your proposals could not be loaded. Try again in a few minutes.
  </LoadError>
</template>

<style scoped>
.new {
  display: grid;
}
@media (min-width: 768px) {
  .new {
    justify-items: start;
  }
}
</style>
