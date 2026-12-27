// What the page of a match with a report and the page of one without share (#2744): the facts,
// the round, the cards of the fans and the areas of the page.

import type { ReportedPlayerName } from '@fansite/db/match-reports'
import type { Match } from '@fansite/db/schema'
import type { ComponentProps } from 'react'

import { seasonOf } from '@fansite/db/season'
import { CardColumns, type MatchHeaderFact, type Page } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import { reasonOf } from '#src/errors'
import { FjouwerCrowdCard, readFjouwerCard } from '#src/FjouwerCrowdCard'
import { getLeagueResults, type MatchData } from '#src/matches'
import {
  NewMatchRatingsCard,
  OldMatchRatingsCard,
  readNewMatchRatings,
  readOldMatchRatings,
} from '#src/MatchRatingsCard'
import { cardNodes, pageCard, pageCards } from '#src/page-cards'
import {
  OldPredictionCrowdCard,
  PredictionCrowdCard,
  readOldPredictionCrowd,
  readPredictionCrowd,
} from '#src/PredictionCrowdCard'
import { roundResultsOf } from '#src/round-results'
import { matchesPath } from '#src/season-page'

/**
 * The areas of the page, in the order of the source: the result, the column with the line-up,
 * the course and the quotes (or the sentence that says we have none), the narrow column with
 * the facts, the figures and the round, the cards of the fans, their stories, the previous and
 * next match and the credit. From 66rem the two columns stand side by side
 * (`columns="wide-main"`), and the rest is as wide as the page. A row without a cell would
 * still
 * take space, so a part that is not there has no row.
 */
export function areasOf({
  fans,
  side,
  stories,
}: {
  fans: boolean
  side: boolean
  stories: boolean
}): NonNullable<ComponentProps<typeof Page.Main>['areas']> {
  const columns = side ? ['main', 'side'] : ['main']
  const under = [...(fans ? ['fans'] : []), ...(stories ? ['stories'] : []), 'neighbours']

  return {
    narrow: ['head', ...columns, ...under, 'source'],
    wide: ['head head', side ? 'main side' : 'main .', ...under.map((area) => `${area} ${area}`), 'source .'],
  }
}

/** The facts of the card Gegevens: the stadium, the crowd and the referee, as far as known. */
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

/**
 * The row of the cards of the fans. Three cards side by side are as tall as each other (#2016).
 */
export function FanCardColumns({ cards }: { cards: Awaited<ReturnType<typeof readFanCards>> }) {
  return (
    <CardColumns columns={cards.length === 3 ? 3 : 2} equal={cards.length === 3}>
      {cardNodes(cards)}
    </CardColumns>
  )
}

/**
 * The cards of the fans that are there, in the order of the row: Uitblinker, Foarsizzing and
 * Fjouwer. Their number sets the columns of the row. `names` are those of the players of the
 * report, and none for a match without one.
 */
export async function readFanCards(match: Match, names: ReadonlyMap<number, ReportedPlayerName>) {
  // Foarsizzing is not there without figures, unless the form of the match is open (issue
  // 1906):
  // then it invites to be the first. An old match has the counts of the old fansite instead
  // (see
  // `OldPredictionCrowdCard`).
  const oldMatch = match.dataSource === 'oude-fansite'
  const prediction = oldMatch ? undefined : await readPredictionCrowd(match)
  const fjouwer = oldMatch ? undefined : await readFjouwerCard(match)
  const oldPrediction = oldMatch ? await readOldPredictionCrowd(match) : undefined
  // The card Uitblinker comes first of the cards of the fans. An old match has the ratings of
  // the old fansite (see `OldMatchRatingsCard`). A new one has the count of supporters and,
  // when the window closed, their averages (see `NewMatchRatingsCard`).
  const oldRatings = oldMatch ? await readOldMatchRatings(match) : undefined
  const newRatings = oldMatch ? undefined : await readNewMatchRatings(match)

  return pageCards(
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
    console.error(`Could not read the league results for ${matchesPath}/${data.season}: ${reasonOf(error)}`)

    return undefined
  }
}
