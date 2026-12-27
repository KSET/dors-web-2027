<script setup lang="ts">
defineProps<{ title: string }>()
</script>

<template>
  <div class="intro">
    <h1>{{ title }}</h1>
    <slot />
  </div>
</template>

<style scoped>
.intro {
  display: grid;
  gap: 16px;
}
</style>
