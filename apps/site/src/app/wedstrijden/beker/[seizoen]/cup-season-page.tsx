import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { Card, Heading, SeasonNeighbours } from '@fansite/design-system'
import { notFound } from 'next/navigation'

import { type CupSeason, cupSeasonsOf, cupStageOf } from '#src/cup-europe-seasons'
import { CupSeasonPicker } from '#src/CupSeasonPicker'
import { CupSeasonPlayersCard } from '#src/CupSeasonPlayersCard'
import { reasonOf } from '#src/errors'
import { seasonSourceOf, sourceName, sourceOf } from '#src/match-sources'
import { resultsCardOf } from '#src/matchShortcuts'
import { MatchLines, SourceCredit } from '#src/MatchViews'
import { seasonPageMetadata } from '#src/metadata'
import { getLiveReports, getPreviewAddresses, getReportAddresses } from '#src/report-data'
import { competitionSeasonAddress, cupPath, loadSeasonPage } from '#src/season-page'
import { getSeasonCupFigures, getSeasonReportFigures } from '#src/season-report-figures'
import { ServerError } from '#src/ServerError'
import { cupSeasonKeyFigures } from '#src/statistics-key-figures'
import { errorMetadata, loadAllSeasons } from '#src/theme-data'
import { ThemeNotice, ThemePage } from '#src/ThemePage'

/** The title, description and canonical address of the cup of a season. */
export async function cupSeasonMetadata(season: string): Promise<Metadata> {
  const loaded = await loadSeasonPage(season, cupPath)

  if (loaded.kind === 'unknown') {
    notFound()
  }
  if (loaded.kind === 'error') {
    return errorMetadata()
  }

  return seasonPageMetadata(cupPath, competitionSeasonAddress(cupPath, season), {
    description: `De wedstrijden en de spelers van sc Heerenveen in de KNVB Beker van ${season}, met de bron erbij: ${sourceName(seasonSourceOf(loaded.data))}.`,
    title: `KNVB Beker ${season}`,
  })
}

/**
 * The cup of one season (#2805), `/wedstrijden/beker/2008-09`: how far we got and the goals,
 * the matches beside the players of those matches, the links to the season before and after it
 * with a cup match, and the credit. A season without a cup match says so and links to the
 * nearest seasons with one. A season without any match is the page "niet gevonden". The page
 * reads no `?competitie=`.
 */
export async function CupSeasonPage({ season }: { season: string }) {
  const [loaded, all] = await Promise.all([loadSeasonPage(season, cupPath), loadAllSeasons(cupPath)])
  const retry = <ServerError retryHref={competitionSeasonAddress(cupPath, season)} />

  if (loaded.kind === 'unknown') {
    notFound()
  }
  if (loaded.kind === 'error' || all.kind === 'error') {
    return retry
  }

  const current = seasonOf(new Date())
  const cup = cupSeasonsOf(all.matches, current)
  const choices = <CupSeasonPicker season={season} seasons={cup.map((other) => other.season)} />
  const { data } = loaded
  const credit = (fromStatsApi: boolean) =>
    data.matches.length === 0 ? undefined : (
      <SourceCredit
        edited={data.edited}
        fromStatsApi={fromStatsApi}
        pages={data.pages}
        season={season}
        source={sourceOf(data.matches)}
      />
    )
  // The seasons with a cup match are the newest first.
  const earlier = cup.find((other) => other.season < season)
  const later = cup.findLast((other) => other.season > season)
  const own = cup.find((other) => other.season === season)

  if (own === undefined) {
    const links = [
      ...[earlier, later].flatMap((other) =>
        other === undefined
          ? []
          : [{ href: competitionSeasonAddress(cupPath, other.season), label: `Beker van ${other.season}` }],
      ),
      { href: cupPath, label: 'Beker van alle seizoenen' },
    ]

    return (
      <ThemePage
        choices={choices}
        credit={credit(false)}
        notice={
          <ThemeNotice links={links}>
            {season === current
              ? `Van ${season} hebben we nog geen bekerwedstrijden.`
              : `In ${season} speelden we niet in de beker.`}
          </ThemeNotice>
        }
        theme="Beker"
      />
    )
  }

  const matches = data.matches
    .filter((match) => match.competition === 'KNVB Beker')
    .toSorted((a, b) => a.matchDate.localeCompare(b.matchDate))
  const figures = cupSeasonKeyFigures(matches, own)
  // Without a played match there is nothing to count of the players either.
  let players

  try {
    players =
      figures.length === 0
        ? undefined
        : await Promise.all([getSeasonCupFigures(season), getSeasonReportFigures(season, 'all')])
  } catch (error) {
    console.error(`Could not read the figures of the players for ${cupPath}: ${reasonOf(error)}`)

    return retry
  }

  const [addresses, live, previews] = await matchPagesOf(season)
  const card = resultsCardOf('KNVB Beker')
  const neighbour = (other: CupSeason | undefined) =>
    other === undefined
      ? undefined
      : {
          href: competitionSeasonAddress(cupPath, other.season),
          season: other.season,
          stage: cupStageOf(other),
        }

  return (
    <ThemePage
      choices={choices}
      columns="equal"
      credit={credit(players?.[0].fromStatsApi === true)}
      figures={figures}
      foot={<SeasonNeighbours allHref={cupPath} next={neighbour(later)} previous={neighbour(earlier)} />}
      main={{
        cards: (
          <Card aria-labelledby={card.id}>
            <Heading anchor id={card.id} level={2}>
              {card.name}
            </Heading>
            <MatchLines
              liveReports={live}
              matches={matches}
              now={new Date()}
              previewAddresses={previews}
              reportAddresses={addresses}
              withCompetition={false}
            />
          </Card>
        ),
        label: 'De wedstrijden',
      }}
      side={
        players === undefined
          ? undefined
          : {
              cards: <CupSeasonPlayersCard figures={players[0]} matches={matches} season={season} whole={players[1]} />,
              label: 'De spelers',
            }
      }
      theme="Beker"
    />
  )
}

/**
 * The pages of the matches of the season, for the links in the lines. They are more than the
 * links can cost: when they can't be read, the lines are shown without them and the error is
 * logged.
 */
async function matchPagesOf(season: string) {
  try {
    const addresses = await getReportAddresses(season)
    const [live, previews] = await Promise.all([getLiveReports(season, new Date()), getPreviewAddresses(season)])

    return [addresses, live, previews] as const
  } catch (error) {
    console.error(`Could not read the match reports for ${cupPath}: ${reasonOf(error)}`)

    return [undefined, undefined, undefined] as const
  }
}
