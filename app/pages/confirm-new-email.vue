<script setup lang="ts">
useHead({ title: 'Confirm your new email' })

const token = String(useRoute().query.token ?? '')
const done = ref(false)
const { pending, message, submit } = useFormSubmit(async () => {
  await $fetch('/api/auth/confirm-new-email', { method: 'POST', body: { token } })
  done.value = true
})
</script>

<template>
  <div v-if="done" class="column">
    <UiPageIntro title="Email changed">
      <p role="status">
        From now on, use your new email address to log in.
      </p>
    </UiPageIntro>
    <div>
      <UiButton to="/account">
        Your account
      </UiButton>
    </div>
  </div>
  <AuthForm v-else title="Confirm your new email" back="/account" :pending="pending" pending-label="Confirming…" :message="message" @submit="submit">
    <p>Continue to use this email address for your DORS 2027 account.</p>
  </AuthForm>
</template>
