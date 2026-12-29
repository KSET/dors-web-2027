<script setup lang="ts">
import type { IconName } from './ui/Icon.vue'

defineProps<{ current: number }>()

const steps: { label: string, icon: IconName }[] = [
  { label: 'General', icon: 'file' },
  { label: 'Additional information', icon: 'script' },
  { label: 'Account', icon: 'badge' },
  { label: 'Profile', icon: 'person' },
  { label: 'Done!', icon: 'thumb' },
]
</script>

<template>
  <div class="stepper" :style="{ '--current': current }">
    <ol aria-label="Steps">
      <li v-for="({ label, icon }, i) in steps" :key="label" :aria-current="i === current ? 'step' : undefined">
        <span class="box">
          <UiIcon :name="icon" />
        </span>
        <span class="label">{{ label }}</span>
      </li>
    </ol>
  </div>
</template>

<style scoped>
/* On small screens the current step is in the middle and the rest fades out at the edges. */
.stepper {
  --step: 200px;
  --box: 24px;
  position: relative;
  height: 55px;
  margin-inline: -24px;
  overflow: hidden;
}
.stepper::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, var(--black), transparent 25% 75%, var(--black));
}
ol {
  position: relative;
  display: grid;
  grid-template-columns: repeat(5, var(--step));
  width: calc(5 * var(--step));
  margin: 0;
  padding: 0;
  list-style: none;
  translate: calc(50vw - (var(--current) + 0.5) * var(--step));
}
ol::before {
  content: '';
  position: absolute;
  top: calc(var(--box) / 2);
  right: calc(var(--step) / 2);
  left: calc(var(--step) / 2);
  height: 2px;
  background: var(--white);
}
li {
  position: relative;
  display: grid;
  justify-items: center;
  gap: 8px;
  text-align: center;
}
.box {
  --glow: 0%;
  display: grid;
  place-items: center;
  width: var(--box);
  height: var(--box);
  background: radial-gradient(100% 100% at 50% 100%, rgb(255 255 255 / var(--glow)), transparent) border-box var(--black);
  border: 2px solid var(--stroke-medium);
}
.box::before {
  content: '';
  width: 12px;
  height: 12px;
  background: linear-gradient(var(--white) 55%, #b2b2b2);
}
.box svg {
  display: none;
}
li:not([aria-current]) .box::before,
li:not([aria-current]) :is(svg, .label) {
  opacity: 0.5;
}
[aria-current] .box {
  --glow: var(--glow-highlight);
  border-color: var(--stroke-highlight);
}
@media (min-width: 768px) {
  .stepper {
    --step: 20%;
    --box: 42px;
    height: auto;
    margin-inline: 0;
  }
  .stepper::after,
  .box::before {
    content: none;
  }
  ol {
    width: auto;
    translate: none;
  }
  ol::before {
    right: 10%;
    left: 10%;
  }
  .box svg {
    display: block;
  }
  [aria-current] .box {
    --glow: var(--glow-default);
  }
}
</style>
