export interface Track {
  id: string
  name: string
  // Closed tracks stay valid for proposals that already use them.
  open: boolean
}

// Everything about the event that the speaker form needs. The empty values and the tracks are still to be decided.
export const conference = {
  tracks: [
    { id: 'talk', name: 'Talk', open: true },
    { id: 'workshop', name: 'Workshop', open: true },
    { id: 'lightning-talk', name: 'Lightning talk', open: true },
  ] as Track[],
  days: ['2027-04-06', '2027-04-07'],
  firstSlot: '09:00',
  lastSlot: '21:30',
  timeZone: 'Europe/Zagreb',
  // While a link is empty, the form shows its text without the link.
  codeOfConductUrl: '',
  chatUrl: '',
  // An ISO date and time with an offset, like 2027-02-01T23:59:59+01:00. Empty means no deadline.
  proposalsCloseAt: '',
}

// Proposals are stored with this year, and only the ones from this year are shown and can be edited.
export const conferenceYear = Number(conference.days[0]!.slice(0, 4))

export function proposalsOpen() {
  return !conference.proposalsCloseAt || Date.now() < Date.parse(conference.proposalsCloseAt)
}

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))

export const slotTimes = Array.from(
  { length: (toMinutes(conference.lastSlot) - toMinutes(conference.firstSlot)) / 30 + 1 },
  (_, i) => {
    const minutes = toMinutes(conference.firstSlot) + i * 30
    return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
  },
)

export const slotId = (day: string, time: string) => `${day}T${time}`

export const allSlots = conference.days.flatMap(day => slotTimes.map(time => slotId(day, time)))
