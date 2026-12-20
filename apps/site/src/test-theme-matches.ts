import type { PublicMatch } from '@fansite/db/queries'

import type { MatchFormation } from './formations'
import type { AllMatch } from './matches'

import { matchData } from './test-matches'

/*
 * Made-up matches of the season 2025/26, for the tests of the theme pages Doelpunten and
 * Rondom: a home win and an away draw in the Eredivisie and a home defeat in the cup, with the
 * minutes of every goal, a penalty on each side, a referee and a number of visitors. So all
 * matches together have 5–6 goals and one clean sheet, an average of 22,500 visitors at home
 * with the most, 25,000, against Voorbeeld United, and two referees.
 */

const goal = (minute: number, ours: boolean, penalty = false, stoppageMinutes: null | number = null) => ({
  ...matchData.matches[1]!.goals[0]!,
  minute,
  ours,
  penalty,
  stoppageMinutes,
})

const themed = (match: Partial<PublicMatch>): AllMatch => ({
  ...(matchData.matches[0] as PublicMatch),
  clubName: null,
  clubSlug: null,
  opponentCountry: null,
  season: '2025/26',
  ...match,
})

export const themeMatches: AllMatch[] = [
  themed({
    attendance: 20000,
    goals: [goal(10, true), goal(40, true, true), goal(85, true)],
    goalsAgainst: 0,
    goalsFor: 3,
    matchDate: '2025-09-20',
    opponent: 'Vorig Seizoen FC',
    referee: 'Jan Voorbeeld',
    refereeCountry: null,
    refereeFamilyName: 'Voorbeeld',
    refereeGivenName: null,
  }),
  themed({
    attendance: 15000,
    goals: [goal(20, true), goal(30, false, true), goal(50, true), goal(90, false, false, 2)],
    goalsAgainst: 2,
    goalsFor: 2,
    home: false,
    matchDate: '2025-10-04',
    opponent: 'Testdorp FC',
    referee: 'Karin Proefstad',
    refereeCountry: null,
    refereeFamilyName: 'Proefstad',
    refereeGivenName: null,
  }),
  themed({
    attendance: 25000,
    competition: 'KNVB Beker',
    goals: [goal(5, false), goal(25, false), goal(55, false), goal(75, false)],
    goalsAgainst: 4,
    goalsFor: 0,
    matchDate: '2025-10-28',
    opponent: 'Voorbeeld United',
    referee: 'Jan Voorbeeld',
    refereeCountry: null,
    refereeFamilyName: 'Voorbeeld',
    refereeGivenName: null,
    round: 'Tweede ronde',
  }),
]

const formation = (
  shape: string,
  competition: MatchFormation['competition'],
  goalsFor: number,
  goalsAgainst: number,
) => ({
  competition,
  formation: shape,
  goalsAgainst,
  goalsFor,
  penaltiesAgainst: null,
  penaltiesFor: null,
})

export const themeFormations = [formation('4-3-3', 'Eredivisie', 3, 0), formation('4-3-3', 'Eredivisie', 2, 2)]

/** The same matches without anything the cards of Rondom count. */
export const bareMatches: AllMatch[] = themeMatches.map((match) => ({
  ...match,
  attendance: null,
  referee: null,
  refereeCountry: null,
  refereeFamilyName: null,
  refereeGivenName: null,
}))
