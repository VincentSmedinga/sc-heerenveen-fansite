// What the page of a match with a record and the page of one without share (#2744): the facts,
// the round, the cards beside the column of the line-up and the areas of the page.

import type { RecordedPlayerName } from '@fansite/db/match-records'
import type { Match } from '@fansite/db/schema'
import type { ComponentProps, ReactNode } from 'react'

import { isOldMatch } from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { CardColumns, HeadToHeadCard, type MatchHeaderFact, Page } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import type { MatchHeadToHead } from '#src/match-head-to-head'
import type { SourcedMatch } from '#src/match-sources'

import { reasonOf } from '#src/errors'
import { FjouwerCrowdCard, readFjouwerCard } from '#src/FjouwerCrowdCard'
import { type MatchSource, sourceOf } from '#src/match-sources'
import { getLeagueResults, type MatchData } from '#src/matches'
import {
  NewMatchRatingsCard,
  OldMatchRatingsCard,
  readNewMatchRatings,
  readOldMatchRatings,
  uitblinkerAppearance,
} from '#src/MatchRatingsCard'
import { cardNodes, type PageCard, pageCard, pageCards } from '#src/page-cards'
import { logFailedPart } from '#src/part-failure'
import {
  OldPredictionCrowdCard,
  PredictionCrowdCard,
  readOldPredictionCrowd,
  readPredictionCrowd,
} from '#src/PredictionCrowdCard'
import { roundResultsOf } from '#src/round-results'
import { matchesPath } from '#src/season-page'

/**
 * The areas of the page, in the order of the source, which is the order on a phone: the
 * result, the cards of the fans, the column with the line-up, the course and the report (or the
 * sentence that says we have none), the cards with the facts, the figures and the round, the
 * previous and next match and the credit. With `mainFirst`, for a match that has not ended,
 * the line-up and the course stand above the cards of the fans. From 66rem the column of the
 * line-up stands beside the narrow column (`columns="wide-main"`), with the cards of the fans
 * on top of it, and the rest is as wide as the page. The row under the cards of the fans takes
 * the height of a tall column of the line-up, so there is no gap between them and the cards
 * below. A row without a cell would still take space, so a part that is not there has no row.
 */
export function areasOf({
  fans,
  mainFirst = false,
  side,
}: {
  fans: boolean
  mainFirst?: boolean
  side: boolean
}): NonNullable<ComponentProps<typeof Page.Main>['areas']> {
  const top = fans ? ['fans'] : []
  const columns = mainFirst ? ['main', ...top] : [...top, 'main']
  const beside = [...top, ...(side ? ['side'] : [])]

  return {
    fill: beside.length > 1 ? 2 : undefined,
    narrow: ['head', ...columns, ...(side ? ['side'] : []), 'neighbours', 'source'],
    wide: [
      'head head',
      ...(beside.length === 0 ? ['main .'] : beside.map((area) => `main ${area}`)),
      'neighbours neighbours',
      'source .',
    ],
  }
}

/** The facts of the card Details: the stadium, the crowd and the referee, as far as known. */
export function factsOf(match: Pick<Match, 'attendance' | 'referee' | 'stadium'>): MatchHeaderFact[] {
  const facts: MatchHeaderFact[] = []

  if (match.stadium !== null) {
    facts.push({ label: 'Stadion', value: match.stadium })
  }

  if (match.attendance !== null) {
    facts.push({
      label: 'Toeschouwers',
      value: match.attendance === 0 ? 'Zonder publiek' : formatNumber(match.attendance),
    })
  }

  if (match.referee !== null) {
    facts.push({ label: 'Scheidsrechter', value: match.referee })
  }

  return facts
}

/** The card Onderling of a match, or nothing without one (see `readMatchHeadToHead`). */
export function headToHeadCard(opponent: string, headToHead: Pick<MatchHeadToHead, 'content' | 'href'> | undefined) {
  return headToHead === undefined ? null : (
    <HeadToHeadCard club={opponent} clubHref={headToHead.href} headingId="onderling" {...headToHead.content} />
  )
}

/**
 * What the card Onderling adds to the credit of the page of a match of `season`: the pages of
 * Wikipedia of the other seasons it counts, whether the matches it counts come from the archive
 * of the old fansite, and whether the editors entered one of them.
 */
export function headToHeadCredit(
  match: SourcedMatch,
  season: string,
  headToHead: MatchHeadToHead | undefined,
): { edited: boolean; pages: MatchHeadToHead['pages']; source: MatchSource } {
  const counted = headToHead?.counted ?? []

  return {
    edited: counted.some((meeting) => meeting.editorEntered),
    pages: (headToHead?.pages ?? []).filter((page) => page.season !== season),
    source: sourceOf([match, ...counted]),
  }
}

/**
 * The cards of the page beside and above the column of the line-up: those of the fans, and
 * those with the facts, the figures and the round. Each card is there only when it has
 * something to show. An empty Fan ’e tribune without another card of the fans is not one of
 * them but stands first of the other cards, so an empty card does not push the match away.
 */
