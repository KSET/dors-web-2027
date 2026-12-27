<script setup lang="ts">
import { NuxtLink } from '#components'

withDefaults(defineProps<{
  variant?: 'secondary' | 'primary' | 'borderless'
  to?: string
  external?: boolean
  type?: 'button' | 'submit'
}>(), { variant: 'secondary', type: 'button' })
</script>

<template>
  <NuxtLink v-if="to" class="control button" :class="variant" :to="to" :external="external" :prefetch="!external">
    <slot />
  </NuxtLink>
  <button v-else class="control button" :class="variant" :type="type">
    <slot />
  </button>
</template>

<style scoped>
.button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
}
.button:active {
  --glow: var(--glow-highlight);
  border-color: var(--stroke-highlight);
}
.button:focus-visible {
  outline: 2px solid var(--white);
  outline-offset: 3px;
}
.button:disabled {
  --glow: 0%;
  border-color: var(--stroke-light);
  opacity: 0.5;
  cursor: not-allowed;
}

.borderless,
.primary {
  border: 0;
}

.primary {
  color: var(--black);
  background: var(--white);
}
.primary:hover,
.primary:active {
  box-shadow: 0 0 0 2px var(--stroke-highlight), 0 0 15px rgb(255 255 255 / 25%);
}
.primary:active,
.primary[aria-disabled='true'] {
  opacity: 0.5;
}
.primary[aria-disabled='true'] {
  box-shadow: none;
  cursor: progress;
}
.primary:disabled {
  box-shadow: none;
  opacity: 0.25;
}
</style>
