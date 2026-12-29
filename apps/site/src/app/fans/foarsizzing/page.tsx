import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { CardLink, Page } from '@fansite/design-system'
import { redirect } from 'next/navigation'
import { cache } from 'react'

import { seasonsCredit } from '#src/all-seasons-credit'
import { getDatabase } from '#src/database'
import { fansPath } from '#src/fans-paths'
import { BackLink } from '#src/fans/BackLink'
import { predictionFigures } from '#src/fans/game-figures'
import { GameStatisticsCard, SeasonPointsCard } from '#src/fans/GameCards'
import { gameAreas, GameHead, GameSide, type GameSideCards, gameSideLinks } from '#src/fans/GameLayout'
import { logInPaths } from '#src/fans/log-in'
import { findPrediction, matchAnchor, predictionMatches, predictionsListPath } from '#src/fans/prediction'
import { matchRanking, placeText, rankedMatches, rowOf, seasonRanking } from '#src/fans/prediction-ranking'
import { crowdFigures, scoredPredictions, totalsOf } from '#src/fans/prediction-results'
import { outcomeBlockOf } from '#src/fans/prediction-words'
import { currentSupporter } from '#src/fans/require-supporter'
import { gameMetadata } from '#src/metadata'
import { contentPage, contentShortcuts, type PageContent } from '#src/page-cards'
import { readPredictionCrowd } from '#src/PredictionCrowdCard'

import { RulesCard } from './PointsCards'
import { AheadCard, ClosedCard, NoMatchCard, OpenCard } from './PredictionCards'
import { LastRound, roundPointsOf } from './SideCards'
import { StandCard } from './StandCards'

// The cards with the matches stand in the wide column, the cards beside the game in the narrow
// one (`GameSide`); on a phone the narrow column comes last.
const areas = gameAreas(['next'])

// Render on each request: what is open, the deadline and the session are not known at build
// time, and the page must never be cached or indexed.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Metadata =>
  gameMetadata(
    `${fansPath}/foarsizzing`,
    'Foarsizzing',
    'Foarsizzing: voorspel de rust- en eindstand van de komende wedstrijden van sc Heerenveen.',
  )

/**
 * The page of the game Foarsizzing: the next match to come with a card of its own, and for a
 * supporter who is logged in one card with one form for the matches after it; a visitor who is
 * not logged in sees the first match with the way in. From the kick-off the card shows the
 * match as closed above them, and the next match moves in. The page is the same for a visitor,
 * so it names no personal data; the personal part (the predictions) is read only with a
 * session. What a supporter predicted and how it went is on its own page (#2272). A blocked
 * account goes to the page that says so.
 */
export default async function PredictionPage() {
  return contentPage(await readPredictionPage())
}

/** The bar of the page of Foarsizzing (see `cardShortcuts`). */
export const predictionShortcuts = () => contentShortcuts(readPredictionPage)