export function matchCards({
  facts,
  figures,
  headToHead,
  quotes,
  round,
  stories,
  supporters,
  tribune,
}: {
  facts: ReactNode
  figures?: ReactNode
  /** The card Onderling, for a match that was played. */
  headToHead?: ReactNode
  quotes?: ReactNode
  round?: undefined | { node: ReactNode; round: number | string }
  /** Whether Fan ’e tribune has stories to show. */
  stories: boolean
  supporters: PageCard[]
  tribune: ReactNode
}) {
  const tribuneCard = pageCard('tribune', 'Fan ’e tribune', tribune)
  const quotesCard = pageCard('citaten', 'Van het forum', quotes)
  const tribuneWithFans = stories || supporters.length > 0 || quotesCard !== undefined
  const fans = pageCards(...supporters, tribuneWithFans && tribuneCard, quotesCard)
  // An empty Fan ’e tribune and Onderling stand above the row of the other cards.
  const above = pageCards(!tribuneWithFans && tribuneCard, pageCard('onderling', 'Onderling', headToHead))
  const data = pageCards(
    pageCard('details', 'Details', facts),
    pageCard('cijfers', 'Cijfers', figures),
    round !== undefined && pageCard('speelronde', `Speelronde ${round.round}`, round.node),
  )
  const others = fans.filter((card) => !supporters.includes(card))
  // What the bar needs of the cards.
  const linksOf = (cards: PageCard[]) => cards.map(({ id, label }) => ({ id, label }))

  return {
    fans:
      fans.length === 0
        ? null
        : {
            cards: linksOf(fans),
            // A cell spaces these cards as it spaces those of the other cells.
            node: (
              <Page.Cell>
                <CardRow cards={supporters} />
                {cardNodes(others)}
              </Page.Cell>
            ),
          },
    side:
      above.length + data.length === 0
        ? null
        : {
            cards: linksOf([...above, ...data]),
            node: (
              <>
                {cardNodes(above)}
                <CardRow cards={data} />
              </>
            ),
          },
  }
}

/**
 * The cards with the figures of supporters that are there, in the order of the page:
 * Uitblinker, Foarsizzing and Fjouwer. `names` are those of the players of the record, and
 * none for a match without one. Beside the cards it gives the Uitblinker that the first
 * card shows, for the line-up (`uitblinkerAppearance`).
 */
export async function readFanCards(match: Match, names: ReadonlyMap<number, RecordedPlayerName>) {
  // Foarsizzing is not there without figures, unless the form of the match is open (issue
  // 1906): then it invites to be the first. An old match has the counts of the old fansite
  // instead (see `OldPredictionCrowdCard`).
  const oldMatch = isOldMatch(match)
  const prediction = oldMatch ? undefined : await readPredictionCrowd(match)
  const fjouwer = oldMatch ? undefined : await readFjouwerCard(match)
  const oldPrediction = oldMatch ? await readOldPredictionCrowd(match) : undefined
  // The card Uitblinker comes first of the cards of the fans. An old match has the ratings of
  // the old fansite (see `OldMatchRatingsCard`). A new one has the count of supporters and,
  // when the window closed, their averages (see `NewMatchRatingsCard`).
  const oldRatings = oldMatch ? await readOldMatchRatings(match) : undefined
  const newRatings = oldMatch ? undefined : await readNewMatchRatings(match)

  const cards = pageCards(
    oldRatings !== undefined &&
      pageCard('uitblinker-supporters', 'Útblinker', <OldMatchRatingsCard names={names} ratings={oldRatings} />),
    newRatings !== undefined &&
      pageCard('uitblinker-supporters', 'Útblinker', <NewMatchRatingsCard data={newRatings} names={names} />),
    prediction !== undefined &&
      pageCard(
        'prognose-supporters',
        'Foarsizzing',
        <PredictionCrowdCard data={prediction} matchId={match.id} played={match.status === 'played'} />,
      ),
    oldPrediction !== undefined &&
      pageCard('prognose-supporters', 'Foarsizzing', <OldPredictionCrowdCard crowd={oldPrediction} />),
    fjouwer !== undefined && pageCard('fjouwer-supporters', 'Fjouwer', <FjouwerCrowdCard crowd={fjouwer} />),
  )

  return { cards, uitblinkerId: uitblinkerAppearance(oldRatings, newRatings) }
}

/**
 * The other results of the round of a league match (see `roundResultsOf`), or undefined when
 * there are none or they could not be read: the page is then as it was, without the card, and
 * the error is logged.
 */
export async function readRoundResults(match: Pick<Match, 'competition' | 'round'>, data: MatchData) {
  if (match.competition !== 'Eredivisie') {
    return undefined
  }

  try {
    const results = await getLeagueResults(data.season)

    return roundResultsOf(match, results, data.standings, data.season === seasonOf(new Date()))
  } catch (error) {
    logFailedPart(`Could not read the league results for ${matchesPath}/${data.season}: ${reasonOf(error)}`)

    return undefined
  }
}

/** Short cards that stand in one row where there is room for it, or nothing without cards. */
function CardRow({ cards }: { cards: PageCard[] }) {
  return cards.length === 0 ? null : <CardColumns row>{cardNodes(cards)}</CardColumns>
}
