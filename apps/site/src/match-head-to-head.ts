import type { PublicSeasonWikipediaPage } from '@fansite/db/queries'
import type { HeadToHeadTally } from '@fansite/design-system'

import { clubKeysOf } from './club-keys'
import { reasonOf } from './errors'
import { resultOf } from './match-result'
import {
  clubPageAddress,
  type CountableMatch,
  type Counted,
  getClubPage,
  getSourcePages,
  getStandingsPlaces,
  incompleteSeason,
  meetingsUpTo,
  missesMeetings,
  tallyOf,
} from './opponents'
import { logFailedPart } from './part-failure'

// The card "Onderling" on the page of a played match (#2908): which of our matches against the
// club it counts, and what it says about this result. `headToHeadOfMatch` takes plain data, so
// a test needs no database. The card of the Voorbeschouwing builds on the same counting
// (`preview-head-to-head.ts`).

/** What the card says. A part that is left out has no line. */
export type HeadToHeadContent = {
  extra?: string | undefined
  meta?: string | undefined
  note?: string | undefined
  sentence?: string | undefined
  tally?: HeadToHeadTally | undefined
}

/** The note for a club against which we miss matches (see `missesMeetings`). */
export const incompleteNote = `Van ${incompleteSeason} missen we wedstrijden.`

const sinceMeta = 'Alle wedstrijden sinds 1990/91, tot en met deze.'

/** `eerste` for the first, and `3e` for any other. */
const ordinal = (count: number) => (count === 1 ? 'eerste' : `${count}e`)

const margin = (match: Counted) => match.goalsFor - match.goalsAgainst

/** Whether a shoot-out decided the match. */
const onPenalties = ({ penaltiesFor }: CountableMatch) => penaltiesFor !== null && penaltiesFor !== undefined

/** How many of the matches, from the newest on, pass the test. */
export const streakOf = (matches: readonly Counted[], test: (match: Counted) => boolean) => {
  const end = matches.findIndex((match) => !test(match))

  return end === -1 ? matches.length : end
}

const winning = (match: Counted) => resultOf(match) === 'win'
const winless = (match: Counted) => resultOf(match) !== 'win'
const unbeaten = (match: Counted) => resultOf(match) !== 'loss'

/** The card of a match, and what the credit of the page needs for it. */
export type MatchHeadToHead = {
  content: HeadToHeadContent
  /** The matches the card counts, the newest first. */
  counted: Counted[]
  /** The page of the club, or undefined when it has none. */
  href: string | undefined
  /** The pages of Wikipedia of the seasons the card counts. */
  pages: PublicSeasonWikipediaPage[]
}

/**
 * What the card says about `current`, a match against `club`. `matches` are all our matches
 * against the club, and `incomplete` is whether we miss some (`missesMeetings`). Also the
 * matches the card counts, for the credit.
 */
export function headToHeadOfMatch(
  current: CountableMatch,
  matches: readonly CountableMatch[],
  club: string,
  incomplete: boolean,
): { content: HeadToHeadContent; counted: Counted[] } {
  const { meetings, unknown } = meetingsUpTo(matches, current)
  const [newest, ...earlier] = meetings

  // Without the result of this match there is nothing to say but the link.
  if (newest === undefined || newest.id !== current.id) {
    return { content: {}, counted: [] }
  }

  // A note says that matches of the season are missing, from that season on.
  const gap = incomplete && current.season >= incompleteSeason
  const note = gap ? incompleteNote : undefined

  if (earlier.length === 0 && !unknown) {
    return {
      content: {
        note,
        sentence: gap ? undefined : `De eerste keer sinds 1990 dat we tegen ${club} speelden.`,
      },
      counted: meetings,
    }
  }

  const { drawn, lost, won } = tallyOf(meetings)
  const tally = { drawn, lost, won }

  // With an earlier result missing, an ordinal or a run would not be certain.
  if (unknown) {
    return { content: { note, tally }, counted: meetings }
  }

  return {
    content: {
      extra: extraLineOf(newest, earlier, club, gap),
      meta: sinceMeta,
      note,
      sentence: sentenceOf(newest, meetings, club, gap),
      tally,
    },
    counted: meetings,
  }
}

