<script setup lang="ts">
defineProps<{ error?: string }>()
const model = defineModel<string[]>({ required: true })

const { days } = conference
const selected = computed(() => new Set(model.value))
const grid = useTemplateRef('grid')
// Arrow keys move between the blocks, so only one of them is a tab stop.
const current = ref({ day: 0, time: 0 })
let drag: { day: number, time: number, mark: boolean, before: string[] } | undefined
// A mouse marks blocks when it is pressed, so the click that follows must not toggle them back.
let markedByPress = false

const parts = (day: string) => new Date(`${day}T12:00:00Z`)
const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' })
const fullDate = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
const shortLabel = (day: string) => `${weekday.format(parts(day))} ${parts(day).getUTCDate()}/${parts(day).getUTCMonth() + 1}`

const daySlots = (day: string) => slotTimes.map(time => slotId(day, time))
const isAllDay = (day: string) => daySlots(day).every(slot => selected.value.has(slot))

function mark(slots: string[], value: boolean, before = model.value) {
  const next = new Set(before)
  for (const slot of slots) {
    if (value) next.add(slot)
    else next.delete(slot)
  }
  model.value = [...next].sort()
}

function toggle(day: number, time: number) {
  const slot = slotId(days[day]!, slotTimes[time]!)
  mark([slot], !selected.value.has(slot))
}

function startDrag(event: PointerEvent, day: number, time: number) {
  // Dragging a finger scrolls, so touch marks one block per tap.
  markedByPress = event.pointerType !== 'touch' && event.button === 0
  if (!markedByPress) return
  drag = { day, time, mark: !selected.value.has(slotId(days[day]!, slotTimes[time]!)), before: model.value }
  extendDrag(day, time)
}

function extendDrag(day: number, time: number) {
  if (!drag) return
  const inRange = (value: number, a: number, b: number) => value >= Math.min(a, b) && value <= Math.max(a, b)
  const { day: startDay, time: startTime } = drag
  const slots = days
    .filter((_, i) => inRange(i, startDay, day))
    .flatMap(name => slotTimes.filter((_, i) => inRange(i, startTime, time)).map(slot => slotId(name, slot)))
  mark(slots, drag.mark, drag.before)
}

function endDrag() {
  drag = undefined
}

function click(event: MouseEvent, day: number, time: number) {
  current.value = { day, time }
  // Clicks from the keyboard and screen readers have no detail.
  if (event.detail === 0 || !markedByPress) toggle(day, time)
}

function move(event: KeyboardEvent) {
  const step = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[event.key]
  if (!step) return
  event.preventDefault()
  const clamp = (value: number, length: number) => Math.min(Math.max(value, 0), length - 1)
  current.value = {
    day: clamp(current.value.day + step[0]!, days.length),
    time: clamp(current.value.time + step[1]!, slotTimes.length),
  }
  grid.value?.querySelector<HTMLElement>(`[data-slot="${current.value.day}-${current.value.time}"]`)?.focus()
}

onMounted(() => {
  window.addEventListener('pointerup', endDrag)
  // Sent instead when the browser takes over, for example to scroll.
  window.addEventListener('pointercancel', endDrag)
})
onBeforeUnmount(() => {
  window.removeEventListener('pointerup', endDrag)
  window.removeEventListener('pointercancel', endDrag)
})
</script>

<template>
  <UiField name="availability" label="Availability" :error="error" optional group>
    <div ref="grid" class="scroll" :style="{ '--days': days.length }" @keydown="move">
      <div class="head">
        <span class="cell" />
        <span v-for="day in days" :key="day" class="cell">{{ shortLabel(day) }}</span>
        <span class="cell all-day" />
        <span v-for="day in days" :key="`${day}-all`" class="cell all-day">
          <UiCheckbox
            :name="`all-day-${day}`"
            label="All Day"
            :aria-label="`All day, ${fullDate.format(parts(day))}`"
            :model-value="isAllDay(day)"
            @update:model-value="mark(daySlots(day), $event)"
          />
        </span>
      </div>
      <div v-for="(time, timeIndex) in slotTimes" :key="time" class="row">
        <span class="cell time">{{ time.endsWith(':00') ? time : '' }}</span>
        <button
          v-for="(day, dayIndex) in days"
          :key="day"
          class="cell slot"
          type="button"
          :data-slot="`${dayIndex}-${timeIndex}`"
          :aria-label="`${fullDate.format(parts(day))}, ${time}`"
          :aria-pressed="selected.has(slotId(day, time))"
          :tabindex="current.day === dayIndex && current.time === timeIndex ? 0 : -1"
          @pointerdown="startDrag($event, dayIndex, timeIndex)"
          @pointerenter="extendDrag(dayIndex, timeIndex)"
          @click="click($event, dayIndex, timeIndex)"
        />
      </div>
    </div>
    <template #note>
      Please click and drag to mark your availability during the conference with
      blue blocks. We will try to schedule your slot during these times. Click a
      block again to remove it. Please note that all times are in the event time
      zone {{ conference.timeZone }}.
    </template>
  </UiField>
</template>

<style scoped>
.scroll {
  height: 431px;
  overflow-y: auto;
  scrollbar-width: none;
  background: var(--black);
  border: solid var(--stroke-light);
  border-width: 1px 0 0 1px;
  user-select: none;
}
.head,
.row {
  display: grid;
  grid-template-columns: 80px repeat(var(--days), minmax(0, 1fr));
}
.head {
  position: sticky;
  z-index: 1;
  top: 0;
  background: var(--black);
}
.cell {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 31px;
  padding: 4px;
  white-space: nowrap;
  border: solid var(--stroke-light);
  border-width: 0 1px 1px 0;
}
.all-day {
  height: 60px;
  border-bottom-width: 4px;
}
.row .cell {
  /* Eleven rows fill the space below the header. */
  height: 30.8px;
}
.time {
  justify-content: flex-end;
}
.slot {
  background: none;
  border-radius: 0;
  cursor: pointer;
}
.slot:hover {
  background: rgb(0 116 239 / 10%);
}
.slot[aria-pressed='true'] {
  background: rgb(0 116 239 / 20%);
}
.slot:focus-visible {
  outline: 2px solid var(--white);
  outline-offset: -2px;
}
</style>
