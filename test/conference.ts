// The conference settings for all tests. With the real ones, the tests would fail
// after the deadline, and whenever the tracks or the dates change.
const settings = {
  tracks: [
    { id: 'talk', name: 'Talk', open: true },
    { id: 'workshop', name: 'Workshop', open: true },
  ],
  days: ['2027-04-06', '2027-04-07'],
  firstSlot: '09:00',
  lastSlot: '21:30',
  timeZone: 'Europe/Zagreb',
  codeOfConductUrl: '',
  chatUrl: '',
  proposalsCloseAt: '',
}

const START = 'export const conference = {'

// A plugin for Vite and Rollup. The values computed from the settings follow the replaced ones.
export function testConference() {
  const plugin = {
    name: 'test-conference',
    enforce: 'pre' as const,
    replaced: false,
    transform: {
      order: 'pre' as const,
      handler(code: string, id: string) {
        if (!id.split('?')[0]!.endsWith('/shared/utils/conference.ts')) return
        if (!code.includes(START)) throw new Error(`"${START}" is missing in ${id}, so the tests cannot replace the settings.`)
        plugin.replaced = true
        return {
          code: code.replace(START, () => `export const conference = ${JSON.stringify(settings)}\nconst _realConference = {`),
          map: null,
        }
      },
    },
  }
  return plugin
}
