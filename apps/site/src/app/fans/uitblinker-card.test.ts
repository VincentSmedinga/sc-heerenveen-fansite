import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { RatingMatch, RatingPlayer, RatingWindow } from '#src/fans/rating'

import { highestOf, readUitblinkerCard, uitblinkerCardState } from './uitblinker-card'

const { findOwnRatings, findRatingWindow } = vi.hoisted(() => ({
  findOwnRatings: vi.fn(),
  findRatingWindow: vi.fn(),
}))

vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/fans/rating', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  findOwnRatings,
  findRatingWindow,
}))

const now = new Date('2026-11-22T12:00:00Z')
const match = {
  competition: 'Eredivisie',
  dateText: null,
  extraTime: false,
  goalsAgainst: 1,
  goalsFor: 3,
  home: true,
  id: 1,
  kickoffAt: new Date('2026-11-21T15:45:00Z'),
  matchDate: '2026-11-21',
  opponent: 'Sparta Rotterdam',
  round: 'Speelronde 14',
  status: 'played',
} as RatingMatch
const players = Array.from({ length: 14 }, (_, index) => ({ appearanceId: index + 1 }) as RatingPlayer)
const open = {
  closesAt: new Date('2026-11-26T19:00:00Z'),
  coach: null,
  match,
  players,
  startsAt: new Date('2026-11-21T15:45:00Z'),
  state: 'open',
} as const satisfies RatingWindow
const before = new Date('2026-10-01T00:00:00Z')
const supporter = { createdAt: before, disabledAt: null, id: 5 }

describe('the state of the card of the Útblinker on Fans', () => {
  it('is green with the moment it closes for a visitor, with a link and without a button', () => {
    expect(uitblinkerCardState(open, undefined, now)).toEqual({
      action: { href: '/fans/utblinker', label: 'Naar Útblinker' },
      lines: ['Geef de spelers van de laatste wedstrijd een cijfer.'],
      tag: { text: 'Open tot donderdag 20:00', tone: 'open' },
    })
  })

  it('is amber with the button for a supporter who has not graded yet', () => {
    const state = uitblinkerCardState(open, { createdAt: before, grades: 0 })

    expect(state.tag).toEqual({ text: 'Nog te doen', tone: 'todo' })
    expect(state.lines).toEqual(['Geef 14 spelers een cijfer. Kan tot donderdag 26 november om 20:00.'])
    expect(state.action).toEqual({ href: '/fans/utblinker', label: 'Cijfers geven' })
  })

  it('counts the head coach as one more to rate, and is "Klaar" only when he has a grade too', () => {
    const withCoach = { ...open, coach: { name: 'Robin Veldman', staffId: 1 } }

    expect(uitblinkerCardState(withCoach, { createdAt: before, grades: 0 }).lines[0]).toBe(
      'Geef 14 spelers en de trainer een cijfer. Kan tot donderdag 26 november om 20:00.',
    )
    expect(uitblinkerCardState(withCoach, { createdAt: before, grades: 14 }).tag.tone).toBe('todo')
    expect(uitblinkerCardState(withCoach, { createdAt: before, grades: 15 }).tag.tone).toBe('neutral')
  })

  it('is "Klaar" for a supporter who graded every player, with what they gave and a link to change it', () => {
    const state = uitblinkerCardState(
      open,
      { createdAt: before, grades: 14, highest: { grade: 8.5, name: 'Dylan Vente' } },
      now,
    )

    expect(state).toEqual({
      action: { href: '/fans/utblinker', label: 'Wijzig je cijfers tot donderdag 20:00' },
      lines: ['Je gaf 14 cijfers. Je hoogste: Dylan Vente 8½.'],
      tag: { text: 'Klaar', tone: 'neutral' },
    })
  })

  it('has no button and no "Nog te doen" for an account that is made after the match began', () => {
    const state = uitblinkerCardState(open, { createdAt: new Date('2026-11-22T00:00:00Z'), grades: 0 })

    expect(state.action.label).toBe('Naar Útblinker')
    expect(state.tag.tone).toBe('open')
  })

  it('is grey when the window is closed or no match was played, and says when it waits for the report', () => {
    expect(uitblinkerCardState({ ...open, state: 'closed' }).tag).toEqual({ text: 'Gesloten', tone: 'closed' })
    expect(uitblinkerCardState({ state: 'none' }).tag.tone).toBe('neutral')
    expect(
      uitblinkerCardState(
        { closesAt: open.closesAt, match, startsAt: open.startsAt, state: 'waiting' },
        { createdAt: before, grades: 0 },
      ),
    ).toMatchObject({ action: { label: 'Naar Útblinker' }, tag: { text: 'Nog niet open' } })
  })
})

