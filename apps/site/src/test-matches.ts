import type { PublicLeagueResult, PublicMatch } from '@fansite/db/queries'

import type { getAllMatches, getCoachResultData, MatchData } from './matches'

/*
 * Made-up matches, a table and the pages they credit, for the tests of the pages that show
 * them. Read it with the afternoon of Friday 23 October 2026 (Dutch time) as now.
 */

const noGoals: PublicMatch['goals'] = []

const base = {
  afterNinetyAgainst: null,
  afterNinetyFor: null,
  attendance: null,
  dataSource: 'wikipedia',
  dateText: null,
  extraTime: false,
  goals: noGoals,
  goalsAgainst: null,
  goalsFor: null,
  kickoffAt: null,
  neutral: false,
  note: null,
  penaltiesAgainst: null,
  penaltiesFor: null,
  referee: null,
  refereeCountry: null,
  refereeFamilyName: null,
  refereeGivenName: null,
  stadium: null,
} as const

export const matchData: MatchData = {
  announcements: [],
  coaches: [],
  edited: false,
  groupStandings: [],
  matches: [
    {
      ...base,
      attendance: 24500,
      competition: 'Eredivisie',
      goalsAgainst: 1,
      goalsFor: 3,
      home: true,
      kickoffAt: new Date('2026-09-20T14:30:00Z'),
      matchDate: '2026-09-20',
      opponent: 'Oud Resultaat',
      round: 'Speelronde 7',
      status: 'played',
    },
    {
      ...base,
      competition: 'Eredivisie',
      goals: [
        {
          minute: 34,
          ours: true,
          ownGoal: false,
          penalty: false,
          personFamilyName: null,
          personFamilyNamePrefix: null,
          personGivenName: null,
          personId: null,
          personSlug: null,
          player: 'Proefman',
          playerId: null,
          playerPage: null,
          stoppageMinutes: null,
        },
        {
          minute: 45,
          ours: true,
          ownGoal: false,
          penalty: false,
          personFamilyName: null,
          personFamilyNamePrefix: null,
          personGivenName: null,
          personId: null,
          personSlug: null,
          player: 'Nepper',
          playerId: null,
          playerPage: null,
          stoppageMinutes: 1,
        },
      ],
      goalsAgainst: 0,
      goalsFor: 2,
      home: true,
      kickoffAt: new Date('2026-10-04T14:30:00Z'),
      matchDate: '2026-10-04',
      opponent: 'Testdorp FC',
      round: 'Speelronde 8',
      stadium: 'Stadion Proeflaan',
      status: 'played',
    },
    {
      ...base,
      competition: 'Eredivisie',
      goals: [
        {
          minute: 12,
          ours: false,
          ownGoal: false,
          penalty: false,
          personFamilyName: null,
          personFamilyNamePrefix: null,
          personGivenName: null,
          personId: null,
          personSlug: null,
          player: 'Teststraat',
          playerId: null,
          playerPage: null,
          stoppageMinutes: null,
        },
        {
          minute: 40,
          ours: true,
          ownGoal: false,
          penalty: false,
          personFamilyName: null,
          personFamilyNamePrefix: null,
          personGivenName: null,
          personId: null,
          personSlug: null,
          player: 'Proefman',
          playerId: null,
          playerPage: null,
          stoppageMinutes: null,
        },
        {
          minute: 63,
          ours: true,
          ownGoal: false,
          penalty: false,
          personFamilyName: null,
          personFamilyNamePrefix: null,
          personGivenName: null,
          personId: null,
          personSlug: null,
          player: 'Kopie',
          playerId: null,
          playerPage: null,
          stoppageMinutes: null,
        },
        {
          minute: 90,
          ours: false,
          ownGoal: false,
          penalty: false,
          personFamilyName: null,
          personFamilyNamePrefix: null,
          personGivenName: null,
          personId: null,
          personSlug: null,
          player: 'Nepper',
          playerId: null,
          playerPage: null,
          stoppageMinutes: 3,
        },
      ],
      goalsAgainst: 2,
      goalsFor: 2,
      home: false,
      kickoffAt: new Date('2026-10-11T14:30:00Z'),
      matchDate: '2026-10-11',
      opponent: 'Voorbeeld United',
      round: 'Speelronde 9',
      stadium: 'Voorbeeldpark',
      status: 'played',
    },
    {
      ...base,
      competition: 'KNVB Beker',
      goalsAgainst: 0,
      goalsFor: 1,
      home: false,
      kickoffAt: new Date('2026-10-20T18:45:00Z'),
      matchDate: '2026-10-20',
      opponent: 'SV Proefdorp',
      round: 'Tweede ronde',
      status: 'played',
    },
    {
      ...base,
      competition: 'Eredivisie',
      home: true,
      kickoffAt: new Date('2026-10-20T12:00:00Z'),
      matchDate: '2026-10-21',
      opponent: 'Demo Boys',
      round: 'Speelronde 5',
      stadium: 'Stadion Proeflaan',
      status: 'postponed',
    },
    {
      ...base,
      competition: 'Eredivisie',
      home: true,
      kickoffAt: new Date('2026-10-28T18:45:00Z'),
      matchDate: '2026-10-28',
      opponent: 'Proefstad SV',
      round: 'Speelronde 10',
      stadium: 'Stadion Proeflaan',
      status: 'scheduled',
    },
    {
      ...base,
      competition: 'Eredivisie',
      dateText: '12-14 februari 2027',
      home: false,
      matchDate: '2027-02-12',
      opponent: 'Nepstad Rangers',
      round: 'Speelronde 22',
      stadium: 'Nepstadion',
      status: 'scheduled',
    },
  ] satisfies PublicMatch[],
  pages: [
    {
      kind: 'standings',
      language: 'nl',
      readAt: new Date('2026-10-23T12:05:00Z'),
      title: 'Eredivisie 2026/27 (mannenvoetbal)',
    },
    {
      kind: 'programme',
      language: 'nl',
      readAt: new Date('2026-10-23T12:05:00Z'),
      title: 'Eredivisie 2026/27 (mannenvoetbal)/Wedstrijden',
    },
    { kind: 'cup', language: 'nl', readAt: new Date('2026-10-23T11:05:00Z'), title: 'KNVB Beker 2026/27 (mannen)' },
  ],
  season: '2026/27',
  standings: [
    {
      club: 'Demo Boys',
      competition: 'Eredivisie',
      drawn: 1,
      goalDifference: 1,
      goalsAgainst: 4,
      goalsFor: 5,
      lost: 0,
      played: 2,
      points: 4,
      pointsDeducted: 0,
      position: 1,
      validOn: '2026-10-18',
      won: 1,
    },
    {
      club: 'sc Heerenveen',
      competition: 'Eredivisie',
      drawn: 0,
      goalDifference: 3,
      goalsAgainst: 0,
      goalsFor: 3,
      lost: 0,
      played: 2,
      points: 6,
      pointsDeducted: 0,
      position: 2,
      validOn: '2026-10-18',
      won: 2,
    },
    {
      club: 'Testdorp FC',
      competition: 'Eredivisie',
      drawn: 1,
      goalDifference: -2,
      goalsAgainst: 4,
      goalsFor: 2,
      lost: 1,
      played: 2,
      points: 1,
      pointsDeducted: 0,
      position: 3,
      validOn: '2026-10-18',
      won: 0,
    },
  ],
}

