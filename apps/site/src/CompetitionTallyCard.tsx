import { Card, DataTable, Heading, tableColumns, tableLegend, Text } from '@fansite/design-system'

import type { MatchLink } from './cijfers-search'
import type { CompetitionTally } from './competitionTally'
import type { CompetitionValue } from './match-search'

import { searchHref } from './match-search'
import { nothing } from './match-search-start'
import { rowLinkText } from './MatchSearchLink'
import { competitionTallyCard } from './matchShortcuts'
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
 * The card "Per competitie" of the theme page Beker en Europa: a row for each kind of
 * competition we have a played match of (see `competitionTalliesOf`), with the matches, won,
 * drawn and lost and the goals for and against, the same columns as De seizoenen. Where the
 * card is narrow, as on a phone, won, drawn and lost wait behind the button Toon meer. A row is
 * a link to the search of matches with that competition chosen. The card counts every match,
 * on a page without a switch where the cards beside it count less, so a line under the table
 * says that. A footnote at Play-offs says what these play-offs are for: a place in Europe or in
 * the Eredivisie. Every European cup has a row of its own, and there is no row Europa (#1354).
 * Without a match there is no card.
 */
export function CompetitionTallyCard({
  matchLink,
  since,
  tallies,
}: {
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
          caption="De wedstrijden van sc Heerenveen per soort competitie, met de wedstrijden gewonnen, gelijk en verloren en de doelpunten voor en tegen"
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
      <Text appearance="meta">{`Alle wedstrijden sinds ${since}`}</Text>
    </Card>
  )
}
