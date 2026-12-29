<script setup lang="ts">
defineOptions({ inheritAttrs: false })

withDefaults(defineProps<{
  name: string
  label: string
  hint?: string
  error?: string
  required?: boolean
  optional?: boolean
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
</script>

<template>
  <UiField :name="name" :label="label" :hint="hint" :error="error" :optional="optional">
    <template #default="{ describedBy }">
      <input
        :id="name"
        v-model="model"
        v-keep-typed
        v-bind="$attrs"
        class="control input"
        :name="name"
        :required="required && !optional"
        :aria-invalid="error ? true : undefined"
        :aria-describedby="describedBy"
      >
    </template>
    <template v-if="$slots.note" #note>
      <slot name="note" />
    </template>
  </UiField>
</template>

<style scoped>
input:autofill {
  -webkit-text-fill-color: var(--white);
  box-shadow: inset 0 0 0 100px var(--black);
  caret-color: var(--white);
}
</style>
