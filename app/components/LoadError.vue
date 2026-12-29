<script setup lang="ts">
defineProps<{ title: string }>()
const emit = defineEmits<{ retry: [] }>()
</script>

<template>
  <div class="column">
    <UiPageIntro :title="title">
      <UiErrorText role="alert">
        <slot />
      </UiErrorText>
    </UiPageIntro>
    <div>
      <UiButton @click="emit('retry')">
        Try again
      </UiButton>
    </div>
  </div>
</template>
