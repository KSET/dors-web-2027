<script setup lang="ts">
definePageMeta({ middleware: 'guest' })
useHead({ title: 'Log in or sign up' })

const errors: Record<string, string> = {
  'email-taken': 'An account with your Google email address already exists. Log in with email instead.',
  'google': 'Google login did not work. Try again, or log in with email.',
}
const route = useRoute()
const error = computed(() => errors[String(route.query.error)])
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
    <div class="choices">
      <div class="google">
        <UiButton to="/auth/google" external aria-describedby="google-note">
          Continue with Google
          <UiIcon name="google" />
        </UiButton>
        <span id="google-note" class="note">(Recommended)</span>
      </div>
      <UiButton to="/login/email">
        Log in with email
      </UiButton>
      <UiButton to="/register">
        Create an account with email
      </UiButton>
    </div>
    <div>
      <!-- A full page load: the coming-soon page ships without scripts. -->
      <UiButton to="/" external>
        Back
      </UiButton>
    </div>
  </div>
</template>

<style scoped>
.choices {
  display: grid;
  gap: 8px;
}
.google {
  display: grid;
  gap: 8px;
  padding-bottom: 32px;
}
.note {
  text-align: center;
  opacity: 0.5;
}
@media (min-width: 768px) {
  .choices {
    justify-items: start;
  }
  .google {
    display: flex;
    align-items: center;
    padding-bottom: 0;
  }
}
</style>
