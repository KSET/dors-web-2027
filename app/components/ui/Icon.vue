<script setup lang="ts">
const paths = {
  'arrow-right': 'M4 11h12.17l-3.24-3.24 1.41-1.42L20 12l-5.66 5.66-1.41-1.42L16.17 13H4z',
  'google': 'M17.64 6.1A8 8 0 1 0 12.19 20c4.71 0 7.82-3.3 7.82-7.73 0-.57-.05-1.17-.14-1.72h-7.68v3.11h4.39c-.38 1.94-2.08 3.18-4.39 3.18a4.82 4.82 0 1 1 3.11-8.48z',
}

defineProps<{ name: keyof typeof paths }>()
</script>

<template>
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path :d="paths[name]" />
  </svg>
</template>
