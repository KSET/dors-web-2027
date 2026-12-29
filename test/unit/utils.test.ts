import { afterEach, describe, expect, it, vi } from 'vitest'
import type { z } from 'zod'
import { describeAvailability } from '../../app/utils/availability'
import { renderMarkdown } from '../../app/utils/markdown'
import { allSlots, conference, conferenceYear, proposalsOpen, slotTimes } from '../../shared/utils/conference'
import { contactSchema, fieldErrors, generalSchema, profileSchema, proposalDraftSchema, proposalSchema } from '../../shared/utils/proposal'

const emptyDraft = {
  title: '',
  track: '',
  abstract: '',
  notes: '',
  additionalSpeaker: '',
  licences: '',
  recordingConsent: false,
  conductConsent: false,
  imageId: null,
  reviewMaterialId: null,
}
const complete = {
  ...emptyDraft,
  title: 'Containers at scale',
  track: 'talk',
  abstract: 'How we run them.',
  licences: 'None',
  recordingConsent: true,
  conductConsent: true,
}
const profile = {
  name: 'Ana Anić',
  biography: '',
  pictureId: null,
  useGravatar: false,
  availability: [] as string[],
  matrixId: '',
  contactDetails: '',
}

function errorsOf(schema: z.ZodType, value: unknown) {
  const result = schema.safeParse(value)
  return result.success ? {} : fieldErrors(result.error)
}

describe('proposalDraftSchema', () => {
  it('accepts an empty draft', () => {
    expect(proposalDraftSchema.parse(emptyDraft)).toEqual(emptyDraft)
  })

  it('trims text and lowercases the additional speaker', () => {
    const draft = proposalDraftSchema.parse({ ...emptyDraft, title: '  Title \n', additionalSpeaker: ' Ivo@Example.COM ' })
    expect(draft).toMatchObject({ title: 'Title', additionalSpeaker: 'ivo@example.com' })
  })

  it.each([
    ['title', 200],
    ['abstract', 5000],
    ['notes', 5000],
    ['licences', 300],
  ])('limits %s to %i characters', (field, max) => {
    expect(errorsOf(proposalDraftSchema, { ...emptyDraft, [field]: 'a'.repeat(max) })).toEqual({})
    expect(errorsOf(proposalDraftSchema, { ...emptyDraft, [field]: 'a'.repeat(max + 1) })).toEqual({ [field]: `Use at most ${max} characters.` })
  })

  it('rejects null characters, which Postgres cannot store', () => {
    expect(errorsOf(proposalDraftSchema, { ...emptyDraft, abstract: 'a\0b' })).toEqual({ abstract: 'Remove the invalid characters.' })
  })

  it('rejects an unknown track, an invalid email and an invalid file id', () => {
    expect(Object.keys(errorsOf(proposalDraftSchema, { ...emptyDraft, track: 'party', additionalSpeaker: 'ivo@', imageId: '../secret' })))
      .toEqual(['track', 'additionalSpeaker', 'imageId'])
  })
})

describe('proposalSchema', () => {
  it('accepts a complete proposal without the optional fields', () => {
    expect(errorsOf(proposalSchema, complete)).toEqual({})
  })

  it('names every missing field', () => {
    expect(errorsOf(proposalSchema, emptyDraft)).toEqual({
      title: 'Enter a title.',
      track: 'Choose a track.',
      abstract: 'Enter an abstract.',
      licences: 'Enter the licences, or “None”.',
      recordingConsent: 'Confirm this to submit a proposal.',
      conductConsent: 'Confirm this to submit a proposal.',
    })
  })

  it('does not count spaces as a title', () => {
    expect(errorsOf(generalSchema, { ...complete, title: '   ' })).toEqual({ title: 'Enter a title.' })
  })
})

describe('contactSchema', () => {
  it.each(['', '@ana:kset.org', '@ana:matrix.org:8448'])('accepts the Matrix ID "%s"', (matrixId) => {
    expect(errorsOf(contactSchema, { matrixId, contactDetails: '' })).toEqual({})
  })

  it.each(['ana', 'ana:kset.org', '@ana', '@:kset.org', '@ana:', '@a na:kset.org'])('rejects the Matrix ID "%s"', (matrixId) => {
    expect(errorsOf(contactSchema, { matrixId, contactDetails: '' })).toHaveProperty('matrixId')
  })
})

