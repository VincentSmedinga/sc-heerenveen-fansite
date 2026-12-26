import { Card, DataTable, Heading, tableColumns, tableLegend } from '@fansite/design-system'

import type { CompetitionTally } from './competitionTally'
import type { MatchLink } from './match-links'
import type { CompetitionValue } from './match-search'

import { type CompetitionChoice, competitionWords } from './competition'
import { searchHref } from './match-search'
import { nothing } from './match-search-start'
import { rowLinkText } from './MatchSearchLink'
import { competitionTallyCard } from './matchShortcuts'
import { BasedOnSince } from './OpponentViews'
import { scoreCell } from './table-values'

const figureColumns = [
  tableColumns.played,
  { ...tableColumns.won, more: true },
  { ...tableColumns.drawn, more: true },
  { ...tableColumns.lost, more: true },
  { ...tableColumns.goals, note: 'voor–tegen' },
] as const
const columns = ['Competitie', ...figureColumns] as const
const legend = tableLegend(figureColumns)
/** What the play-offs are, in the footnote of their row. */
const playOffsFootnote = 'Wedstrijden tegen Nederlandse clubs om een plek in Europa of in de Eredivisie.'

/**
 * The card "Per competitie" of the theme page Historie (#1938): a row for each kind of
 * competition of the choice of the switch that we have a played match of (see
 * `competitionTalliesOf`), with the matches, won, drawn and lost and the goals for and against,
 * the same columns as Seizoenen in cijfers. Where the card is narrow, as on a phone, won, drawn
 * and lost wait behind the button Toon meer. A row is a link to the search of matches with that
 * competition chosen. The line under the table says what the card counts, as the other cards of
 * Historie do. A footnote at Play-offs says what these play-offs are for: a place in Europe or
 * in the Eredivisie. Every European cup has a row of its own, and there is no row Europa
 * (#1354). Without a match there is no card.
 */
export function CompetitionTallyCard({
  choice,
  competitions,
  matchLink,
  since,
  tallies,
}: {
  choice: CompetitionChoice
  /** The competitions of the matches the card counts, which name the league. */
  competitions: readonly string[]
  /** The link to the matches of a competition, with their number, as the search shows them. */
  matchLink?: (value: CompetitionValue) => MatchLink | undefined
  /** The first season we have matches of, such as `1990/91`. */
  since: string
  tallies: readonly CompetitionTally[]
}) {
  if (tallies.length === 0) {
    return null
  }

  return (
    <Card aria-labelledby={competitionTallyCard.id}>
      <Heading anchor id={competitionTallyCard.id} level={2}>
        {competitionTallyCard.name}
      </Heading>
      <DataTable.More about={`kolommen van ${competitionTallyCard.name}`}>
        <DataTable
          caption={`De wedstrijden van sc Heerenveen per soort competitie, met de wedstrijden gewonnen, gelijk en verloren en de doelpunten voor en tegen${choice === 'all' ? '' : `, in ${competitionWords(choice, competitions)}`}`}
          columns={columns}
          legend={legend}
          rows={tallies.map(({ drawn, goalsAgainst, goalsFor, label, lost, played, value, won }) => {
            const link = matchLink?.(value)

            return {
              cells: [played, won, drawn, lost, scoreCell(goalsFor, goalsAgainst)],
              header: label,
              ...(value === 'play-offs' ? { footnote: playOffsFootnote } : {}),
              href: link?.href ?? searchHref({ ...nothing, competitions: [value] }),
              ...(link === undefined ? {} : { display: rowLinkText(label, link, `in ${label}`) }),
            }
          })}
        />
      </DataTable.More>
      <BasedOnSince choice={choice} competitions={competitions} since={since} />
    </Card>
  )
}
