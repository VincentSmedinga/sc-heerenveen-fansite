import { describe, expect, it } from 'vitest'

import { type LackFacts, lacksOf } from './match-lacks'
import { upNextOf, type UpNextRow } from './up-next'

// Sunday 6 December 2026, 16:00 in Dutch time: the match against SC Cambuur kicked off at 14:30
// and is being played until 16:30. Every test gives its own clock, so none waits for one.
const sunday = new Date('2026-12-06T15:00:00Z')

let nextId = 1

/**
 * A row of the list as `listAdminMatches` gives it, with `lacks`, `lacksResult` and `live`
 * worked out at `now` as the list does, so the card reads the same lacks as the group Te doen.
 */
function row(now: Date, overrides: Partial<LackFacts & UpNextRow> = {}): UpNextRow {
  const facts = {
    attendance: 26_100,
    competition: 'Eredivisie' as UpNextRow['competition'],
    dateText: null,
    differs: 0,
    differsElsewhere: 0,
    goalsAgainst: 1,
    goalsFor: 2,
    halfTimeAgainst: 0,
    halfTimeFor: 1,
    held: 0,
    home: true,
    id: nextId++,
    kickoffAt: new Date('2026-11-29T13:30:00Z'),
    matchDate: '2026-11-29',
    opponent: 'SC Cambuur',
    reportStatus: 'klaar' as const,
    reportToCheck: false,
    round: 'Speelronde 14',
    status: 'played' as const,
    ...overrides,
  }
  const begun = facts.kickoffAt !== null && facts.kickoffAt <= now
  const twoHours = facts.kickoffAt !== null && facts.kickoffAt.getTime() + 2 * 60 * 60 * 1000 <= now.getTime()
  const lacksResult = facts.status === 'scheduled' && begun && twoHours

  return {
    ...facts,
    lacks: lacksOf(facts, { current: true, now }),
    lacksResult,
    live: facts.status === 'scheduled' && begun && !twoHours,
  }
}

/** A match that has not been played, on a day and at a kick-off in UTC. */
const fixture = (now: Date, kickoff: string, overrides: Partial<LackFacts & UpNextRow> = {}) =>
  row(now, {
    attendance: null,
    goalsAgainst: null,
    goalsFor: null,
    halfTimeAgainst: null,
    halfTimeFor: null,
    kickoffAt: new Date(kickoff),
    matchDate: kickoff.slice(0, 10),
    opponent: 'Go Ahead Eagles',
    reportStatus: null,
    status: 'scheduled',
    ...overrides,
  })