describe('profileSchema', () => {
  it('sorts the availability and removes duplicates', () => {
    const [first, second] = allSlots as [string, string]
    expect(profileSchema.parse({ ...profile, availability: [second, first, second] }).availability).toEqual([first, second])
  })

  it('rejects a time outside the conference', () => {
    expect(errorsOf(profileSchema, { ...profile, availability: ['2027-04-06T03:00'] })).toHaveProperty('availability')
  })

  it('needs a name', () => {
    expect(errorsOf(profileSchema, { ...profile, name: ' ' })).toEqual({ name: 'Enter your full name.' })
  })
})

describe('fieldErrors', () => {
  it('keeps only the first message of a field', () => {
    expect(errorsOf(proposalDraftSchema, { ...emptyDraft, title: `\0${'a'.repeat(200)}` })).toEqual({ title: 'Use at most 200 characters.' })
  })

  it('leaves out errors that belong to no field', () => {
    expect(errorsOf(proposalDraftSchema, 'text')).toEqual({})
  })
})

describe('describeAvailability', () => {
  it('joins the half hours that follow each other', () => {
    expect(describeAvailability(['2027-04-07T21:30', '2027-04-06T09:00', '2027-04-06T09:30', '2027-04-06T11:00'])).toEqual([
      { day: expect.stringContaining('6 April'), text: '09:00–10:00, 11:00–11:30' },
      { day: expect.stringContaining('7 April'), text: '21:30–22:00' },
    ])
  })

  it('names a whole day and leaves out empty ones', () => {
    expect(describeAvailability(allSlots.filter(slot => slot.startsWith('2027-04-07'))).map(({ text }) => text)).toEqual(['All day'])
    expect(describeAvailability([])).toEqual([])
  })
})

describe('slots', () => {
  it('has a slot every half hour from the first to the last', () => {
    expect(slotTimes[0]).toBe(conference.firstSlot)
    expect(slotTimes[1]).toBe('09:30')
    expect(slotTimes.at(-1)).toBe(conference.lastSlot)
    expect(slotTimes).toHaveLength(26)
  })

  it('has every time on every day, without duplicates', () => {
    expect(allSlots).toHaveLength(conference.days.length * slotTimes.length)
    expect(new Set(allSlots).size).toBe(allSlots.length)
    expect(allSlots[0]).toBe(`${conference.days[0]}T09:00`)
  })
})

it('takes the year from the first conference day', () => {
  expect(String(conferenceYear)).toBe(conference.days[0]!.slice(0, 4))
})

describe('proposalsOpen', () => {
  const { proposalsCloseAt } = conference
  afterEach(() => {
    conference.proposalsCloseAt = proposalsCloseAt
    vi.useRealTimers()
  })

  it('is always open without a deadline', () => {
    conference.proposalsCloseAt = ''
    expect(proposalsOpen()).toBe(true)
  })

  it('closes exactly at the deadline, in its own time zone', () => {
    conference.proposalsCloseAt = '2027-02-01T23:59:59+01:00'
    vi.useFakeTimers({ now: new Date('2027-02-01T22:59:58.999Z') })
    expect(proposalsOpen()).toBe(true)
    vi.setSystemTime(new Date('2027-02-01T22:59:59Z'))
    expect(proposalsOpen()).toBe(false)
  })
})

describe('renderMarkdown', () => {
  it('renders formatting', async () => {
    expect(await renderMarkdown('**bold**')).toBe('<p><strong>bold</strong></p>\n')
  })

  it('escapes HTML', async () => {
    const html = await renderMarkdown('<script>alert(1)</script>\n\nText <img src=x onerror=alert(1)>')
    expect(html).not.toMatch(/<(script|img)/)
    expect(html).toContain('&lt;script&gt;')
    expect(html).toContain('&lt;img')
  })

  it.each(['javascript:alert(1)', 'JavaScript:alert(1)', 'vbscript:x', 'data:text/html,x'])('does not make a link of %s', async (url) => {
    expect(await renderMarkdown(`[click](${url})`)).not.toContain('<a')
  })

  it('does not load images', async () => {
    expect(await renderMarkdown('![cat](https://example.com/cat.png)')).not.toContain('<img')
  })

  it.each(['[site](https://example.com)', 'https://example.com'])('opens the link %s safely in a new tab', async (text) => {
    const html = await renderMarkdown(text)
    expect(html).toContain('href="https://example.com"')
    expect(html).toContain('target="_blank"')
    expect(html).toContain('rel="noopener noreferrer nofollow"')
  })
})
