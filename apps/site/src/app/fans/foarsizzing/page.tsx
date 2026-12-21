import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { CardLink, Page } from '@fansite/design-system'
import { redirect } from 'next/navigation'

import { getDatabase } from '#src/database'
import { predictionFigures } from '#src/fans/game-figures'
import { GameStatisticsCard, SeasonPointsCard } from '#src/fans/GameCards'
import { gameAreas, GameHead, GameSide } from '#src/fans/GameLayout'
import { logInPaths } from '#src/fans/log-in'
import { findPrediction, matchAnchor, predictionMatches, predictionsListPath } from '#src/fans/prediction'
import { matchRanking, placeText, rankedMatches, rowOf, seasonRanking } from '#src/fans/prediction-ranking'
import { crowdFigures, scoredPredictions, totalsOf } from '#src/fans/prediction-results'
import { outcomeBlockOf } from '#src/fans/prediction-words'
import { currentSupporter } from '#src/fans/require-supporter'
import { readPredictionCrowd } from '#src/PredictionCrowdCard'

import { RulesCard } from './PointsCards'
import { ClosedCard, NoMatchCard, OpenCard } from './PredictionCards'
import { LastRound, roundPointsOf } from './SideCards'
import { StandCard } from './StandCards'

// The cards with the matches stand in the wide column, the cards beside the game in the narrow
// one (`GameSide`); on a phone the narrow column comes last.
const areas = gameAreas(['next'])

// Render on each request: what is open, the deadline and the session are not known at build
// time, and the page must never be cached or indexed.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Metadata => ({ robots: { follow: false, index: false }, title: 'Foarsizzing' })

/**
 * The page of the game Foarsizzing: the matches to come that can be predicted now, each a full
 * card with its own form for a supporter who is logged in, and the first match with the way in
 * for a visitor who is not. From the kick-off the card shows the match as closed above them,
 * and the next match moves in. The page is the same for a visitor, so it names no personal
 * data; the personal part (the predictions) is read only with a session. What a supporter
 * predicted and how it went is on its own page (#2272). A blocked account goes to the page
 * that says so.
 */
export default async function PredictionPage() {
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
  // A visitor sees the first match only, with the way in; a supporter sees all of them.
  const shown = loggedIn ? upcoming : upcoming.slice(0, 1)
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
  return (
    <Page.Main areas={areas}>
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
          await Promise.all(
            shown.map(async (match, index) => (
              <OpenCard
                first={index === 0}
                id={matchAnchor(match.id)}
                key={match.id}
                loggedIn={loggedIn}
                match={match}
                now={now}
                saved={await savedOf(match)}
              />
            )),
          )
        )}
      </Page.Cell>
      <GameSide
        cards={{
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
            <StandCard
              ranking={ranking}
              round={roundPointsOf(roundRanking)}
              season={season}
              supporterId={supporterId}
            />
          ),
          statistics:
            figures === undefined ? null : (
              <GameStatisticsCard
                figures={{
                  archive: {
                    count: figures.archive,
                    label: 'voorspellingen in het archief van de Fansite, 2001 tot 2007',
                  },
                  season: { count: figures.season, label: 'fans voorspelden dit seizoen' },
                }}
                game="prognose"
              />
            ),
        }}
        label="De cijfers, je punten en de spelregels"
        loggedIn={loggedIn}
      />
    </Page.Main>
  )
}