/** The cards and the page of `PredictionPage`, read once per request. */
const readPredictionPage = cache(async (): Promise<PageContent> => {
  const supporter = await currentSupporter()

  if (supporter?.disabledAt !== null && supporter !== undefined) {
    redirect(logInPaths.blocked)
  }

  const now = new Date()
  const { db } = getDatabase()
  const { started, upcoming } = await predictionMatches(db, now)
  const supporterId = supporter?.id
  const savedOf = async (match: undefined | { id: number }) =>
    supporterId === undefined || match === undefined ? undefined : findPrediction(db, supporterId, match.id)
  const loggedIn = supporterId !== undefined
  const mine = supporterId === undefined ? [] : await scoredPredictions(db, supporterId, now)
  // The link to the page with the predictions is there once one of them has a result.
  const allPredictions = mine.some((item) => outcomeBlockOf(item) !== undefined) ? (
    <CardLink href={predictionsListPath}>Al je voorspellingen</CardLink>
  ) : null
  const season = seasonOf(now)
  const ranking = await seasonRanking(season)
  // The last match with a result and predictions: the round of the card "Vorige ronde" and the
  // points of the column "Ronde" in the card "Stand".
  const [lastRound] = loggedIn ? await rankedMatches() : []
  const [roundRanking, crowd] =
    lastRound === undefined
      ? [undefined, undefined]
      : await Promise.all([matchRanking(lastRound.id), crowdFigures(lastRound.id)])
  const ownRow = rowOf(ranking, supporterId)
  const figures = loggedIn ? undefined : await predictionFigures(season)
  const side: GameSideCards = {
    lastRound:
      lastRound === undefined ? null : (
        <LastRound
          crowd={crowd}
          match={lastRound}
          more={allPredictions}
          ownPoints={roundRanking === undefined ? undefined : rowOf(roundRanking, supporterId)?.total}
          ranking={roundRanking}
          supporterId={supporterId}
        />
      ),
    points: (
      <SeasonPointsCard
        game="prognose"
        place={ownRow === undefined ? undefined : placeText(ownRow.place)}
        points={ownRow?.total ?? totalsOf(mine).points}
      >
        {allPredictions}
      </SeasonPointsCard>
    ),
    rules: <RulesCard />,
    standing: (
      <StandCard ranking={ranking} round={roundPointsOf(roundRanking)} season={season} supporterId={supporterId} />
    ),
    statistics:
      figures === undefined ? null : (
        <GameStatisticsCard
          figures={{
            archive: {
              count: figures.archive,
              label: 'voorspellingen in het archief van de Fansite, 2001 tot 2007',
            },
            season: {
              count: figures.season,
              label: 'fans voorspelden dit seizoen',
              labelOne: 'fan voorspelde dit seizoen',
            },
          }}
          game="prognose"
        />
      ),
  }
  return {
    cards: [
      ...(started === undefined ? [] : [{ id: matchAnchor(started.id), label: 'Gesloten wedstrijd' }]),
      upcoming.length === 0
        ? { id: 'geen-wedstrijd', label: 'Volgende wedstrijd' }
        : { id: matchAnchor(upcoming[0]!.id), label: 'Voorspellen' },
      ...(loggedIn && upcoming.length > 1 ? [{ id: 'wedstrijden-daarna', label: 'Wedstrijden daarna' }] : []),
      ...gameSideLinks(side, loggedIn),
    ],
    page: (
      <Page.Main areas={areas}>
        <BackLink href={fansPath}>Fans</BackLink>
        <GameHead
          intro="Voorspel de rust- en eindstand van de komende wedstrijden van sc Heerenveen."
          title="Foarsizzing"
        />
        <Page.Cell area="next">
          {started === undefined ? null : (
            <ClosedCard
              crowd={await readPredictionCrowd(started, now)}
              id={matchAnchor(started.id)}
              loggedIn={loggedIn}
              match={started}
              now={now}
              saved={await savedOf(started)}
            />
          )}
          {upcoming.length === 0 ? (
            <NoMatchCard heading="Volgende wedstrijd" id="geen-wedstrijd" />
          ) : (
            <>
              <OpenCard
                id={matchAnchor(upcoming[0]!.id)}
                loggedIn={loggedIn}
                match={upcoming[0]!}
                now={now}
                saved={await savedOf(upcoming[0])}
              />
              {loggedIn && upcoming.length > 1 ? (
                <AheadCard
                  id="wedstrijden-daarna"
                  matches={upcoming.slice(1)}
                  now={now}
                  saved={Object.fromEntries(
                    await Promise.all(
                      upcoming.slice(1).map(async (match) => [match.id, await savedOf(match)] as const),
                    ),
                  )}
                />
              ) : null}
            </>
          )}
          {await seasonsCredit({ seasons: 'games' })}
        </Page.Cell>
        <GameSide cards={side} label="De cijfers, je punten en de spelregels" loggedIn={loggedIn} />
      </Page.Main>
    ),
  }
})
