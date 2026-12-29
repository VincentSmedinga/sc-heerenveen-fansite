import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'
import { Card, Heading, Text } from '@fansite/design-system'

import { countsFor } from '#src/competition'
import {
  type CompetitionSeasonConfig,
  competitionSeasonMetadata,
  CompetitionSeasonPage,
} from '#src/competition-season-page'
import { type CupSeason, cupSeasonsOf, cupStageOf } from '#src/cup-europe-seasons'
import { resultsCardOf } from '#src/matchShortcuts'
import { MatchLines } from '#src/MatchViews'
import { cupPath } from '#src/season-page'
import { getSeasonRecordFigures } from '#src/season-record-figures'
import { cupSeasonKeyFigures } from '#src/statistics-key-figures'

/** The title, description and canonical address of the cup of a season. */
export const cupSeasonMetadata = (season: string): Promise<Metadata> =>
  competitionSeasonMetadata(season, { path: cupPath, subject: 'in de KNVB Beker van', title: 'KNVB Beker' })

/** What stands in place of the card of the KNVB Beker of a season with the Schaal alone. */
const noCupMatch = (season: string, current: boolean) =>
  current ? `Van ${season} hebben we nog geen bekerwedstrijden.` : `In ${season} speelden we niet in de KNVB Beker.`

const cup: CompetitionSeasonConfig<CupSeason> = {
  // The Schaal is played before the cup, so its card comes first.
  // Without a match in the KNVB Beker a sentence stands where its card would (#2823).
  cards: (matches, links, data) =>
    (['Johan Cruijff Schaal', 'KNVB Beker'] as const).flatMap((competition) => {
      const own = matches.filter((match) => match.competition === competition)
      const { id, name } = resultsCardOf(competition)

      if (own.length === 0) {
        return competition === 'KNVB Beker'
          ? [<Text key={id}>{noCupMatch(data.season, data.season === seasonOf(new Date()))}</Text>]
          : []
      }

      return [
        <Card aria-labelledby={id} key={id}>
          <Heading anchor id={id} level={2}>
            {name}
          </Heading>
          <MatchLines {...links} matches={own} now={new Date()} withCompetition={false} />
        </Card>,
      ]
    }),
  competition: 'cup',
  // As the choice "Beker" of the switch, so with the Johan Cruijff Schaal (#2813).
  counts: (match) => countsFor(match.competition, 'cup'),
  figures: cupSeasonKeyFigures,
  noMatch: (season, current) =>
    current ? `Van ${season} hebben we nog geen bekerwedstrijden.` : `In ${season} speelden we niet in de beker.`,
  path: cupPath,
  playerFigures: (season) => getSeasonRecordFigures(season, 'cup'),
  seasonsOf: cupSeasonsOf,
  stageOf: cupStageOf,
  theme: 'Beker',
}

/**
 * The cup of one season (#2805), `/wedstrijden/beker/2008-09` (see `CompetitionSeasonPage`).
 * In a season we played for the Johan Cruijff Schaal, that match has a card of its own and
 * counts in the goals and the players (#2813). A season with that match and none of the KNVB
 * Beker has the page too (#2823).
 */
export function CupSeasonPage({ season }: { season: string }) {
  return CompetitionSeasonPage({ config: cup, season })
}
