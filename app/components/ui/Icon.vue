<script setup lang="ts">
const fills = {
  'arrow-right': 'M4 11h12.17l-3.24-3.24 1.41-1.42L20 12l-5.66 5.66-1.41-1.42L16.17 13H4z',
  'google': 'M17.64 6.1A8 8 0 1 0 12.19 20c4.71 0 7.82-3.3 7.82-7.73 0-.57-.05-1.17-.14-1.72h-7.68v3.11h4.39c-.38 1.94-2.08 3.18-4.39 3.18a4.82 4.82 0 1 1 3.11-8.48z',
  'chevron-down': 'M11.81 16.62 6.15 10.96l1.62-1.61 4.04 4.04 4.04-4.04 1.61 1.61z',
}
const strokes = {
  check: 'M7.25 12l3.5 3.5 6-7.5',
  file: 'M16 1H3v22h18V6zM15 1v6h6',
  script: 'M1 23h18V7h4V1H5v16H1zM19 7V4M15 20v-3H5M8 7h8M8 11h8',
  badge: 'M15.086 4.5 12 1.414 8.914 4.5H4.5v4.414L1.414 12 4.5 15.086V19.5h4.414L12 22.586l3.086-3.086H19.5v-4.414L22.586 12 19.5 8.914V4.5z',
  person: 'M12 11.5a5 5 0 0 0 5-5v-5H7v5a5 5 0 0 0 5 5zM12 15C5 15 1.5 18 1.5 18v4.5h21V18S19 15 12 15z',
  thumb: 'M6 11v11M18 22H2V11h4L8.5 2h.9A3.6 3.6 0 0 1 13 5.6V9h9.589z',
  paperclip: 'M18.749 19l.002-11.25a6.75 6.75 0 0 0-13.5 0L5.249 18.5a4.5 4.5 0 0 0 9 0l.002-10.75a2.25 2.25 0 0 0-4.5 0L9.749 18.5',
  link: 'M16 8l-8 8M10 7l5.5-5.5 7 7L17 14M14 17l-5.5 5.5-7-7L7 10',
  pencil: 'M22.5 7.5 9 21H3v-6L16.5 1.5zM19.5 10.5l-9-9-6 6M3 21l-2 2',
}

export type IconName = keyof typeof fills | keyof typeof strokes

const props = defineProps<{ name: IconName }>()
const stroke = computed(() => strokes[props.name as keyof typeof strokes])
</script>

<template>
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path v-if="stroke" :d="stroke" stroke="currentColor" stroke-width="2" />
    <path v-else :d="fills[name as keyof typeof fills]" fill="currentColor" />
  </svg>
</template>