/*
 * The results of the league that go with the table above: every club has as many as the table
 * says it played, so the card Stand has its switch. In round 7 the match of sc Heerenveen has
 * another opponent than the results do, the way `Excelsior` is `Excelsior Rotterdam`.
 */
export const leagueResultsData: PublicLeagueResult[] = [
  { awayClub: 'Demo Boys', awayGoals: 1, homeClub: 'sc Heerenveen', homeGoals: 3, playedOn: '2026-09-20', round: 7 },
  { awayClub: 'Testdorp FC', awayGoals: 0, homeClub: 'sc Heerenveen', homeGoals: 2, playedOn: '2026-10-04', round: 8 },
  { awayClub: 'Testdorp FC', awayGoals: 1, homeClub: 'Demo Boys', homeGoals: 1, playedOn: '2026-10-11', round: 9 },
]

/**
 * The nine league matches of a round of made-up clubs, for the line of our place per round: sc
 * Heerenveen plays Club 01, Club 02 plays Club 03 and so on, and every match ends 0-0 except
 * ours, which sc Heerenveen wins by `goals` to 0. A season of these has all 18 clubs.
 */
export const leagueRoundOf = (round: number, goals = 0): PublicLeagueResult[] =>
  Array.from({ length: 9 }, (_, pair) => ({
    awayClub: pair === 0 ? 'Club 01' : `Club ${String(pair * 2 + 1).padStart(2, '0')}`,
    awayGoals: 0,
    homeClub: pair === 0 ? 'sc Heerenveen' : `Club ${String(pair * 2).padStart(2, '0')}`,
    homeGoals: pair === 0 ? goals : 0,
    playedOn: '2026-09-20',
    round,
  }))

/** The head coaches and match days the card "Resultaten per hoofdtrainer" is made from. */
export const coachResultData: Awaited<ReturnType<typeof getCoachResultData>> = {
  coaches: [
    {
      endDate: '2026-01-10',
      endPrecision: 'day',
      interim: false,
      name: 'Anna Voorbeeld',
      startDate: '2024-07-01',
      startPrecision: 'day',
      wikipediaPage: null,
    },
    {
      endDate: null,
      endPrecision: null,
      interim: true,
      name: 'Piet Proef',
      startDate: '2026-01-11',
      startPrecision: 'day',
      wikipediaPage: null,
    },
  ],
  matchDays: [
    {
      competition: 'Eredivisie',
      goalsAgainst: 0,
      goalsFor: 2,
      matchDate: '2025-09-14',
      penaltiesAgainst: null,
      penaltiesFor: null,
      season: '2025/26',
      status: 'played',
    },
    {
      competition: 'KNVB Beker',
      goalsAgainst: 1,
      goalsFor: 1,
      matchDate: '2025-10-30',
      penaltiesAgainst: null,
      penaltiesFor: null,
      season: '2025/26',
      status: 'played',
    },
    {
      competition: 'Eredivisie',
      goalsAgainst: 3,
      goalsFor: 1,
      matchDate: '2026-02-01',
      penaltiesAgainst: null,
      penaltiesFor: null,
      season: '2025/26',
      status: 'played',
    },
  ],
}

/**
 * Our league matches of a season in the form of `getAllMatches`, for the card Opvallende
 * uitslagen: for each the club, home or away, and our goals first, or null for a match still to
 * play. The club has a slug made from its name.
 */
export const allMatchesOf = (
  season: string,
  matches: readonly (readonly [club: string, home: boolean, score: null | readonly [number, number]])[],
): Awaited<ReturnType<typeof getAllMatches>> =>
  matches.map(([club, home, score], index) => ({
    ...base,
    clubName: club,
    clubSlug: club.toLowerCase().replaceAll(' ', '-'),
    competition: 'Eredivisie',
    goalsAgainst: score?.[1] ?? null,
    goalsFor: score?.[0] ?? null,
    home,
    matchDate: `${season.slice(0, 4)}-09-${String(index + 10)}`,
    opponent: club,
    opponentCountry: null,
    round: `Speelronde ${String(index + 1)}`,
    season,
    status: score === null ? 'scheduled' : 'played',
  }))
