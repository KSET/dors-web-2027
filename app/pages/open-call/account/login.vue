<script setup lang="ts">
definePageMeta({ middleware: 'proposing' })
useHead({ title: 'Log in with email' })

const draft = useDraftButton()
</script>

<template>
  <div>
    <LoginForm back="/open-call/account">
      <DraftButton :label="draft.label.value" :pending="draft.pending.value" @save="draft.submit" />
    </LoginForm>
    <FormMessages class="messages" :status="draft.status.value" :message="draft.message.value" />
  </div>
</template>

<style scoped>
.messages {
  padding-top: 32px;
}
</style>
