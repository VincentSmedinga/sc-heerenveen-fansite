import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { Page } from '@fansite/design-system'
import { redirect } from 'next/navigation'

import { getDatabase } from '#src/database'
import { fjouwerMatch, fjouwerSquad, fjouwerState } from '#src/fans/fjouwer'
import { cachedStanding, seasonPoints, supporterFours } from '#src/fans/fjouwer-points'
import { emptyRanking, rankedSeasons, rowOf, seasonRanking } from '#src/fans/fjouwer-ranking'
import { usesLeft } from '#src/fans/fjouwer-rules'
import { fourFigures } from '#src/fans/game-figures'
import { GameStatisticsCard, SeasonPointsCard } from '#src/fans/GameCards'
import { gameAreas, GameHead, GameSide } from '#src/fans/GameLayout'
import { logInPaths } from '#src/fans/log-in'
import { placeText } from '#src/fans/prediction-ranking'
import { currentSupporter } from '#src/fans/require-supporter'

import { type FjouwerChoice, JouwVierCard, NoMatchCard } from './FjouwerCards'
import { EarlierMatchesCard, LastMatchCard, RulesCard } from './PointsCards'
import { LastRound, roundPointsOf } from './SideCards'
import { StandCard } from './StandCards'

// The cards with the four and its points stand in the wide column, the cards beside the game in
// the narrow one (`GameSide`); on a phone the narrow column comes last.
const areas = gameAreas(['four', 'last', 'earlier'])

// Render on each request: what is open, the deadline and the session are not known at build
// time, and the page must never be cached or indexed.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Metadata => ({ robots: { follow: false, index: false }, title: 'Fjouwer' })

/**
 * The page of the game Fjouwer: the match that can be chosen for now, with the form for a
 * supporter who is logged in and the way in for a visitor who is not. From the kick-off the
 * card is about the match after it. The page is the same for a visitor, so it names no personal
 * data; the personal part (the four) is read only with a session. A blocked account goes to the
 * page that says so.
 */
export default async function FjouwerPage() {
  const supporter = await currentSupporter()

  if (supporter !== undefined && supporter.disabledAt !== null) {
    redirect(logInPaths.blocked)
  }

  const now = new Date()
  const { db } = getDatabase()
  const match = await fjouwerMatch(db, now)
  let choice: FjouwerChoice | undefined

  if (match !== undefined && supporter !== undefined) {
    const [squad, state, points] = await Promise.all([
      fjouwerSquad(db, match),
      fjouwerState(db, supporter.id, match),
      seasonPoints(db, match.season),
    ])

    choice = {
      four: state.four,
      inherited: state.inherited,
      notCounting: state.notCounting,
      players: squad.map((player) => ({
        id: player.id,
        line: player.line,
        name: player.name,
        points: points.get(player.id) ?? 0,
        shirtNumber: player.shirtNumber,
        shortName: player.shortName,
        usesLeft: usesLeft(state.uses, player.id),
      })),
      saved: state.saved,
    }
  }

  // The points of the four of the supporter: the last match with a four, and the ones before.
  const fours = supporter === undefined ? [] : await supporterFours(db, supporter.id, now)
  const [last, ...before] = fours
  const standing = last?.ready ? await cachedStanding(last.match.id) : undefined

  const season = seasonOf(now)
  const ranking = (await rankedSeasons()).includes(season) ? await seasonRanking(season) : undefined
  const figures = supporter === undefined ? await fourFigures(season) : undefined
  const own =
    supporter === undefined || ranking === undefined
      ? undefined
      : (rowOf(ranking, supporter.id) ?? ranking.hidden.get(supporter.id))

  return (
    <Page.Main areas={areas}>
      <GameHead intro="Kies vier spelers voor de volgende wedstrijd van sc Heerenveen." title="Fjouwer" />
      <Page.Cell area="four">
        {match === undefined ? <NoMatchCard /> : <JouwVierCard choice={choice} match={match} now={now} />}
      </Page.Cell>
      <Page.Cell area="last">
        {supporter === undefined || last === undefined ? null : (
          <LastMatchCard item={last} now={now} standing={standing} supporterId={supporter.id} />
        )}
      </Page.Cell>
      <Page.Cell area="earlier">
        <EarlierMatchesCard items={before} now={now} />
      </Page.Cell>
      <GameSide
        cards={{
          lastRound: last === undefined ? null : <LastRound item={last} now={now} />,
          points: (
            <SeasonPointsCard
              game="fjouwer"
              place={own === undefined ? undefined : placeText(own.place)}
              points={own?.total ?? 0}
            />
          ),
          rules: <RulesCard />,
          standing: (
            <StandCard
              ranking={ranking ?? emptyRanking}
              round={roundPointsOf(standing)}
              season={season}
              supporterId={supporter?.id}
            />
          ),
          statistics:
            figures === undefined ? null : (
              <GameStatisticsCard
                extra={[{ figure: 'Nieuw', label: 'dit seizoen: de eerste stand is van jou en de anderen' }]}
                figures={{ season: { count: figures.season, label: 'fans kozen dit seizoen hun vier' } }}
                game="fjouwer"
              />
            ),
        }}
        loggedIn={supporter !== undefined}
      />
    </Page.Main>
  )
}
