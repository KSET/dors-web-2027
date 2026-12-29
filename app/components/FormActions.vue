<script setup lang="ts">
defineProps<{
  back?: string
  pending?: boolean
  pendingLabel?: string
  blocked?: boolean
}>()
</script>

<template>
  <div class="actions">
    <UiButton v-if="back" :to="back">
      Back
    </UiButton>
    <div class="forward">
      <slot />
      <slot name="submit">
        <UiButton variant="primary" type="submit" :aria-disabled="pending || blocked || undefined">
          {{ pending ? pendingLabel : 'Continue' }}
          <UiIcon v-if="!pending" name="arrow-right" />
        </UiButton>
      </slot>
    </div>
  </div>
</template>

<style scoped>
.actions {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 32px;
}
.forward {
  display: grid;
  gap: 8px;
  width: 100%;
}
@media (min-width: 768px) {
  .actions {
    flex-direction: row;
    justify-content: space-between;
  }
  .forward {
    display: flex;
    gap: 24px;
    width: auto;
    margin-left: auto;
  }
}
</style>
