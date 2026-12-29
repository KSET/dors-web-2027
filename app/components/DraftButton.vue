<script setup lang="ts">
defineProps<{ label: string, pending: boolean }>()
const emit = defineEmits<{ save: [] }>()
const saving = useProposalSaving()
</script>

<template>
  <UiButton :aria-disabled="saving || undefined" @click="emit('save')">
    {{ pending ? 'Saving…' : label }}
    <UiIcon v-if="!pending" name="paperclip" />
  </UiButton>
</template>
