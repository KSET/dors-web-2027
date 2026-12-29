import { conference, slotId, slotTimes } from '#shared/utils/conference'

const dayFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })

export function describeAvailability(slots: string[]) {
  const marked = new Set(slots)
  return conference.days.flatMap((day) => {
    const ranges: { start: number, end: number }[] = []
    slotTimes.forEach((time, i) => {
      if (!marked.has(slotId(day, time))) return
      const last = ranges.at(-1)
      if (last?.end === i) last.end++
      else ranges.push({ start: i, end: i + 1 })
    })
    if (!ranges.length) return []
    const allDay = ranges[0]!.end - ranges[0]!.start === slotTimes.length
    const text = allDay ? 'All day' : ranges.map(({ start, end }) => `${slotTimes[start]}–${endOf(slotTimes[end - 1]!)}`).join(', ')
    return [{ day: dayFormat.format(new Date(`${day}T12:00:00Z`)), text }]
  })
}

function endOf(time: string) {
  const [hours, minutes] = time.split(':').map(Number) as [number, number]
  return minutes === 30 ? `${String(hours + 1).padStart(2, '0')}:00` : `${time.slice(0, 2)}:30`
}
