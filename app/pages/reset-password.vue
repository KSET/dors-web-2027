<script setup lang="ts">
useHead({ title: 'Choose a new password' })

const form = reactive({ token: String(useRoute().query.token ?? ''), password: '', passwordRepeat: '' })
const { pending, message, fields, submit } = useAuthForm('/api/auth/reset-password', form)
</script>

<template>
  <AuthForm title="Choose a new password" :pending="pending" pending-label="Saving…" :message="message" @submit="submit">
    <UiFormField v-model="form.password" name="password" label="New password" type="password" autocomplete="new-password" placeholder="At least 12 characters" hint="Use at least 12 characters." :error="fields.password" />
    <UiFormField v-model="form.passwordRepeat" name="passwordRepeat" label="New password (repeated)" type="password" autocomplete="new-password" placeholder="Repeat your password…" :error="fields.passwordRepeat" />
  </AuthForm>
</template>
