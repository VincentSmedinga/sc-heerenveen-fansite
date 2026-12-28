import type { PlayerReportStats } from '@fansite/db/match-reports'
import type { PublicMatch } from '@fansite/db/queries'
import type { PlayerGoalsRow } from '@fansite/design-system'

import type { CompetitionChoice } from './competition'

import { topScorersOf } from './matches'
import { textSortName } from './player-name'
import { cardsOf, hrefOf, nameOf, sortNameOf } from './report-figures'

export type SeasonPlayerRow = PlayerGoalsRow & {
  red: number
  /** What a table sorts the name on: the family name without its prefix. */
  sortName: string
  yellow: number
}

/**
 * The players of a season of which we have no line-ups in the competitions of the choice:
 * whoever scored, by the goals of the matches, and whoever got a card (`players`, from the
 * figures of that choice, see `withUnreportedCards`), the most goals first. `cards` says
 * whether any of them has a card, without which the table has no columns for them.
 */
export function playersWithoutLineUps(
  matches: PublicMatch[],
  players: readonly PlayerReportStats[],
  competition: CompetitionChoice,
): { cards: boolean; rows: SeasonPlayerRow[] } {
  const carded = new Map(
    players
      .filter((stats) => stats.redCards + stats.yellowCards > 0)
      .toSorted((a, b) => sortNameOf(a).localeCompare(sortNameOf(b), 'nl'))
      .map((stats) => [keyOf({ ...nameOf(stats), ...hrefOf(stats) }), stats]),
  )
  const scorers = topScorersOf(matches, competition).map((scorer): SeasonPlayerRow => {
    const key = keyOf(scorer)
    const found = carded.get(key)

    carded.delete(key)

    return {
      givenName: scorer.givenName,
      goals: scorer.goals,
      href: scorer.href,
      id: scorer.id,
      sortName:
        found === undefined ? textSortName(`${scorer.givenName ?? ''} ${scorer.surname}`.trim()) : sortNameOf(found),
      surname: scorer.surname,
      ...(found === undefined ? { red: 0, yellow: 0 } : cardsOf(found)),
    }
  })
  const others = [...carded.values()].map((stats): SeasonPlayerRow => ({
    goals: 0,
    id: stats.playerId,
    sortName: sortNameOf(stats),
    ...cardsOf(stats),
    ...nameOf(stats),
    ...hrefOf(stats),
  }))
  const rows = [...scorers, ...others]

  return { cards: rows.some(({ red, yellow }) => red + yellow > 0), rows }
}

/** What tells that a scorer and a player with a card are one: the page, or else the name. */
const keyOf = ({ givenName, href, surname }: Pick<PlayerGoalsRow, 'givenName' | 'href' | 'surname'>) =>
  href ?? `${givenName ?? ''} ${surname}`.trim()
