<script setup lang="ts">
definePageMeta({ middleware: ['guest', 'not-proposing'] })
useHead({ title: 'Log in or sign up' })

const error = useGoogleError()
</script>

<template>
  <div class="column">
    <UiPageIntro title="Log in or sign up">
      <p>
        You need an account to propose a talk for DORS 2027. It gives us a way
        to contact you, and it lets you edit your proposals and view their
        current state.
      </p>
      <UiErrorText v-if="error" role="alert">
        {{ error }}
      </UiErrorText>
    </UiPageIntro>
    <LoginChoices email-path="/login/email" register-path="/register" />
    <div>
      <!-- A full page load: the coming-soon page ships without scripts. -->
      <UiButton to="/" external>
        Back
      </UiButton>
    </div>
  </div>
</template>
