// The results of matches that the archive of the old Fansite recorded nothing of and that no
// import reads, typed in by hand with their sources (#2725). The step `uitslagenlijst` of the
// import of the old Fansite applies the list, and the site reads it to give such a match a page
// and to name the sources. It is in this package because both read it.

import type { Competition } from './schema.ts'

/** A goal of a listed result, with the minute on the clock and the added time, as `90+2`. */
export type ListedGoal = { minute: number; ours: boolean; player: string; stoppageMinutes: null | number }

export type ListedResult = {
  competition: Competition
  /** The date of the match, as `YYYY-MM-DD`. */
  date: string
  /** The goals in the order of the clock. Empty for a goalless match. */
  goals: readonly ListedGoal[]
  /** The score of sc Heerenveen and of the opponent, whoever was at home. */
  goalsAgainst: number
  goalsFor: number
  /** The page of the Dutch Wikipedia with the goals, when there are any. */
  goalsPage?: ListedSource
  home: boolean
  /** The name of the opponent, for the log. */
  opponent: string
  /** The pages of the Dutch Wikipedia with the result. */
  resultPage: ListedSource
  /** The page of RSSSF with the result. */
  rsssf: ListedSource
  season: string
}

/** A page a listed result or its goals come from. */
export type ListedSource = { name: string; url: string }

const europeanMatches: ListedSource = {
  name: 'Lijst van Europese wedstrijden van sc Heerenveen',
  url: 'https://nl.wikipedia.org/wiki/Lijst_van_Europese_wedstrijden_van_sc_Heerenveen',
}

const season2006: ListedSource = {
  name: 'Sc Heerenveen in het seizoen 2006/07',
  url: 'https://nl.wikipedia.org/wiki/Sc_Heerenveen_in_het_seizoen_2006/07',
}

const intertoto = (year: number, suffix: string): ListedSource => ({
  name: `RSSSF, Intertoto Cup ${year}`,
  url: `https://www.rsssf.org/tablesu/uic${suffix}.html`,
})

const europe2006: ListedSource = {
  name: 'RSSSF, Europese wedstrijden 2006/07',
  url: 'https://www.rsssf.org/ec/ec200607.html',
}

const goal = (ours: boolean, player: string, minute: number, stoppageMinutes: null | number = null): ListedGoal => ({
  minute,
  ours,
  player,
  stoppageMinutes,
})

export const listedResults: readonly ListedResult[] = [
  {
    competition: 'Intertoto Cup',
    date: '1996-06-22',
    goals: [],
    goalsAgainst: 0,
    goalsFor: 0,
    home: false,
    opponent: 'Sligo Rovers',
    resultPage: europeanMatches,
    rsssf: intertoto(1996, '96'),
    season: '1996/97',
  },
  {
    competition: 'Intertoto Cup',
    date: '1997-07-05',
    goals: [],
    goalsAgainst: 0,
    goalsFor: 0,
    home: true,
    opponent: 'Polonia Warszawa',
    resultPage: europeanMatches,
    rsssf: intertoto(1997, '97'),
    season: '1997/98',
  },
  {
    competition: 'UEFA Cup',
    date: '2006-10-19',
    goals: [],
    goalsAgainst: 0,
    goalsFor: 0,
    home: false,
    opponent: 'CA Osasuna',
    resultPage: europeanMatches,
    rsssf: europe2006,
    season: '2006/07',
  },
  {
    competition: 'UEFA Cup',
    date: '2006-11-02',
    goals: [goal(false, 'Lekić', 45), goal(false, 'Lekić', 60)],
    goalsAgainst: 2,
    goalsFor: 0,
    goalsPage: season2006,
    home: true,
    opponent: 'Odense BK',
    resultPage: europeanMatches,
    rsssf: europe2006,
    season: '2006/07',
  },
  {
    competition: 'UEFA Cup',
    date: '2006-11-23',
    goals: [goal(true, 'Danijel Pranjić', 21), goal(false, 'Budan', 23), goal(false, 'Budan', 73)],
    goalsAgainst: 2,
    goalsFor: 1,
    goalsPage: season2006,
    home: false,
    opponent: 'Parma FC',
    resultPage: europeanMatches,
    rsssf: europe2006,
    season: '2006/07',
  },
  {
    competition: 'UEFA Cup',
    date: '2006-12-14',
    goals: [goal(true, 'Afonso Alves', 90, 2)],
    goalsAgainst: 0,
    goalsFor: 1,
    goalsPage: season2006,
    home: true,
    opponent: 'RC Lens',
    resultPage: europeanMatches,
    rsssf: europe2006,
    season: '2006/07',
  },
]

type ListedMatch = { competition: string; home: boolean; matchDate: string; season: string }

/** Whether the stored goals of a match are those of its line of the list, in any order. */
export function hasListedGoals(
  stored: readonly { minute: null | number; ours: boolean; sourceName: string; stoppageMinutes: null | number }[],
  line: ListedResult,
): boolean {
  const key = (ours: boolean, player: string, minute: null | number, stoppage: null | number) =>
    `${ours}|${player}|${minute}|${stoppage}`
  const have = stored.map((one) => key(one.ours, one.sourceName, one.minute, one.stoppageMinutes)).toSorted()
  const want = line.goals.map((one) => key(one.ours, one.player, one.minute, one.stoppageMinutes)).toSorted()

  return have.length === want.length && have.every((one, index) => one === want[index])
}

/** Whether a match has the score of its line of the list. */
export function hasListedScore(
  match: { goalsAgainst: null | number; goalsFor: null | number },
  line: ListedResult,
): boolean {
  return match.goalsFor === line.goalsFor && match.goalsAgainst === line.goalsAgainst
}

/** The line of the list for a match, whatever result the match has now. */
export function listedResultFor(
  match: ListedMatch,
  list: readonly ListedResult[] = listedResults,
): ListedResult | undefined {
  return list.find(
    (one) =>
      one.season === match.season &&
      one.competition === match.competition &&
      one.date === match.matchDate &&
      one.home === match.home,
  )
}
