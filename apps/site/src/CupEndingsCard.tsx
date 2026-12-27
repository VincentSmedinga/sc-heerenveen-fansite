import { Card, DataTable, Heading, tableColumns, tableLegend } from '@fansite/design-system'

import type { CupEnding } from './cup-endings'

import { DataLine } from './DataLine'
import { cupEndingsCard } from './matchShortcuts'

const columns = [tableColumns.played, tableColumns.won, tableColumns.drawn, tableColumns.lost] as const

/**
 * The card "Beslissing" of the theme page Beker (#2020): how our cup matches
 * ended, in 90 minutes, after extra time or after a shoot-out, with the matches played, won,
 * drawn and lost of each (see `cupEndingsOf`). The three rows are always there, also with 0,
 * because "never after a shoot-out" is an answer too. A sentence under the table says what the
 * card counts. Without a played cup match there is no card.
 */
export function CupEndingsCard({ endings }: { endings: readonly CupEnding[] }) {
  if (endings.every(({ played }) => played === 0)) {
    return null
  }

  return (
    <Card aria-labelledby={cupEndingsCard.id} surface="soft">
      <Heading anchor id={cupEndingsCard.id} level={2}>
        {cupEndingsCard.name}
      </Heading>
      <DataTable
        caption="Hoe de bekerwedstrijden van sc Heerenveen afliepen: in 90 minuten, na verlenging of na strafschoppen, met de wedstrijden gewonnen, gelijk en verloren"
        columns={['Afloop', ...columns]}
        legend={tableLegend(columns)}
        rows={endings.map(({ drawn, label, lost, played, won }) => ({
          cells: [played, won, drawn, lost],
          header: label,
        }))}
        // The rows stand in their fixed order, from 90 minutes to a shoot-out.
        sortable={false}
      />
      <DataLine
        limits={['alleen de beker']}
        missing={['Ook de groepsfase telt.', 'Winst na strafschoppen telt als winst.']}
      />
    </Card>
  )
}
