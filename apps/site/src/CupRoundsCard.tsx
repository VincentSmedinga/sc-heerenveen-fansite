import { Card, DataTable, Heading } from '@fansite/design-system'

import type { CupRoundCount } from './cup-rounds'

import { DataLine } from './DataLine'
import { cupRoundsCard } from './matchShortcuts'
import { WholeWords } from './WholeWords'

/**
 * The card "Hoe ver we kwamen" of the theme page Beker (#1939): how many seasons of the cup
 * ended in the Finale, the Halve finale, the Kwartfinale, the Achtste finale or a round before
 * it (see `cupRoundsOf`), on the soft surface of the narrow column. A sentence under the table
 * says what it counts. Without a season to count there is no card.
 */
export function CupRoundsCard({ rounds }: { rounds: readonly CupRoundCount[] }) {
  if (rounds.length === 0) {
    return null
  }

  return (
    <Card aria-labelledby={cupRoundsCard.id} surface="soft">
      <Heading anchor id={cupRoundsCard.id} level={2}>
        {cupRoundsCard.name}
      </Heading>
      <DataTable
        caption="In hoeveel seizoenen sc Heerenveen in de KNVB Beker tot welke ronde kwam"
        columns={['Ronde', 'Seizoenen']}
        contextRowHeaders
        rows={rounds.map(({ round, seasons }) => ({
          cells: [seasons],
          display: <WholeWords>{round}</WholeWords>,
          header: round,
        }))}
        // The rounds stand in their order, the furthest first.
        sortable={false}
      />
      <DataLine
        limits={['alleen de beker']}
        missing={[
          'Elk seizoen telt bij de laatste ronde die we speelden, en Eerder is elke ronde voor de achtste finale.',
        ]}
      />
    </Card>
  )
}
