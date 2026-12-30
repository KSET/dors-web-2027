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
      <template v-if="message === SESSION_ENDED">
        {{ message }} <LoginAgainLink />
      </template>
      <template v-else>
        {{ message }}
      </template>
    </UiErrorText>
  </div>
</template>

<style scoped>
.messages:not(:has(> :not(:empty))) {
  position: absolute;
}
</style>
