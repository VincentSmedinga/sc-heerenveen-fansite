import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { type KeyFigure, SeasonNeighbours } from '@fansite/design-system'
import { notFound } from 'next/navigation'

import type { AllMatch, MatchData } from './matches'
import type { RecordFigures } from './record-figures'

import { CompetitionSeasonPicker } from './CompetitionSeasonPicker'
import { reasonOf } from './errors'
import { seasonSourceOf, sourceName, sourceOf } from './match-sources'
import { SourceCredit } from './MatchViews'
import { seasonPageMetadata } from './metadata'
import { logFailedPart } from './part-failure'
import { getLiveRecords, getPreviewAddresses, getRecordAddresses } from './record-data'
import { competitionSeasonAddress, type cupPath, type europePath, loadSeasonPage } from './season-page'
import { getSeasonRecordFigures } from './season-record-figures'
import { SeasonPlayersCard } from './SeasonPlayersCard'
import { ServerError } from './ServerError'
import { errorMetadata, loadAllSeasons } from './theme-data'
import { ThemeNotice, ThemePage } from './ThemePage'

/**
 * What differs between the page of a season of the cup and of Europa. `Season` is what the
 * theme page of all seasons says of one season.
 */
export type CompetitionSeasonConfig<Season extends { season: string }> = {
  /** The cards with the matches of the season, the first match first. */
  cards: (matches: SeasonPageMatch[], links: MatchPageLinks, data: MatchData) => React.ReactNode
  competition: 'cup' | 'europe'
  /** Whether a match is one of the matches of the page. */
  counts: (match: SeasonPageMatch) => boolean
  figures: (matches: SeasonPageMatch[], season: Season | undefined) => KeyFigure[]
  /** The sentence of a season without a match of the competition. */
  noMatch: (season: string, current: boolean) => string
  /** The address of the page of all seasons. */
  path: CompetitionPath
  /** The figures of the players of those matches of a season. */
  playerFigures: (season: string) => Promise<RecordFigures>
  /** The seasons with a match of the competition, the newest first. */
  seasonsOf: (matches: AllMatch[], current: string) => Season[]
  /** The pages of the credit, when they are more than those of the season. */
  sourcePages?: (data: MatchData) => MatchData['pages']
  /** How far we got, for the links between the seasons, when we know it. */
  stageOf: (season: Season) => string | undefined
  /** The heading of the page. */
  theme: string
}

/** The links of the match lines to the pages of the matches, all left out when unknown. */
export type MatchPageLinks = {
  liveRecords: Awaited<ReturnType<typeof getLiveRecords>> | undefined
  previewAddresses: Awaited<ReturnType<typeof getPreviewAddresses>> | undefined
  recordAddresses: Awaited<ReturnType<typeof getRecordAddresses>> | undefined
}

/** A match of the season of the page. */
export type SeasonPageMatch = MatchData['matches'][number]

/** The address of the page of all seasons of the cup or of Europa. */
type CompetitionPath = typeof cupPath | typeof europePath

/**
 * The title, description and canonical address of the page of one season. `title` is the name
 * before the season, and `subject` says what the season is one of in the description.
 */
export async function competitionSeasonMetadata(
  season: string,
  { path, subject, title }: { path: CompetitionPath; subject: string; title: string },
): Promise<Metadata> {
  const loaded = await loadSeasonPage(season, path)

  if (loaded.kind === 'unknown') {
    notFound()
  }
  if (loaded.kind === 'error') {
    return errorMetadata()
  }

  return seasonPageMetadata(path, competitionSeasonAddress(path, season), {
    description: `De wedstrijden en de spelers van sc Heerenveen ${subject} ${season}, met de bron erbij: ${sourceName(seasonSourceOf(loaded.data))}.`,
    title: `${title} ${season}`,
  })
}

/**
 * The cup (#2805) or Europa (#2806) of one season: how far we got and the goals, the matches
 * beside the players of those matches, the links to the season before and after it with a match
 * of the competition, and the credit. A season without such a match says so and links to the
 * nearest seasons with one. A season without any match is the page "niet gevonden". The page
 * reads no `?competitie=`.
 */
