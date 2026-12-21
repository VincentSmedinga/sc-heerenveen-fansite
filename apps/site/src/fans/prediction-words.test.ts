import { predictionPoints } from '@fansite/shared/prediction-points'
import { describe, expect, it } from 'vitest'

import type { ScoredMatch, ScoredPrediction } from './prediction-results'

import { outcomeBlockOf, outcomeOf, rowMatchOf } from './prediction-words'

const s = (home: number, away: number) => ({ away, home })
const played = { fullTime: s(2, 1), halfTime: s(1, 0) }
const pointsOf = (half: [number, number], full: [number, number]) =>
  predictionPoints({ fullTime: s(...full), halfTime: s(...half) }, played)

describe('how well a part did', () => {
  it.each([
    { full: [2, 1], outcome: 'exact' },
    { full: [3, 1], outcome: 'outcome' },
    { full: [2, 0], outcome: 'outcome' },
    { full: [1, 0], outcome: 'outcome' },
    { full: [2, 2], outcome: 'goals' },
    { full: [0, 3], outcome: 'none' },
  ] as const)('says $outcome for a full-time guess of $full', ({ full, outcome }) => {
    const part = pointsOf([1, 0], [...full]).fullTime

    expect(part && outcomeOf(part)).toBe(outcome)
  })

  it('judges the half-time score the same way', () => {
    const half = (guess: [number, number]) => {
      const part = pointsOf(guess, [2, 1]).halfTime

      return part && outcomeOf(part)
    }

    expect(half([1, 0])).toBe('exact')
    expect(half([2, 0])).toBe('outcome')
    expect(half([1, 1])).toBe('goals')
    expect(half([0, 2])).toBe('none')
  })
})

const match = (extra: Partial<ScoredMatch> = {}): ScoredMatch => ({
  clubSlug: 'fc-twente',
  competition: 'Eredivisie',
  dateText: null,
  goalsAgainst: 1,
  goalsFor: 2,
  home: true,
  id: 1,
  kickoffAt: new Date('2026-11-21T19:45:00Z'),
  matchDate: '2026-11-21',
  opponent: 'FC Twente',
  round: 'Speelronde 14',
  season: '2026/27',
  state: 'played',
  ...extra,
})

const item = (extra: Partial<ScoredMatch> = {}): ScoredPrediction => ({
  guess: { fullTime: s(3, 1), halfTime: s(1, 1) },
  match: match(extra),
  points: pointsOf([1, 1], [3, 1]),
  result: played,
})

describe('a block of the page with the predictions', () => {
  it('has the match, the total and a line for Rust and one for Eind', () => {
    expect(outcomeBlockOf(item())).toEqual({
      date: 'za 21 november',
      match: 'sc Heerenveen – FC Twente',
      parts: [
        { guess: '1–1', label: 'Rust', outcome: 'goals', points: 2, result: '1–0' },
        { guess: '3–1', label: 'Eind', outcome: 'outcome', points: 15, result: '2–1' },
      ],
      total: 17,
    })
  })

  it('puts the away club second, whatever side we are on', () => {
    expect(outcomeBlockOf(item({ home: false }))?.match).toBe('FC Twente – sc Heerenveen')
  })

  it.each(['upcoming', 'live', 'cancelled', 'postponed', 'result_unknown'] as const)(
    'has no block for a match that is %s: it has no points to read yet',
    (state) => {
      expect(outcomeBlockOf(item({ goalsAgainst: null, goalsFor: null, state }))).toBeUndefined()
    },
  )
})

describe('a row of a list', () => {
  const now = new Date('2026-11-22T10:00:00Z')
  const row = (extra: Partial<ScoredMatch> = {}) => rowMatchOf(match(extra), extra.state ?? 'played', now)

  it('has the clubs and the score of a match that was played, with the link to its report', () => {
    expect(row({ goalsAgainst: 3, goalsFor: 0, home: false })).toMatchObject({
      competition: 'Eredivisie',
      goalsAgainst: 3,
      goalsFor: 0,
      home: false,
      opponent: 'FC Twente',
      reportHref: expect.stringContaining('/wedstrijden/'),
      status: 'played',
    })
  })

  it.each([{ state: 'cancelled' }, { state: 'postponed' }] as const)(
    'is called off, with no time, for a match that is $state',
    ({ state }) => {
      expect(row({ goalsAgainst: null, goalsFor: null, state }).status).toBe(state)
    },
  )

  it('says Bezig for a match that is being played', () => {
    expect(row({ goalsAgainst: null, goalsFor: null, state: 'live' })).toMatchObject({
      note: 'Bezig',
      status: 'scheduled',
    })
  })

  it('has no state to say for a match that has not been played yet', () => {
    const upcoming = row({ goalsAgainst: null, goalsFor: null, state: 'upcoming' })

    expect(upcoming).toMatchObject({ status: 'scheduled' })
    expect(upcoming).not.toHaveProperty('note')
  })

  it.each([
    { state: 'played', time: '21 nov 2026' },
    { state: 'result_unknown', time: '21 nov 2026' },
    { state: 'live', time: 'za 21 nov' },
    { state: 'upcoming', time: 'za 21 nov' },
  ] as const)('writes the day of a match that is $state as "$time", without the time', ({ state, time }) => {
    const none = state === 'played' ? {} : { goalsAgainst: null, goalsFor: null }

    expect(row({ ...none, state })).toMatchObject({ dateTime: '2026-11-21', time })
  })

  it('keeps the weekday of a match still to come and adds its year when it is not this year', () => {
    const next = { kickoffAt: new Date('2027-01-16T19:45:00Z'), matchDate: '2027-01-16' }

    expect(row({ ...next, goalsAgainst: null, goalsFor: null, state: 'upcoming' })).toMatchObject({
      time: 'za 16 jan 2027',
    })
  })
})
