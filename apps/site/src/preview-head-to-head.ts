import type { HeadToHeadTally } from '@fansite/design-system'

import { isAtHome, isAway, type MatchPlace } from '@fansite/db/venue'

import { clubKeysOf } from './club-keys'
import { reasonOf } from './errors'
import { type HeadToHeadContent, incompleteNote, streakOf } from './match-head-to-head'
import { resultOf } from './match-result'
import {
  type ClubPage,
  type CountableMatch,
  type Counted,
  getStandingsPlaces,
  meetingsOf,
  missesMeetings,
  opponentsPath,
  tallyOf,
} from './opponents'
import { logFailedPart } from './part-failure'

// The card "Onderling" of the Voorbeschouwing (#2909): the card of a played match (#2908), but
// for a match to come. It counts all our matches against the club so far, at home, away and on
// neutral ground, and says how it went, never what a win would mean. `headToHeadOfPreview`
// takes plain data, so a test needs no database.

/** What the card says, and the matches it counts, for the credit. */
export type PreviewHeadToHead = {
  content: HeadToHeadContent
  /** The matches the card counts, the newest first. */
  counted: Counted[]
  /** The page of the club, or undefined when we never played it. */
  href: string | undefined
}

const sinceMeta = 'Alle wedstrijden sinds 1990/91.'

const duels = (count: number) => (count === 1 ? '1 duel' : `${count} duels`)

const wins = (count: number) => (count === 1 ? '1 zege' : `${count} zeges`)

/**
 * What the card says before `next`, a match against `club`, or undefined when there is nothing
 * to say. `matches` are all our matches against the club, the newest first, and `incomplete`
 * is whether we miss some (`missesMeetings`): then no line claims something never happened.
 */
export function headToHeadOfPreview(
  matches: readonly (CountableMatch & MatchPlace)[],
  next: MatchPlace,
  club: string,
  incomplete: boolean,
): undefined | { content: HeadToHeadContent; counted: Counted[] } {
  const meetings = meetingsOf(matches, 'all')
  const unknown = matches.some((match) => match.status === 'result_unknown')
  const note = incomplete ? incompleteNote : undefined

  if (meetings.length === 0) {
    // Without a counted match there is nothing to say when matches are missing or one has no
    // known result, and the club may have no page to link to.
    return incomplete || unknown
      ? undefined
      : { content: { sentence: `Sinds 1990 speelden we niet eerder tegen ${club}.` }, counted: meetings }
  }

  const { drawn, lost, won } = tallyOf(meetings)
  const tally: HeadToHeadTally = { drawn, lost, won }

  // With an earlier result missing, a sentence or a run would not be certain.
  if (unknown) {
    return { content: { note, tally }, counted: meetings }
  }

  const sentence =
    won > 0
      ? `Tot nu toe ${wins(won)} op ${club} in ${duels(meetings.length)}.`
      : incomplete
        ? undefined
        : `Tot nu toe nog geen zege op ${club} in ${duels(meetings.length)}.`

  return {
    content: {
      extra: runOf(meetings, club),
      meta: [sinceMeta, sideOf(meetings, next, incomplete)].filter(Boolean).join(' '),
      note,
      sentence,
      tally,
    },
    counted: meetings,
  }
}

/**
 * The card "Onderling" of a Voorbeschouwing against the club of `page`, or undefined when there
 * is nothing to show or the league tables can't be read.
 */
export async function readPreviewHeadToHead(
  page: ClubPage,
  next: MatchPlace & { opponent: string },
  slug: string,
): Promise<PreviewHeadToHead | undefined> {
  try {
    const table = await getStandingsPlaces()
    const keys = clubKeysOf({ club: page.club, matches: [next, ...page.matches], names: page.names })
    const card = headToHeadOfPreview(page.matches, next, next.opponent, missesMeetings(table, keys, page.matches))

    if (card === undefined) {
      return undefined
    }

    // A club we never played has no page.
    return { ...card, href: card.counted.length > 0 ? `${opponentsPath}/${slug}` : undefined }
  } catch (error) {
    logFailedPart(`Could not read the matches against ${slug}: ${reasonOf(error)}`)

    return undefined
  }
}

/** The extra line about a run that is still going, the first that fits, else none. */
function runOf(meetings: readonly Counted[], club: string) {
  const won = streakOf(meetings, (match) => resultOf(match) === 'win')

  if (won >= 3) {
    return `${won} zeges op rij.`
  }

  const unbeaten = streakOf(meetings, (match) => resultOf(match) !== 'loss')

  if (unbeaten >= 5) {
    return `Al ${unbeaten} duels ongeslagen.`
  }

  const winless = streakOf(meetings, (match) => resultOf(match) !== 'win')

  return winless >= 5 ? `Al ${winless} duels wonnen we niet van ${club}.` : undefined
}

/**
 * The record on the side of the match to come: "Thuis: 8 zeges in 38 duels." Nothing on neutral
 * ground, without a meeting on that side, or when it would say "no win yet" with matches
 * missing.
 */
function sideOf(meetings: readonly Counted<CountableMatch & MatchPlace>[], next: MatchPlace, incomplete: boolean) {
  if (next.neutral) {
    return undefined
  }

  const there = meetings.filter(next.home ? isAtHome : isAway)
  const won = there.filter((match) => resultOf(match) === 'win').length

  if (there.length === 0 || (won === 0 && incomplete)) {
    return undefined
  }

  return `${next.home ? 'Thuis' : 'Uit'}: ${won === 0 ? 'nog geen zege' : wins(won)} in ${duels(there.length)}.`
}