describe('upNextOf', () => {
  it('keeps up a match that is being played, with the score from the report', () => {
    const played = row(sunday)
    const live = fixture(sunday, '2026-12-06T13:30:00Z', { home: false, opponent: 'PEC Zwolle', reportStatus: 'bezig' })
    const next = fixture(sunday, '2026-12-12T17:45:00Z')
    const upNext = upNextOf([played, live, next], sunday, { opponent: 1, ours: 0 })

    expect(upNext).toMatchObject({
      action: { href: `/beheer/wedstrijden/${live.id}/gegevens/live`, label: 'Bijhouden' },
      heading: 'Aan de beurt',
      match: { id: live.id },
      next: { id: next.id },
      // The score in the order of the match: PEC Zwolle played at home.
      state: 'Live · stand 1 - 0 uit de gegevens',
      todo: [],
    })
    expect(upNextOf([played, live], sunday)?.state).toBe('Live')
  })

  it('sets up the line-up on the day of the match, before the kick-off', () => {
    const morning = new Date('2026-12-12T09:00:00Z')
    const today = fixture(morning, '2026-12-12T17:45:00Z')
    const upNext = upNextOf([row(morning), today], morning)

    expect(upNext).toMatchObject({
      action: { href: `/beheer/wedstrijden/${today.id}/gegevens`, label: 'Opstelling klaarzetten' },
      heading: 'Aan de beurt',
      match: { id: today.id },
      next: undefined,
      state: 'Aftrap vandaag om 18:45',
      todo: [],
    })
  })

  it('asks for the result of a match that is over without one, with the report it lacks too', () => {
    const now = new Date('2026-12-06T17:00:00Z')
    const over = fixture(now, '2026-12-06T13:30:00Z', { reportStatus: 'bezig' })
    const next = fixture(now, '2026-12-12T17:45:00Z')

    expect(upNextOf([over, next], now)).toMatchObject({
      action: { href: `/beheer/wedstrijden/${over.id}/uitslag`, label: 'Uitslag invullen' },
      match: { id: over.id },
      next: { id: next.id },
      state: 'Uitslag ontbreekt',
      todo: ['uitslag', 'gegevens (niet af)'],
    })
  })

  it('asks for a report that is missing, with everything else the match lacks', () => {
    const played = row(sunday, { attendance: null, halfTimeFor: null, reportStatus: null })

    expect(upNextOf([played], sunday)).toMatchObject({
      action: { href: `/beheer/wedstrijden/${played.id}/gegevens`, label: 'Gegevens invullen' },
      next: undefined,
      state: 'Uitslag 2 - 1',
      todo: ['gegevens (nog niet begonnen)', 'ruststand', 'toeschouwers'],
    })
  })

  it('asks to finish a report that is not done', () => {
    const played = row(sunday, { home: false, reportStatus: 'bezig' })

    expect(upNextOf([played], sunday)).toMatchObject({
      action: { href: `/beheer/wedstrijden/${played.id}/gegevens`, label: 'Gegevens afmaken' },
      state: 'Uitslag 1 - 2',
      todo: ['gegevens (niet af)'],
    })
  })

  it('asks to check a report that is not right any more', () => {
    const played = row(sunday, { reportToCheck: true })

    expect(upNextOf([played], sunday)).toMatchObject({
      action: { href: `/beheer/wedstrijden/${played.id}/gegevens`, label: 'Gegevens nakijken' },
      state: 'Uitslag 2 - 1',
      todo: ['gegevens nakijken'],
    })
  })

  it('asks for the half-time score in the report when only that and the attendance lack', () => {
    const played = row(sunday, { attendance: null, halfTimeAgainst: null })

    expect(upNextOf([played], sunday)).toMatchObject({
      action: { href: `/beheer/wedstrijden/${played.id}/gegevens`, label: 'Ruststand invullen' },
      state: 'Uitslag 2 - 1 · Gegevens klaar',
      todo: ['ruststand', 'toeschouwers'],
    })
  })

  it('asks for the attendance in the part Details when only that lacks', () => {
    const played = row(sunday, { attendance: null })

    expect(upNextOf([played], sunday)).toMatchObject({
      action: { href: `/beheer/wedstrijden/${played.id}/details`, label: 'Toeschouwers invullen' },
      state: 'Uitslag 2 - 1 · Gegevens klaar',
      todo: ['toeschouwers'],
    })
  })

  it('leaves Wikipedia to its own card: a difference alone gives a calm card', () => {
    const played = row(sunday, { differs: 1 })
    const next = fixture(sunday, '2026-12-12T17:45:00Z')

    expect(upNextOf([played, next], sunday)).toMatchObject({ action: undefined, match: { id: next.id } })
  })

  it('is calm when everything is in: "Alles is bij" with the next match', () => {
    const next = fixture(sunday, '2026-12-12T17:45:00Z')

    expect(upNextOf([row(sunday), next], sunday)).toEqual({
      action: undefined,
      heading: 'Alles is bij',
      match: next,
      next: undefined,
      state: undefined,
      todo: [],
    })
  })

  it('heads a calm card "Volgende wedstrijd" while an older match is still in Te doen', () => {
    const older = row(sunday, {
      attendance: null,
      kickoffAt: new Date('2026-11-22T13:30:00Z'),
      matchDate: '2026-11-22',
    })
    const next = fixture(sunday, '2026-12-12T17:45:00Z')

    expect(upNextOf([older, row(sunday), next], sunday)).toMatchObject({
      action: undefined,
      heading: 'Volgende wedstrijd',
      match: { id: next.id },
    })
  })

  it('has no card when everything is in and no match is left in the season', () => {
    expect(upNextOf([row(sunday)], sunday)).toBeUndefined()
    expect(upNextOf([], sunday)).toBeUndefined()
  })

  it('goes by the kick-off with two matches on one day', () => {
    const noon = new Date('2026-12-16T11:00:00Z')
    const cup = fixture(noon, '2026-12-16T13:00:00Z', { competition: 'KNVB Beker' as const, opponent: 'Excelsior' })
    const league = fixture(noon, '2026-12-16T19:00:00Z')

    // Before both: the first that has not begun, with the other as the next.
    expect(upNextOf([cup, league], noon)).toMatchObject({ match: { id: cup.id }, next: { id: league.id } })

    // After both: the last that is over.
    const night = new Date('2026-12-16T23:30:00Z')
    const cupOver = row(night, { ...cup, attendance: 4000, reportStatus: 'klaar', status: 'played' })
    const leagueOver = row(night, { ...league, goalsAgainst: 0, goalsFor: 1, reportStatus: null, status: 'played' })

    expect(upNextOf([cupOver, leagueOver], night)).toMatchObject({
      action: { label: 'Gegevens invullen' },
      match: { id: leagueOver.id },
    })
  })
})
