<script setup lang="ts">
defineProps<{
  name: string
  label: string
  placeholder: string
  options: { value: string, label: string, disabled?: boolean }[]
  error?: string
}>()
const model = defineModel<string>({ required: true })
</script>

<template>
  <UiField :name="name" :label="label" :error="error">
    <template v-if="$slots.before" #before>
      <slot name="before" />
    </template>
    <template #default="{ describedBy }">
      <div class="select">
        <select
          :id="name"
          v-model="model"
          class="control input"
          :class="{ empty: !model }"
          :name="name"
          required
          :aria-invalid="error ? true : undefined"
          :aria-describedby="describedBy"
        >
          <option value="" disabled>
            {{ placeholder }}
          </option>
          <option v-for="option in options" :key="option.value" :value="option.value" :disabled="option.disabled">
            {{ option.label }}
          </option>
        </select>
        <UiIcon name="chevron-down" />
      </div>
    </template>
  </UiField>
</template>

<style scoped>
.select {
  position: relative;
}
select {
  padding-right: 42px;
  appearance: none;
  cursor: pointer;
}
option {
  color: var(--white);
  background: var(--black);
}
option:disabled {
  color: var(--muted);
}
svg {
  position: absolute;
  top: 9px;
  right: 10px;
  pointer-events: none;
}
.empty:not(:hover, :focus),
.empty:not(:hover, :focus) + svg {
  color: var(--muted);
}
select:open + svg {
  rotate: 180deg;
}
</style>