describe('the card of the Útblinker before the first match of 2027', () => {
  const first = {
    ...match,
    goalsAgainst: null,
    goalsFor: null,
    kickoffAt: new Date('2027-01-09T19:45:00Z'),
    matchDate: '2027-01-09',
    opponent: 'AZ',
    status: 'scheduled',
  } as const

  it('says Útblinker starts after the winter break and names the first match, for everyone', () => {
    const expected = {
      action: { href: '/fans/utblinker', label: 'Naar Útblinker' },
      lines: [
        'Útblinker begint na de winterstop. Na de eerste wedstrijd van 2027, sc Heerenveen – AZ, geef je de spelers en de trainer een cijfer.',
      ],
      tag: { text: 'Nog niet open', tone: 'neutral' },
    }

    expect(uitblinkerCardState({ beforeStart: true, next: first, state: 'none' })).toEqual(expected)
    expect(
      uitblinkerCardState({ beforeStart: true, next: first, state: 'none' }, { createdAt: before, grades: 0 }, now),
    ).toEqual(expected)
  })

  it('has only the first sentence when the first match of 2027 is not in the data', () => {
    expect(uitblinkerCardState({ beforeStart: true, state: 'none' }).lines).toEqual([
      'Útblinker begint na de winterstop.',
    ])
  })
})

describe('the highest grade of a supporter', () => {
  const named = [
    { appearanceId: 1, name: 'Dylan Vente' },
    { appearanceId: 2, name: 'Sven van Beek' },
    { appearanceId: 3, name: 'Luka Beek' },
  ]

  it('is the player with the highest grade, the first of two who share it', () => {
    expect(
      highestOf(
        named,
        new Map([
          [1, 7],
          [2, 8.5],
          [3, 8.5],
        ]),
      ),
    ).toEqual({ grade: 8.5, name: 'Sven van Beek' })
  })

  it('leaves out a grade for someone who is not on the list, and is empty without grades', () => {
    expect(highestOf(named, new Map([[9, 10]]))).toBeUndefined()
    expect(highestOf(named, new Map())).toBeUndefined()
  })
})

describe('reading the card of the Útblinker for Fans', () => {
  const named = open.players.map((player, index) => ({ ...player, name: `Speler ${index + 1}` }))

  beforeEach(() => {
    findRatingWindow.mockResolvedValue({ ...open, players: named })
    findOwnRatings.mockResolvedValue(new Map())
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.resetAllMocks()
  })

  it('asks a supporter who has not graded for the grades, with the button', async () => {
    const card = await readUitblinkerCard(supporter, now)

    expect(card).toMatchObject({
      action: { label: 'Cijfers geven' },
      game: 'uitblinker',
      heading: 'Útblinker',
      tag: { tone: 'todo' },
    })
  })

  it('says what a supporter who graded everybody gave, and their highest', async () => {
    findOwnRatings.mockResolvedValue(new Map(named.map(({ appearanceId }) => [appearanceId, 6])).set(3, 8))

    const card = await readUitblinkerCard(supporter, now)

    expect(card?.lines).toEqual(['Je gaf 14 cijfers. Je hoogste: Speler 3 8.'])
    expect(card?.tag.text).toBe('Klaar')
  })

  it('asks nothing of its own for a blocked account, which gets no button', async () => {
    const card = await readUitblinkerCard({ ...supporter, disabledAt: new Date() }, now)

    expect(card?.action.label).toBe('Naar Útblinker')
    expect(findOwnRatings).not.toHaveBeenCalled()
  })

  it('leaves the card out and logs when the reading fails', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    findRatingWindow.mockRejectedValue(new Error('database down'))

    expect(await readUitblinkerCard(supporter, now)).toBeUndefined()
    expect(log).toHaveBeenCalledOnce()
  })
})
