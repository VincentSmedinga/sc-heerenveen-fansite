import type { PublicMatch } from '@fansite/db/queries'

import { countsFor } from './competition'
import { cupSeasonsOf, europeSeasonsOf, type SeasonProgress } from './cup-europe-seasons'

/**
 * The lines "Beker" and "Europa" of the card "Meer van …" on Seizoen (#1827, #1938): how far we
 * got in the season in the KNVB Beker, and in Europe and in the play-offs, in the words of the
 * cards of the theme pages Beker and Europa (see `cup-europe-seasons.ts`), which it reuses. The
 * play-offs are on the line Europa only: the page Europa leaves them out, as the switch of
 * competitions has them apart, but they are about a place in Europe too. A cancelled match
 * counts for nothing.
 */

/** A match as far as the play-offs need it. */
type PlayOffMatch = Pick<
  PublicMatch,
  'competition' | 'goalsAgainst' | 'goalsFor' | 'matchDate' | 'penaltiesAgainst' | 'penaltiesFor' | 'round' | 'status'
>

/** The name of a round of the old matches, `Wedstrijd 6`, which is only a number. */
const numberedRound = /^Wedstrijd \d+$/u

const lowerFirst = (text: string) => `${text.charAt(0).toLowerCase()}${text.slice(1)}`

/** Whether a match was played, with or without a result we know. */
const isPlayed = ({ status }: Pick<PublicMatch, 'status'>) => status === 'played' || status === 'result_unknown'

/** The part of the line of the cup, or undefined without a cup match. */
function cupPart(tagged: readonly (PlayOffMatch & { season: string })[], season: string, current: boolean) {
  const cup = cupSeasonsOf(tagged, current ? season : '').find((candidate) => candidate.season === season)

  return cup === undefined
    ? undefined
    : partOf(
        'KNVB Beker',
        cup.progress,
        tagged.filter((match) => match.competition === 'KNVB Beker' && match.status !== 'cancelled'),
      )
}

/** The part of the line of Europe, or undefined without a European match. */
function europePart(tagged: readonly (PlayOffMatch & { season: string })[], season: string) {
  const europe = europeSeasonsOf(tagged).find((candidate) => candidate.season === season)

  return europe === undefined
    ? undefined
    : partOf(
        europe.tournaments.join(', '),
        europe.progress,
        tagged.filter((match) => match.status !== 'cancelled' && europe.tournaments.includes(match.competition)),
      )
}

/**
 * What one part says: the name of the competition or competitions, a colon and how far we got.
 * A round without a name, or an outcome that we don't know, gives the number of matches played
 * instead. Undefined without such a match, so a part we know nothing of is not on the line.
 */
function partOf(name: string, progress: SeasonProgress, matches: readonly Pick<PublicMatch, 'status'>[]) {
  if (progress.kind === 'text') {
    return `${name}: ${lowerFirst(progress.text)}`
  }

  const played = matches.filter(isPlayed).length

  return played === 0 ? undefined : `${name}: ${played} ${played === 1 ? 'wedstrijd' : 'wedstrijden'}`
}

/** A round such as `Halve finale, wedstrijd 1/2`, without the part after the comma. */
const roundOf = (round: string) => round.split(',')[0] ?? round

/**
 * The fact of the line "Beker" for the `matches` of a season: how far we got in the KNVB Beker,
 * as "KNVB Beker: how far we got". Undefined without a cup match, so the season has no line.
 * `current` is whether it is the season going on, whose cup says "nog bezig".
 */
export function seasonCupFact(matches: readonly PublicMatch[], season: string, current: boolean) {
  const tagged = matches.map((match) => ({ ...match, season }))

  return cupPart(tagged, season, current)
}

/**
 * The fact of the line "Europa" for the `matches` of a season: the parts for Europe and the
 * play-offs that the season has, each as "Competitie: how far we got" and separated by a full
 * stop. Undefined without a match in either, so the season has no line.
 */
export function seasonEuropeFact(matches: readonly PublicMatch[], season: string) {
  const tagged = matches.map((match) => ({ ...match, season }))
  const parts = [europePart(tagged, season), playOffsPart(matches)].filter((part) => part !== undefined)

  return parts.length === 0 ? undefined : parts.join('. ')
}

/**
 * The part of the line of the play-offs: the name of the competition and the outcome of the
 * last round, which has the matches that share its name before the comma, and is "nog bezig"
 * while one of them is still to be played. The outcome is the total of those matches; a round
 * that stays level without a shoot-out has no outcome and gives the round alone. A round
 * without a name, or without a result we know, gives the number of matches played. Undefined
 * without a play-off match.
 */
function playOffsPart(matches: readonly PlayOffMatch[]) {
  const own = matches
    .filter((match) => match.status !== 'cancelled' && countsFor(match.competition, 'playoffs'))
    .toSorted((a, b) => a.matchDate.localeCompare(b.matchDate))
  const last = own.at(-1)

  if (last === undefined) {
    return undefined
  }

  const name = last.competition
  const round = roundOf(last.round)
  const legs = own.filter((match) => match.competition === name && roundOf(match.round) === round)

  if (numberedRound.test(last.round)) {
    return partOf(name, { kind: 'unnamed' }, own)
  }
  if (legs.some(({ status }) => status === 'scheduled' || status === 'postponed')) {
    return `${name}: nog bezig`
  }

  const outcome = roundOutcomeOf(legs)
  const words = lowerFirst(round)

  if (outcome === 'unknown') {
    return partOf(name, { kind: 'unknown' }, own)
  }

  return `${name}: ${{ level: words, lost: `uitgeschakeld in de ${words}`, won: `${words} gewonnen` }[outcome]}`
}

/**
 * The outcome of a round of the play-offs for us: `won` or `lost` on the total of the goals of
 * its matches, and when that is level on the shoot-out. `level` when it stays level without a
 * shoot-out, and `unknown` when a match of it has no result.
 */
function roundOutcomeOf(legs: readonly PlayOffMatch[]): 'level' | 'lost' | 'unknown' | 'won' {
  let ours = 0
  let theirs = 0

  for (const leg of legs) {
    if (leg.status !== 'played' || leg.goalsFor === null || leg.goalsAgainst === null) {
      return 'unknown'
    }
    ours += leg.goalsFor
    theirs += leg.goalsAgainst
  }
  if (ours !== theirs) {
    return ours > theirs ? 'won' : 'lost'
  }

  const shootOut = legs.findLast(
    (leg) => leg.penaltiesFor !== null && leg.penaltiesAgainst !== null && leg.penaltiesFor !== leg.penaltiesAgainst,
  )

  if (shootOut === undefined) {
    return 'level'
  }

  return (shootOut.penaltiesFor ?? 0) > (shootOut.penaltiesAgainst ?? 0) ? 'won' : 'lost'
}
