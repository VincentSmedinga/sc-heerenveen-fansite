import { homeFirst } from '@fansite/design-system/score'

import type { MomentKind } from './player-career'
import type { PlayerPage } from './player-page'
import type { CareerMatch, PlayerSeasonFacts } from './player-seasons'

import { listText } from './player-career'
import { everyReport } from './player-seasons'

/** One row of the card Mijlpalen: a match, or words such as "Nooit in de basis". */
export type Milestone = ({ match: CareerMatch } | { text: string }) & { term: string }

export type PlayerMilestones = {
  /** Which rows are left out because line-ups or reports are missing, in words. */
  note: string | undefined
  rows: readonly Milestone[]
  /** The moments of Loopbaan that the card already says (see `careerMoments`). */
  shown: ReadonlySet<MomentKind>
}

/** A line of the pitch whose card names the first clean sheet, not the first goal. */
const namesCleanSheet = (line: PlayerPage['line']) => line === 'doelman' || line === 'verdediger'

/** How many seasons the note names before it says "een deel van zijn seizoenen". */
const namedSeasons = 3

const byDay = (first: { match: CareerMatch }, second: { match: CareerMatch }) =>
  first.match.matchDate.localeCompare(second.match.matchDate) || first.match.id - second.match.id

/**
 * The card Mijlpalen of the page of a player (#2475): his debut, his first start, his first
 * goal (for a goalkeeper or defender: his first clean sheet) and his last match. A row is there
 * only when it is certain, else `undefined` is returned when there is no row at all. `current`
 * is the season that is running, and `playsNow` whether he is in its squad: a player who left
 * during it has a last match.
 *
 * A debut is certain when we have our line-up of eleven, from a finished report or not, of
 * every match of that season and of each season of his before it. The last match is the same
 * for that season and each later one. A first goal needs the maker of every goal up to that
 * season (`everyScorer`), a first clean sheet every finished report up to it (`everyReport`).
 */
export function playerMilestonesOf(
  facts: PlayerSeasonFacts,
  line: PlayerPage['line'],
  current: string,
  playsNow: boolean,
): PlayerMilestones | undefined {
  const seasons = [...new Set(facts.players.map((row) => row.season))].sort()
  const countsOf = (season: string) => facts.matchCounts.find((row) => row.season === season)
  // A season that runs and has no match yet misses nothing.
  const lacksLineups = (season: string) => {
    const counts = countsOf(season)

    return counts === undefined ? season < current : counts.lineups < counts.played || (counts.unknownResults ?? 0) > 0
  }
  const lacksReports = (season: string) =>
    countsOf(season) === undefined ? season < current : !everyReport(countsOf(season))
  const lacksScorers = (season: string) => {
    const counts = countsOf(season)

    return counts === undefined
      ? season < current
      : (counts.unknownScorers ?? 0) > 0 || (counts.unknownResults ?? 0) > 0
  }

  const onPitch = [...(facts.everyMatch ?? [])].sort(byDay)
  const debut = onPitch[0]
  const firstStart = onPitch.find((appearance) => appearance.starter)
  const lastMatch = onPitch.at(-1)
  const firstGoal = [...facts.goals].sort(byDay)[0]
  const firstCleanSheet = facts.appearances
    .filter(({ goalsAgainst, red, starter, substituted }) => starter && !substituted && !red && goalsAgainst === 0)
    .sort(byDay)[0]

  // The seasons that stand in the way of a row: those up to its season, or all of them when
  // there is no match to name.
  const upTo = (season: string | undefined, lacks: (season: string) => boolean) =>
    seasons.filter((other) => (season === undefined || other <= season) && lacks(other))
  const debutGaps = upTo(debut?.season, lacksLineups)
  const startGaps = upTo(firstStart?.season, lacksLineups)
  const lastGaps = seasons.filter(
    (season) => (lastMatch === undefined || season >= lastMatch.season) && lacksLineups(season),
  )

  const rows: Milestone[] = []
  const shown = new Set<MomentKind>()
  const unknown: string[] = []
  const lineupGaps = new Set<string>()
  const missing = (term: string, gaps: readonly string[]) => {
    unknown.push(term)
    gaps.forEach((season) => lineupGaps.add(season))
  }
  const debutKnown = debut !== undefined && debutGaps.length === 0
  const startsAtDebut = debutKnown && firstStart !== undefined && firstStart.match.id === debut.match.id

  if (debutKnown) {
    rows.push({ match: debut.match, term: startsAtDebut ? 'Debuut, meteen in de basis' : 'Debuut' })
    shown.add('first-match')
  } else if (debutGaps.length > 0) {
    missing('debuut', debutGaps)
  }

  if (firstStart !== undefined && startGaps.length === 0) {
    if (!startsAtDebut) {
      rows.push({ match: firstStart.match, term: 'Basisdebuut' })
    }
  } else if (startGaps.length > 0) {
    missing('basisdebuut', startGaps)
  } else if (debut !== undefined) {
    rows.push({ term: 'Basisdebuut', text: playsNow ? 'Nog niet in de basis' : 'Nooit in de basis' })
  }

  let cleanSheetGaps: string[] = []

  if (namesCleanSheet(line)) {
    if (firstCleanSheet !== undefined) {
      cleanSheetGaps = upTo(firstCleanSheet.season, lacksReports)

      if (cleanSheetGaps.length === 0) {
        rows.push({ match: firstCleanSheet.match, term: 'Eerste keer de nul' })
      }
    }
  } else if (firstGoal !== undefined && upTo(firstGoal.season, lacksScorers).length === 0) {
    rows.push({ match: firstGoal.match, term: 'Eerste doelpunt' })
    shown.add('first-goal')
  }

  if (!playsNow) {
    if (lastMatch !== undefined && lastGaps.length === 0) {
      rows.push({ match: lastMatch.match, term: 'Laatste wedstrijd' })
      shown.add('last-match')
    } else if (lastGaps.length > 0) {
      missing('laatste wedstrijd', lastGaps)
    }
  }

  if (rows.length === 0) {
    return undefined
  }

  const notes = [
    ...(unknown.length === 0 ? [] : [noteText(unknown, [...lineupGaps].sort(), 'opstellingen')]),
    ...(cleanSheetGaps.length === 0 ? [] : [noteText(['eerste keer de nul'], cleanSheetGaps, 'verslagen')]),
  ]

  return { note: notes.length === 0 ? undefined : notes.join(' '), rows, shown }
}

/** "Zijn debuut en basisdebuut weten we niet: van 1993/94 hebben we niet alle opstellingen." */
function noteText(terms: readonly string[], seasons: readonly string[], what: string) {
  const which = seasons.length > namedSeasons ? 'een deel van zijn seizoenen' : listText(seasons)

  return `Zijn ${listText(terms)} weten we niet: van ${which} hebben we niet alle ${what}.`
}

const shortDayFormat = new Intl.DateTimeFormat('nl-NL', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
  year: 'numeric',
})

/** A day with a short month: `22 aug 1998`. */
export const shortDayText = (day: string) => shortDayFormat.format(new Date(`${day}T12:00:00Z`))

/** The opponent, where we played and the score with the home club first: `Vitesse uit 3–0`. */
export function milestoneMatchText({ goalsAgainst, goalsFor, home, neutral, opponent }: CareerMatch) {
  const venue = neutral ? 'neutraal' : home ? 'thuis' : 'uit'

  // The word joiners keep a score on one line.
  return `${opponent} ${venue} ${homeFirst(home, goalsFor, goalsAgainst).join('\u2060–\u2060')}`
}
