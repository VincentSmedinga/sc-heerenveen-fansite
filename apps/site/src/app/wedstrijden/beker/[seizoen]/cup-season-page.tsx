import type { Metadata } from 'next'

import { Card, Heading } from '@fansite/design-system'

import {
  type CompetitionSeasonConfig,
  competitionSeasonMetadata,
  CompetitionSeasonPage,
} from '#src/competition-season-page'
import { type CupSeason, cupSeasonsOf, cupStageOf } from '#src/cup-europe-seasons'
import { resultsCardOf } from '#src/matchShortcuts'
import { MatchLines } from '#src/MatchViews'
import { cupPath } from '#src/season-page'
import { getSeasonCupFigures } from '#src/season-report-figures'
import { cupSeasonKeyFigures } from '#src/statistics-key-figures'

/** The title, description and canonical address of the cup of a season. */
export const cupSeasonMetadata = (season: string): Promise<Metadata> =>
  competitionSeasonMetadata(season, { path: cupPath, subject: 'in de KNVB Beker van', title: 'KNVB Beker' })

const card = resultsCardOf('KNVB Beker')

const cup: CompetitionSeasonConfig<CupSeason> = {
  cards: (matches, links) => (
    <Card aria-labelledby={card.id}>
      <Heading anchor id={card.id} level={2}>
        {card.name}
      </Heading>
      <MatchLines {...links} matches={matches} now={new Date()} withCompetition={false} />
    </Card>
  ),
  competition: 'cup',
  // The KNVB Beker alone: the choice "Beker" of the switch has the Johan Cruijff Schaal too.
  counts: (match) => match.competition === 'KNVB Beker',
  figures: cupSeasonKeyFigures,
  noMatch: (season, current) =>
    current ? `Van ${season} hebben we nog geen bekerwedstrijden.` : `In ${season} speelden we niet in de beker.`,
  path: cupPath,
  playerFigures: getSeasonCupFigures,
  seasonsOf: cupSeasonsOf,
  stageOf: cupStageOf,
  theme: 'Beker',
}

/**
 * The cup of one season (#2805), `/wedstrijden/beker/2008-09` (see `CompetitionSeasonPage`).
 */
export function CupSeasonPage({ season }: { season: string }) {
  return CompetitionSeasonPage({ config: cup, season })
}
