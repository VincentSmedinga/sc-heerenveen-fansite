import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { CardLink, Heading, Page } from '@fansite/design-system'

import { seasonsCredit } from '#src/all-seasons-credit'
import { getDatabase } from '#src/database'
import { BackLink } from '#src/fans/BackLink'
import { SeasonPointsCard } from '#src/fans/GameCards'
import { gameAreas, GameSide } from '#src/fans/GameLayout'
import { predictionPath, predictionsListPath } from '#src/fans/prediction'
import { placeText, rowOf, seasonRanking } from '#src/fans/prediction-ranking'
import { scoredPredictions, totalsOf } from '#src/fans/prediction-results'
import { outcomeBlockOf } from '#src/fans/prediction-words'
import { requireSupporter } from '#src/fans/require-supporter'

import { PredictionsCard, ReadingCard, RulesCard } from '../PointsCards'

const areas = gameAreas(['list'])

// Render on each request: the page holds what one supporter predicted, so it must never be
// cached or indexed.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Metadata => ({
  robots: { follow: false, index: false },
  title: 'Je voorspellingen',
})

/**
 * The page "Je voorspellingen" (#2272): a block for each match with a result, with Rust and
 * Eind as two lines and for each how well it went, in words and with a mark. It shows this
 * season, and with `?alle=ja` every season. Beside it are the points of the season, the key to
 * the four outcomes and the rules. Without a session it sends the visitor to log in.
 */
export default async function PredictionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { supporterId } = await requireSupporter({ from: predictionsListPath })
  const { alle } = await searchParams
  const all = alle === 'ja'
  const now = new Date()
  const season = seasonOf(now)
  const { db } = getDatabase()
  const mine = await scoredPredictions(db, supporterId, now)
  const ranking = await seasonRanking(season)
  const ownRow = rowOf(ranking, supporterId)
  const inSeason = mine.filter((item) => item.match.season === season)
  const blocksOf = (items: typeof mine) => items.flatMap((item) => outcomeBlockOf(item) ?? [])
  const blocks = blocksOf(all ? mine : inSeason)
  const hasEarlier = blocksOf(mine).length > blocksOf(inSeason).length

  return (
    <Page.Main areas={areas}>
      <BackLink href={predictionPath}>Foarsizzing</BackLink>
      <Page.Cell area="head">
        <Heading level={1}>Je voorspellingen</Heading>
      </Page.Cell>
      <Page.Cell area="list">
        <PredictionsCard
          blocks={blocks}
          more={
            all ? (
              <CardLink href={predictionsListPath}>Alleen dit seizoen</CardLink>
            ) : hasEarlier ? (
              <CardLink href={`${predictionsListPath}?alle=ja`}>Eerdere seizoenen</CardLink>
            ) : null
          }
        />
        {blocks.length > 0 ? await seasonsCredit({ seasons: 'games', squadSeasons: [] }) : null}
      </Page.Cell>
      <GameSide
        cards={{
          more: <ReadingCard />,
          points: (
            <SeasonPointsCard
              game="prognose"
              place={ownRow === undefined ? undefined : placeText(ownRow.place)}
              points={ownRow?.total ?? totalsOf(inSeason).points}
            />
          ),
          rules: <RulesCard />,
        }}
        label="Je punten, zo lees je het en de spelregels"
        loggedIn
      />
    </Page.Main>
  )
}
