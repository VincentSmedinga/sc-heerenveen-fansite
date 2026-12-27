import { describe, expect, it } from 'vitest'

import type { AllTimeMatch } from './all-time-players'
import type { ClubRecordMatch, EveryPlayerFacts, PlayerSeasonFacts, SeasonAppearance } from './player-seasons'

import { loyaltyOf, opponentRecordsOf, type Persons, playerStreaksOf, positionRecordsOf } from './player-career-records'

type Goal = AllTimeMatch['goals'][number]

const keeper = 1
const back = 2
const striker = 3

const names: Record<number, string> = { [back]: 'Bakker', [keeper]: 'Keeper', [striker]: 'Spits' }
const lines: Record<number, null | string> = { [back]: 'verdediger', [keeper]: 'doelman', [striker]: 'aanvaller' }

const persons: Persons = {
  people: new Map(
    Object.entries(names).map(([id, name]) => [
      Number(id),
      { familyName: name, familyNamePrefix: null, givenName: 'Pier', slug: name.toLowerCase() },
    ]),
  ),
  seasonsOfPerson: new Map([
    [keeper, ['2000/01', '2001/02']],
    [striker, ['2001/02']],
  ]),
  traits: new Map(Object.entries(lines).map(([id, line]) => [Number(id), { line }])),
}

const goal = (person: number, options: Partial<Goal> = {}): Goal => ({
  minute: 10,
  ours: true,
  ownGoal: false,
  penalty: false,
  personFamilyName: names[person]!,
  personFamilyNamePrefix: null,
  personGivenName: 'Pier',
  personId: person,
  personSlug: null,
  player: names[person]!,
  playerId: null,
  playerPage: null,
  stoppageMinutes: null,
  ...options,
})

/** Match `number` of the season, against the club `clubId`, with these scorers of ours. */
const match = (number: number, goals: Goal[], options: Partial<AllTimeMatch> = {}): AllTimeMatch => ({
  competition: 'Eredivisie',
  dataSource: 'wikipedia',
  extraTime: false,
  goals,
  goalsAgainst: 0,
  goalsFor: goals.length,
  home: true,
  matchDate: `2001-09-${String(number).padStart(2, '0')}`,
  neutral: false,
  opponent: 'FC Proef',
  penaltiesAgainst: null,
  penaltiesFor: null,
  round: `Speelronde ${number}`,
  season: '2001/02',
  stadium: null,
  status: 'played',
  ...options,
})

const clubMatch = (of: AllTimeMatch, number: number, clubId: number, counted = true): ClubRecordMatch => ({
  clubId,
  clubName: `Club ${clubId}`,
  competition: of.competition,
  counted,
  extraTime: false,
  id: number,
  matchDate: of.matchDate,
  round: of.round,
  season: of.season,
  status: 'played',
})

const appearance = (of: ClubRecordMatch, goalsAgainst = 0): SeasonAppearance => ({
  cameOn: false,
  goalsAgainst,
  match: { competition: of.competition, id: of.id, matchDate: of.matchDate } as SeasonAppearance['match'],
  red: false,
  season: of.season,
  starter: true,
  substituted: false,
  yellow: false,
})

/** The facts of which `onPitch` gives the numbers of the matches of each person. */
function factsOf(clubMatches: ClubRecordMatch[], onPitch: Record<number, number[]>): EveryPlayerFacts {
  const counts = [
    {
      played: clubMatches.length,
      reported: clubMatches.filter((item) => item.counted).length,
      season: '2001/02',
    },
  ]

  return {
    fromStatsApi: false,
    matches: clubMatches,
    persons: new Map(
      Object.entries(onPitch).map(([id, numbers]): [number, PlayerSeasonFacts] => [
        Number(id),
        {
          appearances: numbers.map((number) => appearance(clubMatches[number - 1]!)),
          assists: [],
          clubMatches,
          goals: [],
          matchCounts: counts,
          minutes: [],
          players: [{ season: '2001/02', shirtNumber: null }],
          tables: [],
        },
      ]),
    ),
  }
}

