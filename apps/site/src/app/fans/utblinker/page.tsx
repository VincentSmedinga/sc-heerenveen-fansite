import type { Metadata } from 'next'
import type { ReactNode } from 'react'

import { readMatchRecord } from '@fansite/db/match-records'
import { seasonOf } from '@fansite/db/season'
import { Page } from '@fansite/design-system'
import { redirect } from 'next/navigation'
import { cache } from 'react'

import { seasonsCredit } from '#src/all-seasons-credit'
import { getDatabase } from '#src/database'
import { fansPath } from '#src/fans-paths'
import { BackLink } from '#src/fans/BackLink'
import { ratingFigures } from '#src/fans/game-figures'
import { GameStatisticsCard } from '#src/fans/GameCards'
import { gameAreas, GameHead, GameSide, type GameSideCards, gameSideLinks } from '#src/fans/GameLayout'
import { highestGradeRows } from '#src/fans/highest-grades'
import { HighestGradesCard } from '#src/fans/HighestGradesCard'
import { logInPaths } from '#src/fans/log-in'
import { fansMatchRatings, loadOwnGrades, seasonWinners } from '#src/fans/match-ratings'
import { readPlayerNames } from '#src/fans/player-names'
import { chosenOf, findOwnCoachRating, findOwnRatings, findRatingWindow, ratingPath } from '#src/fans/rating'
import { currentSupporter } from '#src/fans/require-supporter'
import { gameMetadata } from '#src/metadata'
import { contentPage, contentShortcuts, type PageCardLink, type PageContent } from '#src/page-cards'
import { hasStatsApiRecord } from '#src/stats-api-credit'

import { PageLogIn } from '../inloggen/PageLogIn'
import {
  ClosedResultCard,
  EarlierWinnersCard,
  LateNotice,
  NextMatchCard,
  OpenCard,
  RulesCard,
  SavedView,
  WaitingCard,
} from './RatingCards'
import { RatingForm } from './RatingForm'
import { LastRound } from './SideCards'

type SearchParams = Record<string, string | string[] | undefined>

// The card with the form stands in the wide column, the cards beside the game in the narrow one
// (`GameSide`); on a phone the narrow column comes last.
const areas = gameAreas(['rate'])

// Render on each request: the window, the list and the session are not known at build time, and
// the page must never be cached or indexed.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Metadata =>
  gameMetadata(
    `${fansPath}/utblinker`,
    'Útblinker',
    'Útblinker: geef de spelers en de trainer van sc Heerenveen na een wedstrijd een cijfer.',
  )

/**
 * The page of the game Uitblinker: the last match, with the form for a supporter who is logged
 * in and may take part, and the way in for a visitor. Without a finished record there is no
 * form, and when the window is closed there is a card for the next match. The page is the same
 * for a visitor, so it names no personal data; the grades of a supporter are read only with a
 * session. A blocked account goes to the page that says so. Once the window is closed the page
 * shows its result to everyone, and a supporter who gave all the grades sees the standing so
 * far while it is open (issue 1472). The earlier winners of the season and the highest grades
 * ever stand beside the game for every visitor (issue 2683).
 */
export default async function RatingPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return contentPage(await readRatingPage((await searchParams)['wijzigen']))
}

/** The bar of the page of Útblinker (see `cardShortcuts`). */
export const ratingShortcuts = (searchParams: Promise<SearchParams>) =>
  contentShortcuts(async () => readRatingPage((await searchParams)['wijzigen']))

