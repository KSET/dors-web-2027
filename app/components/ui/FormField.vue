<script setup lang="ts">
defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  name: string
  label: string
  hint?: string
  error?: string
  required?: boolean
}>(), { required: true })
const model = defineModel<string>({ required: true })

// Hydration resets email and password fields, so restore what was typed before it.
let typedEarly = ''
const vKeepTyped = {
  created(input: HTMLInputElement) {
    typedEarly = input.value
  },
}
onMounted(() => {
  if (typedEarly && !model.value) model.value = typedEarly
})

const describedBy = computed(() => [
  props.hint && `${props.name}-hint`,
  props.error && `${props.name}-error`,
].filter(Boolean).join(' ') || undefined)
</script>

<template>
  <div class="field">
    <label :for="name">{{ label }}</label>
    <input
      :id="name"
      v-model="model"
      v-keep-typed
      v-bind="$attrs"
      class="control"
      :name="name"
      :required="required"
      :aria-invalid="error ? true : undefined"
      :aria-describedby="describedBy"
    >
    <span v-if="hint" :id="`${name}-hint`" class="visually-hidden">{{ hint }}</span>
    <UiErrorText v-if="error" :id="`${name}-error`">
      {{ error }}
    </UiErrorText>
  </div>
</template>

<style scoped>
.field {
  display: grid;
  gap: 8px;
}
input {
  width: 100%;
}
input::placeholder {
  color: var(--white);
  opacity: 0.5;
}
input:focus {
  --glow: 0%;
  border-color: var(--stroke-highlight);
  outline: 2px solid transparent;
}
input[aria-invalid='true'] {
  border-color: var(--error);
}
input[aria-invalid='true']:focus {
  outline: 2px solid var(--stroke-highlight);
  outline-offset: 2px;
}
input:autofill {
  -webkit-text-fill-color: var(--white);
  box-shadow: inset 0 0 0 100px var(--black);
  caret-color: var(--white);
}
</style>
