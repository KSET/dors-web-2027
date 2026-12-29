<script setup lang="ts">
defineProps<{
  title: string
  pending: boolean
  pendingLabel: string
  message?: string
  back?: string
}>()
const emit = defineEmits<{ submit: [] }>()
const proposing = useProposing()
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
    <FormActions :back="back ?? (proposing ? '/open-call/account' : '/login')" :pending="pending" :pending-label="pendingLabel">
      <slot name="actions" />
    </FormActions>
  </form>
</template>

<style scoped>
.form-message:empty {
  position: absolute;
}
</style>
