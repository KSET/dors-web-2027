<script setup lang="ts">
defineProps<{ back?: string }>()

const form = reactive({ email: '', password: '' })
const { pending, message, fields, submit } = useAuthForm('/api/auth/login', form)
</script>

<template>
  <AuthForm title="Log in with email" :back="back" :pending="pending" pending-label="Logging in…" :message="message" @submit="submit">
    <UiFormField v-model="form.email" name="email" label="Email address" type="email" autocomplete="username" placeholder="Enter your email address…" :error="fields.email" />
    <UiFormField v-model="form.password" name="password" label="Password" type="password" autocomplete="current-password" placeholder="Enter your password…" :error="fields.password" />
    <p>
      <NuxtLink to="/forgot-password">Forgot your password?</NuxtLink>
    </p>
    <template #actions>
      <slot />
    </template>
  </AuthForm>
</template>

<style scoped>
a {
  color: inherit;
}
</style>
