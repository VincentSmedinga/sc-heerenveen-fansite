import type { Metadata } from 'next'

import { Card, Heading } from '@fansite/design-system'

import { countsFor } from '#src/competition'
import {
  type CompetitionSeasonConfig,
  competitionSeasonMetadata,
  CompetitionSeasonPage,
} from '#src/competition-season-page'
import { type EuropeSeason, europeSeasonsOf, europeStageOf } from '#src/cup-europe-seasons'
import { GroupStageTable, withGroupPages } from '#src/GroupStageTable'
import { resultsCardOf } from '#src/matchShortcuts'
import { MatchLines } from '#src/MatchViews'
import { europePath } from '#src/season-page'
import { getSeasonReportFigures } from '#src/season-report-figures'
import { europeSeasonKeyFigures } from '#src/statistics-key-figures'

/** The title, description and canonical address of a European season. */
export const europeSeasonMetadata = (season: string): Promise<Metadata> =>
  competitionSeasonMetadata(season, { path: europePath, subject: 'in Europa in', title: 'Europa' })

const europe: CompetitionSeasonConfig<EuropeSeason> = {
  // A card for each tournament, in the order we played them, with the table of its group stage.
  cards: (matches, links, data) =>
    [...new Set(matches.map((match) => match.competition))].map((tournament) => {
      const { id, name } = resultsCardOf(tournament)

      return (
        <Card aria-labelledby={id} key={tournament}>
          <Heading anchor id={id} level={2}>
            {name}
          </Heading>
          <MatchLines
            {...links}
            matches={matches.filter((match) => match.competition === tournament)}
            now={new Date()}
            withCompetition={false}
          />
          <GroupStageTable
            rows={data.groupStandings.filter((row) => row.competition === tournament)}
            season={data.season}
          />
        </Card>
      )
    }),
  competition: 'europe',
  counts: (match) => countsFor(match.competition, 'europe'),
  figures: europeSeasonKeyFigures,
  noMatch: (season, current) =>
    current ? `Van ${season} hebben we geen Europese wedstrijden.` : `In ${season} speelden we niet in Europa.`,
  path: europePath,
  playerFigures: (season) => getSeasonReportFigures(season, 'europe'),
  seasonsOf: europeSeasonsOf,
  sourcePages: withGroupPages,
  stageOf: europeStageOf,
  theme: 'Europa',
}

/**
 * Europa in one season (#2806), `/wedstrijden/europa/2008-09` (see `CompetitionSeasonPage`).
 */
export function EuropeSeasonPage({ season }: { season: string }) {
  return CompetitionSeasonPage({ config: europe, season })
}
