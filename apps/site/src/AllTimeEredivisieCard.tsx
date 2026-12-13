import { Card, CardLink, DataTable, Heading, tableColumns, tableLegend, Text } from '@fansite/design-system'

import type { AllTimeClub } from './alltime-eredivisie'

import { allTimeHeading, allTimePath } from './alltime-eredivisie'
import { standingsAround } from './matches'

const figureColumns = [tableColumns.seasons, { ...tableColumns.points, key: true }] as const

/**
 * The card "Eredivisie sinds 1990/91" of Historie (#2062): three clubs of the added-up
 * standings, with sc Heerenveen in the middle if possible (`standingsAround`, as in the card
 * Stand), their places in the whole ranking, and the way to the page with every club. `last` is
 * the last season that was added up. It counts the Eredivisie alone, whatever competition the
 * page has, as the card Mijlpalen does. It is white, as the column it stands in, and has no
 * published anchor and no image to share: the page it links to has an address of its own.
 */
export function AllTimeEredivisieCard({ clubs, last }: { clubs: readonly AllTimeClub[]; last: string }) {
  const rows = standingsAround(clubs)

  return (
    <Card aria-labelledby="all-time-eredivisie-heading">
      <Heading id="all-time-eredivisie-heading" level={2}>
        {allTimeHeading}
      </Heading>
      <Text>{`Onze eindstanden opgeteld, tot en met ${last}.`}</Text>
      <DataTable
        caption={`${allTimeHeading}: ${rows.length === 3 ? 'drie' : 'de'} clubs rond sc Heerenveen, tot en met ${last}`}
        columns={['Club', ...figureColumns]}
        legend={tableLegend(figureColumns)}
        rows={rows.map((club) => ({
          cells: [club.seasons, club.points],
          header: club.club,
          position: club.place,
          ...(club.ours ? { highlight: true, note: 'onze club' } : {}),
        }))}
        // The ranking is in its order for a reason.
        sortable={false}
        // A ranking, so the club names break only between words or at a hyphen, and the place
        // and the club stay in view where large text leaves too little room.
        stickyColumns
      />
      <CardLink href={allTimePath}>Naar de ranglijst</CardLink>
    </Card>
  )
}
