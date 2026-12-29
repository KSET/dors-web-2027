<script setup lang="ts">
defineProps<{ status?: string, message?: string }>()
</script>

<template>
  <!-- Always in the page, so that screen readers announce changes. -->
  <div class="messages">
    <p role="status">
      {{ status }}
    </p>
    <UiErrorText role="alert">
      {{ message }}
      <LoginAgainLink v-if="message === SESSION_ENDED" />
    </UiErrorText>
  </div>
</template>

<style scoped>
.messages:not(:has(> :not(:empty))) {
  position: absolute;
}
</style>
