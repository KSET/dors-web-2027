<script setup lang="ts">
defineProps<{ pending: boolean, status: string, message: string }>()
</script>

<template>
  <div class="save">
    <FormMessages :status="status" :message="message" />
    <UiButton type="submit" :aria-disabled="pending || undefined">
      {{ pending ? 'Saving…' : 'Save' }}
      <UiIcon v-if="!pending" name="check" />
    </UiButton>
  </div>
</template>

<style scoped>
.save {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 16px;
}
</style>
