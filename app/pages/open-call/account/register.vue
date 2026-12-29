<script setup lang="ts">
definePageMeta({ middleware: 'proposing' })
useHead({ title: 'Create an account with email' })

const draft = useDraftButton()
</script>

<template>
  <div>
    <RegisterForm back="/open-call/account">
      <DraftButton :label="draft.label.value" :pending="draft.pending.value" @save="draft.submit" />
    </RegisterForm>
    <FormMessages class="messages" :status="draft.status.value" :message="draft.message.value" />
  </div>
</template>

<style scoped>
.messages {
  padding-top: 32px;
}
</style>