const allMatches = [
  match(1, [goal(striker), goal(striker)]),
  match(2, [goal(striker), goal(back)]),
  // The striker does not score, so his series of two ends.
  match(3, [goal(back)]),
  match(4, [goal(striker)]),
  match(5, [goal(striker)], { opponent: 'FC Oud' }),
]
// The line-ups of the third match are not known; the fourth and the fifth are against one club.
const clubMatches = allMatches.map((item, index) => clubMatch(item, index + 1, [7, 8, 9, 7, 7][index]!, index !== 2))
const facts = factsOf(clubMatches, { [back]: [1], [keeper]: [1, 2, 4, 5], [striker]: [4, 5] })

const holders = (record: undefined | { entries: { surname: string }[]; value: number }) =>
  record === undefined ? undefined : [record.value, record.entries.map(({ surname }) => surname)]

describe('players who share a record', () => {
  it('stand in the order of the surname without its prefix', () => {
    const played = [match(1, [])]
    const clubMatches = played.map((item, index) => clubMatch(item, index + 1, 1))
    const named: Persons = {
      ...persons,
      people: new Map([
        [back, { familyName: 'Aken', familyNamePrefix: 'van', givenName: 'Pier', slug: 'aken' }],
        [keeper, { familyName: 'Bakker', familyNamePrefix: null, givenName: 'Pier', slug: 'bakker' }],
      ]),
    }

    const { matches } = loyaltyOf(factsOf(clubMatches, { [back]: [1], [keeper]: [1] }), 'all', named)

    expect(holders(matches)).toEqual([1, ['van Aken', 'Bakker']])
  })
})

describe('playerStreaksOf', () => {
  const streaks = playerStreaksOf(allMatches, facts, 'all', persons)

  it('breaks a series of goals at a match without a goal of the player', () => {
    expect(streaks.scored).toMatchObject({
      entries: [
        { days: { from: '2001-09-01', to: '2001-09-02' }, surname: 'Spits' },
        { days: { from: '2001-09-02', to: '2001-09-03' }, surname: 'Bakker' },
        { days: { from: '2001-09-04', to: '2001-09-05' }, surname: 'Spits' },
      ],
      value: 2,
    })
  })

  it('breaks a series of appearances at a match without line-ups', () => {
    expect(streaks.played).toMatchObject({
      entries: [{ days: { from: '2001-09-01', to: '2001-09-02' }, surname: 'Keeper' }, { surname: 'Keeper' }, {}],
      value: 2,
    })
    expect(streaks.lineUps).toEqual({ known: 4, total: 5 })
  })

  it('counts no series of one match', () => {
    expect(playerStreaksOf([match(1, [goal(back)])], facts, 'cup', persons).scored).toBeUndefined()
  })
})

describe('loyaltyOf', () => {
  it('counts the matches, the clean sheets of a goalkeeper and, for all only, the seasons', () => {
    const all = loyaltyOf(facts, 'all', persons)

    expect(holders(all.matches)).toEqual([4, ['Keeper']])
    expect(holders(all.sheets)).toEqual([4, ['Keeper']])
    expect(holders(all.seasons)).toEqual([2, ['Keeper']])
    expect(all.matches?.entries[0].years).toBe('2000–2002')
    expect(loyaltyOf(facts, 'league', persons).seasons).toBeUndefined()
    expect(loyaltyOf(facts, 'cup', persons).matches).toBeUndefined()
  })
})

describe('positionRecordsOf', () => {
  it('has the best of each line, and nothing for a line without a scorer', () => {
    const positions = positionRecordsOf(allMatches, 'all', persons)

    expect(holders(positions.attacker)).toEqual([5, ['Spits']])
    expect(holders(positions.defender)).toEqual([2, ['Bakker']])
    expect(positions.midfielder).toBeUndefined()
    expect(positions.lines).toEqual({ known: 7, total: 7 })
  })

  it('says of how many goals the line is not known', () => {
    const unknown = positionRecordsOf(allMatches, 'all', { ...persons, traits: new Map() })

    expect(unknown.lines).toEqual({ known: 0, total: 7 })
    expect(unknown.attacker).toBeUndefined()
  })
})

describe('opponentRecordsOf', () => {
  it('counts a club once, whatever its name, over every goal against it', () => {
    const opponents = opponentRecordsOf(allMatches, facts, 'all')

    // Against club 7 under two names (matches 1, 4 and 5), and against club 8.
    expect(holders(opponents.mostClubs)).toEqual([2, ['Bakker', 'Spits']])
    expect(opponents.mostAgainstOne).toMatchObject({ entries: [{ opponent: 'Club 7', surname: 'Spits' }], value: 4 })
  })
})
