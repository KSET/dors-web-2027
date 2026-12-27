<script setup lang="ts">
definePageMeta({ middleware: 'guest' })
useHead({ title: 'Reset your password' })

const form = reactive({ email: '' })
const sent = ref(false)
const { pending, message, fields, submit } = useAuthForm('/api/auth/forgot-password', form, () => {
  sent.value = true
})
</script>

<template>
  <div v-if="sent" class="column">
    <h1>Check your inbox</h1>
    <p role="status">
      If {{ form.email }} has an account, we sent it a link. Open it within 1
      hour to choose a new password. If it does not arrive, check your spam
      folder.
    </p>
    <div>
      <UiButton @click="sent = false">
        Change the email or send again
      </UiButton>
    </div>
  </div>
  <AuthForm v-else title="Reset your password" :pending="pending" pending-label="Sending…" :message="message" @submit="submit">
    <p>Enter the email address of your account. We will send you a link to choose a new password.</p>
    <UiFormField v-model="form.email" name="email" label="Email address" type="email" autocomplete="username" placeholder="Enter your email address…" :error="fields.email" />
  </AuthForm>
</template>
