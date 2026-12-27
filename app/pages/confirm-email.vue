<script setup lang="ts">
useHead({ title: 'Confirm your email' })

const form = reactive({ token: String(useRoute().query.token ?? ''), password: '' })
const { pending, message, fields, submit } = useAuthForm('/api/auth/confirm', form)
</script>

<template>
  <AuthForm title="Confirm your email" :pending="pending" pending-label="Confirming…" :message="message" @submit="submit">
    <p>Enter the password you chose when you created your account.</p>
    <UiFormField v-model="form.password" name="password" label="Password" type="password" autocomplete="current-password" placeholder="Enter your password…" :error="fields.password" />
  </AuthForm>
</template>
