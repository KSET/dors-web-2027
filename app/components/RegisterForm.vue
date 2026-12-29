<script setup lang="ts">
defineProps<{ back?: string }>()

const form = reactive({ name: '', email: '', password: '', passwordRepeat: '' })
const sent = ref(false)
const { pending, message, fields, submit } = useAuthForm('/api/auth/register', form, () => {
  sent.value = true
})
</script>

<template>
  <div v-if="sent" class="column">
    <h1>Check your inbox</h1>
    <p role="status">
      We sent an email to {{ form.email }}. Open the link in it within 24 hours
      to finish creating your account. If it does not arrive, check your spam
      folder.
    </p>
    <div>
      <UiButton @click="sent = false">
        Change the details or send again
      </UiButton>
    </div>
  </div>
  <AuthForm v-else title="Create an account with email" :back="back" :pending="pending" pending-label="Creating account…" :message="message" @submit="submit">
    <UiFormField v-model="form.name" name="name" label="Full Name (Display Name)" type="text" autocomplete="name" placeholder="Enter your full name…" :error="fields.name" />
    <UiFormField v-model="form.email" name="email" label="Email address" type="email" autocomplete="username" placeholder="Enter your email address…" :error="fields.email" />
    <UiFormField v-model="form.password" name="password" label="Password" type="password" autocomplete="new-password" placeholder="At least 8 characters" hint="Use at least 8 characters." :error="fields.password" />
    <UiFormField v-model="form.passwordRepeat" name="passwordRepeat" label="Password (repeated)" type="password" autocomplete="new-password" placeholder="Repeat your password…" :error="fields.passwordRepeat" />
    <template #actions>
      <slot />
    </template>
  </AuthForm>
</template>
