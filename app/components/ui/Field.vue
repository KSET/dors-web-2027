<script setup lang="ts">
const props = defineProps<{
  name: string
  label: string
  // For screen readers only. Use the note slot for visible help.
  hint?: string
  error?: string
  optional?: boolean
  optionalLabel?: string
  // Set when the field has several controls, so its label belongs to all of them.
  group?: boolean
}>()
const slots = defineSlots<{
  default: (props: { describedBy: string | undefined }) => unknown
  before?: () => unknown
  note?: () => unknown
  error?: () => unknown
}>()

const describedBy = computed(() => [
  (slots.before || slots.note) && `${props.name}-note`,
  props.hint && `${props.name}-hint`,
  props.error && `${props.name}-error`,
].filter(Boolean).join(' ') || undefined)
</script>

<template>
  <div class="field" :role="group ? 'group' : undefined" :aria-labelledby="group ? `${name}-label` : undefined" :aria-describedby="group ? describedBy : undefined">
    <div class="label">
      <span v-if="group" :id="`${name}-label`">{{ label }}</span>
      <label v-else :id="`${name}-label`" :for="name">{{ label }}</label>
      <span v-if="optional" class="muted">({{ optionalLabel ?? 'Optional' }})</span>
    </div>
    <p v-if="$slots.before" :id="`${name}-note`" class="muted">
      <slot name="before" />
    </p>
    <slot :described-by="describedBy" />
    <p v-if="$slots.note" :id="`${name}-note`" class="muted">
      <slot name="note" />
    </p>
    <span v-if="hint" :id="`${name}-hint`" class="visually-hidden">{{ hint }}</span>
    <UiErrorText v-if="error" :id="`${name}-error`">
      {{ error }}
      <slot name="error" />
    </UiErrorText>
  </div>
</template>

<style scoped>
.field {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
}
.label {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
</style>
