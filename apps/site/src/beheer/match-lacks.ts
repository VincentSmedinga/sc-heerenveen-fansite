import type { Match, MatchRecordStatus } from '@fansite/db/schema'

import { lacksResult } from '../matches'

// What a match still lacks, for the editors. The list of the matches (its group Te doen and its
// tags), the start page of the admin and the card Aan de beurt all ask this one function, so
// they never say something else about the same match (issue 1990).

/** What a match can lack, in the order the list and the card name it. */
export const matchLacks = [
  'uitslag',
  'gegevens',
  'gegevens-nakijken',
  'ruststand',
  'toeschouwers',
  'wikipedia-wacht',
  'wikipedia-wijkt-af',
  'verschil-wacht',
] as const

export type MatchLack = (typeof matchLacks)[number]

/**
 * What a match lacks that is the work of every day in the current season: a result, a record,
 * a half-time score and the attendance. The start page counts the matches with one of them.
 */
export const workLacks: ReadonlySet<MatchLack> = new Set(['gegevens', 'ruststand', 'toeschouwers', 'uitslag'])

/** The facts of a match that decide what it lacks. */
export type LackFacts = Pick<
  Match,
  | 'attendance'
  | 'competition'
  | 'dateText'
  | 'goalsAgainst'
  | 'goalsFor'
  | 'halfTimeAgainst'
  | 'halfTimeFor'
  | 'kickoffAt'
  | 'matchDate'
  | 'status'
> & {
  /** How many differences that wait have Wikipedia saying something else. */
  differs: number
  /** How many differences that wait are not from Wikipedia: from the archive of the Fansite. */
  differsElsewhere: number
  /** How many changes of Wikipedia the importer holds back. */
  held: number
  /** The status of the record, or null when the match has none. */
  recordStatus: MatchRecordStatus | null
  /** A record that was `klaar` and is not right any more ("Klopt niet"). */
  recordToCheck: boolean
}

/**
 * Nobody counts the attendance of a cup match against an amateur club, and Wikipedia gives
 * none, so a cup match never lacks it (issue 1990).
 */
const cupCompetitions: ReadonlySet<string> = new Set(['Johan Cruijff Schaal', 'KNVB Beker'])

/**
 * What a match lacks at `now`, in the order of `matchLacks`. In every season: a result (as
 * `lacksResult`), a record that is not right any more, and a change of Wikipedia or a
 * difference that waits, also before the match is played. Only in the current season
 * (`current`), where the editors work every day: a record that is missing or not done for a
 * match that is over, and the half-time score and the attendance of a match that was played
 * with a score. The older seasons have almost no records; their gaps stay on Kwaliteit van
 * wedstrijden.
 */
export function lacksOf(match: LackFacts, { current, now }: { current: boolean; now: Date }): MatchLack[] {
  const withoutResult = lacksResult(match, now)
  const scored = match.status === 'played' && match.goalsFor !== null && match.goalsAgainst !== null
  const over = match.status === 'played' || withoutResult
  const lacks: Record<MatchLack, boolean> = {
    gegevens: current && over && (match.recordStatus === null || match.recordStatus === 'bezig'),
    'gegevens-nakijken': match.recordToCheck,
    ruststand: current && scored && (match.halfTimeFor === null || match.halfTimeAgainst === null),
    toeschouwers:
      current && match.status === 'played' && match.attendance === null && !cupCompetitions.has(match.competition),
    uitslag: withoutResult,
    'verschil-wacht': match.differsElsewhere > 0,
    'wikipedia-wacht': match.held > 0,
    'wikipedia-wijkt-af': match.differs > 0,
  }

  return matchLacks.filter((lack) => lacks[lack])
}
