<script setup lang="ts">
defineProps<{
  title: string
  pending: boolean
  pendingLabel: string
  message?: string
}>()
const emit = defineEmits<{ submit: [] }>()
</script>

<template>
  <!-- method="post" keeps passwords out of the URL if submitted before the page is interactive. -->
  <form class="column" method="post" novalidate :aria-busy="pending" @submit.prevent="emit('submit')">
    <h1>{{ title }}</h1>
    <div class="fields">
      <UiErrorText class="form-message" role="alert">
        {{ message }}
      </UiErrorText>
      <slot />
    </div>
    <div class="actions">
      <UiButton to="/login">
        Back
      </UiButton>
      <UiButton class="submit" variant="primary" type="submit" :aria-disabled="pending || undefined">
        {{ pending ? pendingLabel : 'Continue' }}
        <UiIcon v-if="!pending" name="arrow-right" />
      </UiButton>
    </div>
  </form>
</template>

<style scoped>
.fields {
  display: grid;
  gap: 32px;
}
.form-message:empty {
  position: absolute;
}
.actions {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 32px;
}
.submit {
  width: 100%;
}
@media (min-width: 768px) {
  .actions {
    flex-direction: row;
    justify-content: space-between;
  }
  .submit {
    width: auto;
  }
}
</style>
