<script setup lang="ts">
defineOptions({ inheritAttrs: false })

const props = defineProps<{
  name: string
  label: string
  error?: string
  required?: boolean
}>()
const model = defineModel<boolean>({ required: true })
const slots = defineSlots<{ note?: () => unknown }>()

const describedBy = computed(() => [
  slots.note && `${props.name}-note`,
  props.error && `${props.name}-error`,
].filter(Boolean).join(' ') || undefined)
</script>

<template>
  <div class="field">
    <label>
      <input
        :id="name"
        v-model="model"
        v-bind="$attrs"
        class="control"
        type="checkbox"
        :name="name"
        :required="required"
        :aria-invalid="error ? true : undefined"
        :aria-describedby="describedBy"
      >
      <span>{{ label }}</span>
    </label>
    <p v-if="$slots.note" :id="`${name}-note`" class="muted">
      <slot name="note" />
    </p>
    <UiErrorText v-if="error" :id="`${name}-error`">
      {{ error }}
    </UiErrorText>
  </div>
</template>

<style scoped>
.field {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
}
label {
  display: flex;
  align-items: center;
  gap: 8px;
  letter-spacing: -0.02em;
  cursor: pointer;
}
input {
  display: grid;
  flex: none;
  place-items: center;
  width: 32px;
  height: 32px;
  margin: 0;
  padding: 0;
  appearance: none;
  cursor: inherit;
}
input:checked::before {
  content: '';
  width: 12px;
  height: 12px;
  background: linear-gradient(#0084ff, #004f99);
}
label:hover input {
  --glow: var(--glow-default);
  border-color: var(--stroke-medium);
}
label:active input {
  --glow: var(--glow-highlight);
  border-color: var(--stroke-highlight);
}
input[aria-invalid='true'] {
  border-color: var(--error);
}
input:focus-visible {
  outline: 2px solid var(--white);
  outline-offset: 3px;
}
</style>