export async function CompetitionSeasonPage<Season extends { season: string }>({
  config,
  season,
}: {
  config: CompetitionSeasonConfig<Season>
  season: string
}) {
  const { competition, path, theme } = config
  const [loaded, all] = await Promise.all([loadSeasonPage(season, path), loadAllSeasons(path)])
  const retry = <ServerError retryHref={competitionSeasonAddress(path, season)} />

  if (loaded.kind === 'unknown') {
    notFound()
  }
  if (loaded.kind === 'error' || all.kind === 'error') {
    return retry
  }

  const current = seasonOf(new Date())
  const seasons = config.seasonsOf(all.matches, current)
  const choices = <CompetitionSeasonPicker path={path} season={season} seasons={seasons.map((other) => other.season)} />
  const { data } = loaded
  const credit = (fromStatsApi: boolean) =>
    data.matches.length === 0 ? undefined : (
      <SourceCredit
        edited={data.edited}
        fromStatsApi={fromStatsApi}
        pages={config.sourcePages?.(data) ?? data.pages}
        season={season}
        source={sourceOf(data.matches)}
      />
    )
  // The seasons with a match are the newest first.
  const earlier = seasons.find((other) => other.season < season)
  const later = seasons.findLast((other) => other.season > season)
  const own = seasons.find((other) => other.season === season)

  // A season can have matches of the page and no season of its own: the cup of a season with
  // only the Johan Cruijff Schaal (#2823). It has its page like any other.
  if (own === undefined && !data.matches.some((match) => match.status !== 'cancelled' && config.counts(match))) {
    const links = [
      ...[earlier, later].flatMap((other) =>
        other === undefined
          ? []
          : [{ href: competitionSeasonAddress(path, other.season), label: `${theme} van ${other.season}` }],
      ),
      { href: path, label: `${theme} van alle seizoenen` },
    ]

    return (
      <ThemePage
        choices={choices}
        credit={credit(false)}
        notice={<ThemeNotice links={links}>{config.noMatch(season, season === current)}</ThemeNotice>}
        theme={theme}
      />
    )
  }

  const matches = data.matches.filter(config.counts).toSorted((a, b) => a.matchDate.localeCompare(b.matchDate))
  const figures = config.figures(matches, own)
  // Without a played match there is nothing to count of the players either.
  let players

  try {
    players =
      figures.length === 0
        ? undefined
        : await Promise.all([config.playerFigures(season), getSeasonRecordFigures(season, 'all')])
  } catch (error) {
    console.error(`Could not read the figures of the players for ${path}: ${reasonOf(error)}`)

    return retry
  }

  const links = await matchPagesOf(season, path)
  const neighbour = (other: Season | undefined) =>
    other === undefined
      ? undefined
      : {
          href: competitionSeasonAddress(path, other.season),
          season: other.season,
          stage: config.stageOf(other),
        }

  return (
    <ThemePage
      choices={choices}
      columns="equal"
      credit={credit(players?.[0].fromStatsApi === true)}
      figures={figures}
      foot={<SeasonNeighbours allHref={path} next={neighbour(later)} previous={neighbour(earlier)} />}
      main={{ cards: config.cards(matches, links, data), label: 'De wedstrijden' }}
      side={
        players === undefined
          ? undefined
          : {
              cards: (
                <SeasonPlayersCard
                  competition={competition}
                  figures={players[0]}
                  matches={matches}
                  season={season}
                  whole={players[1]}
                />
              ),
              label: 'De spelers',
            }
      }
      theme={theme}
    />
  )
}

/**
 * The pages of the matches of the season, for the links in the lines. They are more than the
 * links can cost: when they can't be read, the lines are shown without them and the error is
 * logged.
 */
async function matchPagesOf(season: string, path: string): Promise<MatchPageLinks> {
  try {
    const recordAddresses = await getRecordAddresses(season)
    const [liveRecords, previewAddresses] = await Promise.all([
      getLiveRecords(season, new Date()),
      getPreviewAddresses(season),
    ])

    return { liveRecords, previewAddresses, recordAddresses }
  } catch (error) {
    logFailedPart(`Could not read the match records for ${path}: ${reasonOf(error)}`)

    return { liveRecords: undefined, previewAddresses: undefined, recordAddresses: undefined }
  }
}
