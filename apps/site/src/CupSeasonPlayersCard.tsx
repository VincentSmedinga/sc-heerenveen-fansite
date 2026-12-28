import type { PublicMatch } from '@fansite/db/queries'

import { seasonOf } from '@fansite/db/season'
import { Card, CardLink, DataTable, Heading, PlayerFiguresTable, Text } from '@fansite/design-system'

import { allPlayersCardId } from './all-players-table'
import { competitionQuery, competitionWords } from './competition'
import { cupPlayersWithoutLineUps } from './cup-season-players'
import { DataLine, missingData } from './DataLine'
import { scorersCoverage } from './matches'
import {
  assistCountsOf,
  assistsKnownEnough,
  cardsPartly,
  figureRows,
  type ReportFigures,
  unknownCardsNote,
} from './report-figures'
import { allPlayersAddress } from './season-page'

const name = 'Speeltijd per speler'

/** What the line under the table says when no match of the season has a line-up. */
const noLineUps = 'Van deze wedstrijden hebben we geen opstellingen.'

/**
 * The card "Speeltijd per speler" of the page of a season of the cup (#2805): the table of
 * Speeltijd, counted over the cup matches of the season (`figures`), the Johan Cruijff Schaal
 * among them (#2813), on a soft card. Without a
 * line-up of any of them, the table has the goals and the cards alone, from `matches`, and no
 * link to all figures. Without a scorer or a card either, the card is a sentence.
 */
export function CupSeasonPlayersCard({
  figures,
  matches,
  season,
  whole,
}: {
  figures: ReportFigures
  /** The cup matches of the season and the Johan Cruijff Schaal, with their goals. */
  matches: PublicMatch[]
  season: string
  /** The figures of the whole season; a nought of assists is judged on these. */
  whole: ReportFigures
}) {
  const lineUps = figures.known > 0
  const without = lineUps ? undefined : cupPlayersWithoutLineUps(matches, figures.players)
  const coverage = scorersCoverage(matches, 'cup')
  const shield = matches.some((match) => match.competition === 'Johan Cruijff Schaal')
  const competitions = shield ? competitionWords('cup', []) : 'de KNVB Beker'
  const limit = `alleen ${shield ? competitions : 'de beker'}`
  const caption = `Alle spelers die speelden voor sc Heerenveen in ${competitions} van ${season}`
  const goalCaption = `De spelers van sc Heerenveen in ${competitions} van ${season} met een doelpunt of een kaart`

  return (
    <Card aria-labelledby={allPlayersCardId} surface="soft">
      <Heading anchor id={allPlayersCardId} level={2}>
        {name}
      </Heading>
      {without === undefined ? (
        <>
          <DataTable.More about={`kolommen van ${name}`}>
            <PlayerFiguresTable
              caption={caption}
              rows={figureRows(figures.players, assistsKnownEnough(assistCountsOf(whole)))}
            />
          </DataTable.More>
          <DataLine limits={[limit]} missing={[missingData(figures.known, figures.played, 'de spelers')]} />
          {cardsPartly(figures) ? <DataLine missing={[unknownCardsNote]} /> : null}
          <CardLink href={`${allPlayersAddress(season, seasonOf(new Date()))}${competitionQuery('cup')}`}>
            Alle cijfers
          </CardLink>
        </>
      ) : without.rows.length === 0 ? (
        <Text>Van deze wedstrijden hebben we geen opstellingen en geen doelpuntenmakers.</Text>
      ) : (
        <>
          <DataTable.More about={`kolommen van ${name}`}>
            {without.cards ? (
              <PlayerFiguresTable caption={goalCaption} lineUps={false} rows={without.rows} />
            ) : (
              <PlayerFiguresTable caption={goalCaption} cards={false} lineUps={false} rows={without.rows} />
            )}
          </DataTable.More>
          <DataLine
            limits={[limit]}
            missing={[noLineUps, missingData(coverage.known, coverage.played, 'de doelpuntenmakers')]}
          />
          {without.cards && cardsPartly(figures) ? <DataLine missing={[unknownCardsNote]} /> : null}
        </>
      )}
    </Card>
  )
}
