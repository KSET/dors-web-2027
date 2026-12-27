<template>
  <p class="error-text">
    <slot />
  </p>
</template>

<style scoped>
.error-text {
  color: var(--error);
}
</style>
