import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { Page } from '@fansite/design-system'
import { redirect } from 'next/navigation'
import { cache } from 'react'

import { seasonsCredit } from '#src/all-seasons-credit'
import { getDatabase } from '#src/database'
import { fansPath } from '#src/fans-paths'
import { BackLink } from '#src/fans/BackLink'
import { fjouwerMatch, fjouwerSquad, fjouwerState } from '#src/fans/fjouwer'
import { cachedStanding, seasonPoints, supporterFours } from '#src/fans/fjouwer-points'
import { usesLeft } from '#src/fans/fjouwer-rules'
import { fourFigures } from '#src/fans/game-figures'
import { GameStatisticsCard, SeasonPointsCard } from '#src/fans/GameCards'
import { gameAreas, GameHead, GameSide, type GameSideCards, gameSideLinks } from '#src/fans/GameLayout'
import { logInPaths } from '#src/fans/log-in'
import { placeText } from '#src/fans/prediction-ranking'
import { currentSupporter } from '#src/fans/require-supporter'
import { gameMetadata } from '#src/metadata'
import { contentPage, contentShortcuts, type PageContent } from '#src/page-cards'

import { type FjouwerChoice, JouwVierCard, NoMatchCard } from './FjouwerCards'
import { ownStanding } from './own-points'
import { LastMatchCard, RulesCard } from './PointsCards'
import { LastRound, roundPointsOf } from './SideCards'
import { StandCard } from './StandCards'

// The cards with the four and the last match stand in the wide column, the cards beside the
// game in the narrow one (`GameSide`); on a phone the narrow column comes last.
const areas = gameAreas(['four', 'last'])

// Render on each request: what is open, the deadline and the session are not known at build
// time, and the page must never be cached or indexed.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Metadata =>
  gameMetadata(
    `${fansPath}/fjouwer`,
    'Fjouwer',
    'Fjouwer: kies vier spelers van sc Heerenveen. Wat zij in de wedstrijd doen, levert punten op.',
  )

/**
 * The page of the game Fjouwer: the match that can be chosen for now, with the form for a
 * supporter who is logged in and the way in for a visitor who is not. From the kick-off the
 * card is about the match after it. The page is the same for a visitor, so it names no personal
 * data; the personal part (the four) is read only with a session. A blocked account goes to the
 * page that says so.
 */
export default async function FjouwerPage() {
  return contentPage(await readFjouwerPage())
}

/** The bar of the page of Fjouwer (see `cardShortcuts`). */
export const fjouwerShortcuts = () => contentShortcuts(readFjouwerPage)

/** The cards and the page of `FjouwerPage`, read once per request. */
const readFjouwerPage = cache(async (): Promise<PageContent> => {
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
  const { own, ranking } = await ownStanding(season, supporter?.id)
  const figures = supporter === undefined ? await fourFigures(season) : undefined

  const side: GameSideCards = {
    lastRound: last === undefined ? null : <LastRound earlier={before.some((item) => item.ready)} item={last} />,
    points: (
      <SeasonPointsCard
        game="fjouwer"
        place={own === undefined ? undefined : placeText(own.place)}
        points={own?.total ?? 0}
      />
    ),
    rules: <RulesCard />,
    standing: (
      <StandCard ranking={ranking} round={roundPointsOf(standing)} season={season} supporterId={supporter?.id} />
    ),
    statistics:
      figures === undefined ? null : (
        <GameStatisticsCard
          extra={[{ figure: 'Nieuw', label: 'dit seizoen: de eerste stand is van jou en de anderen' }]}
          figures={{
            season: {
              count: figures.season,
              label: 'fans kozen dit seizoen hun vier',
              labelOne: 'fan koos dit seizoen zijn vier',
            },
          }}
          game="fjouwer"
        />
      ),
  }
  return {
    cards: [
      { id: 'jouw-vier', label: 'Jouw vier' },
      ...(supporter === undefined || last === undefined
        ? []
        : [{ id: `punten-${last.match.id}`, label: 'Wedstrijdpunten' }]),
      ...gameSideLinks(side, supporter !== undefined),
    ],
    page: (
      <Page.Main areas={areas}>
        <BackLink href={fansPath}>Fans</BackLink>
        <GameHead intro="Kies vier spelers voor de volgende wedstrijd van sc Heerenveen." title="Fjouwer" />
        <Page.Cell area="four">
          {match === undefined ? <NoMatchCard /> : <JouwVierCard choice={choice} match={match} now={now} />}
        </Page.Cell>
        <Page.Cell area="last">
          {supporter === undefined || last === undefined ? null : (
            <LastMatchCard item={last} standing={standing} supporterId={supporter.id} />
          )}
          {await seasonsCredit({ seasons: 'games' })}
        </Page.Cell>
        <GameSide cards={side} loggedIn={supporter !== undefined} />
      </Page.Main>
    ),
  }
})