/**
 * The card "Onderling" of the page of a match that was played, with or without a known result,
 * or undefined: for another match, when the club can't be read, and when there is nothing to
 * show. The readings are those of the page of the club, kept for five minutes.
 */
export async function readMatchHeadToHead(
  match: CountableMatch & { opponent: string },
  slug: string,
): Promise<MatchHeadToHead | undefined> {
  if (match.status !== 'played' && match.status !== 'result_unknown') {
    return undefined
  }

  try {
    // One after the other: the readings are kept, and a reading that throws at once would leave
    // the ones beside it without anyone to catch them.
    const page = await getClubPage(slug)
    const table = await getStandingsPlaces()
    const pages = await getSourcePages()
    const href = await clubPageAddress(slug)
    const matches = page?.matches ?? []
    const keys = clubKeysOf({
      club: page?.club ?? { name: match.opponent, otherNames: [] },
      matches: [match, ...matches],
      names: page?.names ?? [],
    })
    const { content, counted } = headToHeadOfMatch(match, matches, match.opponent, missesMeetings(table, keys, matches))

    if (href === undefined && Object.values(content).every((part) => part === undefined)) {
      return undefined
    }

    const seasons = new Set(counted.map((meeting) => meeting.season))

    return { content, counted, href, pages: pages.filter((source) => seasons.has(source.season)) }
  } catch (error) {
    logFailedPart(`Could not read the matches against ${slug}: ${reasonOf(error)}`)

    return undefined
  }
}

/**
 * The extra line, the first that fits, else none. `earlier` are the earlier matches, the newest
 * first. With `incomplete` it claims no first time, as matches are missing.
 */
function extraLineOf(current: Counted, earlier: readonly Counted[], club: string, incomplete: boolean) {
  const result = resultOf(current)

  // Our first win against the club says enough by itself.
  if (result === 'win' && !earlier.some(winning)) {
    return undefined
  }

  const earlierWins = earlier.filter((match) => winning(match) && !onPenalties(match))

  if (
    !incomplete &&
    result === 'win' &&
    !onPenalties(current) &&
    earlier.length >= 4 &&
    earlierWins.length > 0 &&
    earlierWins.every((match) => margin(current) > margin(match))
  ) {
    return `Zo ruim wonnen we niet eerder van ${club}.`
  }

  const before = streakOf(earlier, result === 'win' ? winless : unbeaten)

  if (before >= 5 && result === 'win') {
    return `Na ${before} duels zonder zege weer gewonnen.`
  }
  if (before >= 5 && result === 'loss') {
    return `De eerste nederlaag na ${before} duels zonder verlies.`
  }

  const meetings = [current, ...earlier]
  const wins = streakOf(meetings, winning)

  if (wins >= 3) {
    return `De ${ordinal(wins)} zege op rij.`
  }

  const run = streakOf(meetings, unbeaten)

  return run >= 5 ? `Al ${run} duels ongeslagen.` : undefined
}

/** The sentence about this result: "Onze 3e zege op Testclub in 7 duels." */
function sentenceOf(current: Counted, meetings: readonly Counted[], club: string, incomplete: boolean) {
  const result = resultOf(current)
  const count = meetings.filter((match) => resultOf(match) === result).length

  if (incomplete && count === 1) {
    return undefined
  }

  const what = {
    draw: `Ons ${ordinal(count)} gelijkspel met ${club}`,
    loss: `Onze ${ordinal(count)} nederlaag tegen ${club}`,
    win: `Onze ${ordinal(count)} zege op ${club}`,
  }[result]

  return `${what} in ${meetings.length} duels.`
}