/** The cards and the page of `RatingPage`, read once per request. */
const readRatingPage = cache(async (wijzigen: string | string[] | undefined): Promise<PageContent> => {
  const supporter = await currentSupporter()

  if (supporter !== undefined && supporter.disabledAt !== null) {
    redirect(logInPaths.blocked)
  }

  const now = new Date()
  const { db } = getDatabase()
  const window = await findRatingWindow(db, now)

  let card: ReactNode
  // The links of the bar to the cards in the wide column.
  let cardLinks: PageCardLink[] = [{ id: 'geef-je-cijfers', label: 'Je cijfers' }]

  if (window.state === 'none' || window.state === 'closed') {
    // A window that closed shows its result to everyone, under the card for the next match.
    const result = window.state === 'closed' ? await fansMatchRatings(window.match.id) : undefined

    cardLinks = [
      { id: 'volgende-wedstrijd', label: 'Volgende wedstrijd' },
      ...(result === undefined ? [] : [{ id: 'uitslag', label: 'Uitslag' }]),
    ]
    card = (
      <>
        <NextMatchCard beforeStart={window.state === 'none'} next={window.next} />
        {result === undefined || window.state !== 'closed' ? null : (
          <ClosedResultCard match={window.match} now={now} ratings={result} />
        )}
      </>
    )
  } else if (window.state === 'waiting') {
    card = <WaitingCard match={window.match} now={now} />
  } else if (supporter === undefined) {
    card = (
      <OpenCard closesAt={window.closesAt} match={window.match} now={now} withCoach={window.coach !== null}>
        <PageLogIn level={3} message="Log in om cijfers te geven." returnTo={ratingPath} />
      </OpenCard>
    )
  } else if (supporter.createdAt.getTime() >= window.startsAt.getTime()) {
    card = (
      <OpenCard closesAt={window.closesAt} match={window.match} now={now} withCoach={window.coach !== null}>
        <LateNotice />
      </OpenCard>
    )
  } else {
    const grades = await findOwnRatings(db, supporter.id, window.match.id)
    const coachGrade = window.coach === null ? undefined : await findOwnCoachRating(db, supporter.id, window.match.id)
    const complete =
      window.players.every((player) => grades.has(player.appearanceId)) &&
      (window.coach === null || coachGrade !== undefined)

    const saved = complete && wijzigen !== '1'
    // The parts of the names are only needed for the table of what was saved.
    const names = saved
      ? await readPlayerNames(db, new Map(window.players.map((player) => [player.playerId, player.name])))
      : new Map()

    card = (
      <OpenCard closesAt={window.closesAt} match={window.match} now={now} withCoach={window.coach !== null}>
        {saved ? (
          <SavedView
            coach={window.coach}
            {...(coachGrade === undefined ? {} : { coachGrade })}
            grades={grades}
            names={names}
            players={window.players}
          />
        ) : (
          <RatingForm
            coach={window.coach}
            {...(coachGrade === undefined ? {} : { coachSaved: chosenOf(coachGrade) })}
            matchId={window.match.id}
            players={window.players}
            saved={Object.fromEntries([...grades].map(([appearanceId, grade]) => [appearanceId, chosenOf(grade)]))}
          />
        )}
      </OpenCard>
    )
  }

  // The earlier winners stand beside the card, for everyone. Without a match to rate they are
  // those of the running season.
  const season = window.state === 'none' ? seasonOf(now) : window.match.season
  const winners = await seasonWinners(season)
  const [lastWinner] = winners
  const own =
    supporter === undefined || lastWinner === undefined
      ? undefined
      : await loadOwnGrades(db, supporter.id, lastWinner.matchId)
  const figures = supporter === undefined ? await ratingFigures(season) : undefined
  const highest = await highestGradeRows()

  // The line-up of the match to rate comes from its record, which may be of TheStatsAPI
  // (#2177).
  const rated = window.state === 'none' ? undefined : window.match.id
  const record = rated === undefined ? undefined : await readMatchRecord(db, rated)
  const fromStatsApi = hasStatsApiRecord([record?.record.source ?? null])

  const side: GameSideCards = {
    everyone: [
      { card: <EarlierWinnersCard season={season} winners={winners} />, id: 'eerdere-winnaars', label: 'Uitblinkers' },
      {
        card: highest.length === 0 ? null : <HighestGradesCard rows={highest} surface="soft" />,
        id: 'hoogste-cijfers',
        label: 'Hoogste cijfers',
      },
    ],
    lastRound: lastWinner === undefined ? null : <LastRound own={own} winner={lastWinner} />,
    rules: <RulesCard />,
    statistics:
      figures === undefined ? null : (
        <GameStatisticsCard
          figures={{
            archive: { count: figures.archive, label: 'cijfers in het archief van de Fansite, 2001 tot 2007' },
            season: {
              count: figures.season,
              label: 'fans gaven dit seizoen cijfers',
              labelOne: 'fan gaf dit seizoen cijfers',
            },
          }}
          game="uitblinker"
        />
      ),
  }
  return {
    cards: [...cardLinks, ...gameSideLinks(side, supporter !== undefined)],
    page: (
      <Page.Main areas={areas}>
        <BackLink href={fansPath}>Fans</BackLink>
        <GameHead
          intro="Geef de spelers en de trainer van de laatste wedstrijd van sc Heerenveen een cijfer."
          title="Útblinker"
        />
        <Page.Cell area="rate">
          {card}
          {await seasonsCredit({
            // The card "Hoogste cijfers" has matches of earlier seasons.
            also: highest.map((row) => row.season),
            fromStatsApi,
            seasons: 'games',
          })}
        </Page.Cell>
        <GameSide cards={side} label="De cijfers en de spelregels" loggedIn={supporter !== undefined} />
      </Page.Main>
    ),
  }
})
