import { describe, expect, it } from 'vitest'

import { type LackFacts, lacksOf } from './match-lacks'

const now = new Date('2026-12-07T12:00:00Z')

/** A league match that was played and lacks nothing, or one with these values. */
const match = (overrides: Partial<LackFacts> = {}): LackFacts => ({
  attendance: 26_100,
  competition: 'Eredivisie',
  dateText: null,
  differs: 0,
  differsElsewhere: 0,
  goalsAgainst: 1,
  goalsFor: 2,
  halfTimeAgainst: 0,
  halfTimeFor: 1,
  held: 0,
  kickoffAt: new Date('2026-12-06T13:30:00Z'),
  matchDate: '2026-12-06',
  reportStatus: 'klaar',
  reportToCheck: false,
  status: 'played',
  ...overrides,
})

/** A match that has not begun. */
const upcoming = (overrides: Partial<LackFacts> = {}) =>
  match({
    attendance: null,
    goalsAgainst: null,
    goalsFor: null,
    halfTimeAgainst: null,
    halfTimeFor: null,
    kickoffAt: new Date('2026-12-12T17:45:00Z'),
    matchDate: '2026-12-12',
    reportStatus: null,
    status: 'scheduled',
    ...overrides,
  })

const current = { current: true, now }
const older = { current: false, now }

describe('lacksOf', () => {
  it('finds nothing in a match that is complete, or one that has not begun', () => {
    expect(lacksOf(match(), current)).toEqual([])
    expect(lacksOf(upcoming(), current)).toEqual([])
  })

  it('names every lack in the fixed order', () => {
    expect(
      lacksOf(
        match({
          attendance: null,
          differs: 1,
          halfTimeFor: null,
          held: 2,
          reportStatus: null,
        }),
        current,
      ),
    ).toEqual(['gegevens', 'ruststand', 'toeschouwers', 'wikipedia-wacht', 'wikipedia-wijkt-af'])
  })

  it('finds a missing result two hours after the kick-off, with the report, in every season', () => {
    const lacking = upcoming({ kickoffAt: new Date('2026-12-07T09:30:00Z'), matchDate: '2026-12-07' })

    expect(lacksOf(lacking, current)).toEqual(['uitslag', 'gegevens'])
    expect(lacksOf(lacking, older)).toEqual(['uitslag'])
    // Within the two hours the match is still being played.
    expect(
      lacksOf(upcoming({ kickoffAt: new Date('2026-12-07T11:00:00Z'), matchDate: '2026-12-07' }), current),
    ).toEqual([])
  })

  it('finds a report that is missing or not done, only in the current season', () => {
    expect(lacksOf(match({ reportStatus: null }), current)).toEqual(['gegevens'])
    expect(lacksOf(match({ reportStatus: 'bezig' }), current)).toEqual(['gegevens'])
    expect(lacksOf(match({ reportStatus: 'bezig' }), older)).toEqual([])
  })

  it('finds a report that is not right any more, in every season', () => {
    expect(lacksOf(match({ reportToCheck: true }), current)).toEqual(['gegevens-nakijken'])
    expect(lacksOf(match({ reportToCheck: true }), older)).toEqual(['gegevens-nakijken'])
  })

  it('finds a missing half-time score of a match with a score, only in the current season', () => {
    expect(lacksOf(match({ halfTimeAgainst: null }), current)).toEqual(['ruststand'])
    expect(lacksOf(match({ halfTimeAgainst: null, halfTimeFor: null }), older)).toEqual([])
  })

  it('finds a missing attendance, only in the current season and never in a cup', () => {
    expect(lacksOf(match({ attendance: null }), current)).toEqual(['toeschouwers'])
    expect(lacksOf(match({ attendance: null }), older)).toEqual([])
    expect(lacksOf(match({ attendance: null, competition: 'KNVB Beker' }), current)).toEqual([])
    expect(lacksOf(match({ attendance: null, competition: 'Johan Cruijff Schaal' }), current)).toEqual([])
  })

  it('finds no half-time score or attendance in a match without a result, that is postponed or cancelled', () => {
    const empty = { attendance: null, goalsAgainst: null, goalsFor: null, halfTimeAgainst: null, halfTimeFor: null }

    expect(lacksOf(match({ ...empty, reportStatus: null, status: 'result_unknown' }), current)).toEqual([])
    expect(lacksOf(match({ ...empty, reportStatus: null, status: 'cancelled' }), current)).toEqual([])
    expect(lacksOf(upcoming({ status: 'postponed' }), current)).toEqual([])
  })

  it('tells a waiting difference that is not from Wikipedia apart from one that is (#2856)', () => {
    expect(lacksOf(upcoming({ differsElsewhere: 1 }), current)).toEqual(['verschil-wacht'])
    expect(lacksOf(match({ differs: 1, differsElsewhere: 2 }), older)).toEqual(['wikipedia-wijkt-af', 'verschil-wacht'])
  })

  it('finds a change of Wikipedia in every season, also before the match is played', () => {
    expect(lacksOf(upcoming({ held: 1 }), current)).toEqual(['wikipedia-wacht'])
    expect(lacksOf(upcoming({ differs: 1 }), current)).toEqual(['wikipedia-wijkt-af'])
    expect(lacksOf(match({ held: 1 }), older)).toEqual(['wikipedia-wacht'])
    expect(lacksOf(match({ differs: 3 }), older)).toEqual(['wikipedia-wijkt-af'])
  })
})
