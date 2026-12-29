<script setup lang="ts">
defineProps<{ emailPath: string, registerPath: string }>()
</script>

<template>
  <div class="choices">
    <div class="google">
      <UiButton to="/auth/google" external aria-describedby="google-note">
        Continue with Google
        <UiIcon name="google" />
      </UiButton>
      <span id="google-note" class="note">(Recommended)</span>
    </div>
    <UiButton :to="emailPath">
      Log in with email
    </UiButton>
    <UiButton :to="registerPath">
      Create an account with email
    </UiButton>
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
