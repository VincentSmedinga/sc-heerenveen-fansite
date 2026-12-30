import { Card, CardLink, DataTable, Heading, tableColumns, tableLegend, Text } from '@fansite/design-system'

import type { AllTimeClub } from './alltime-eredivisie'

import { allTimeCardId, allTimeHeading, allTimePath } from './alltime-eredivisie'
import { DataLine, whateverChosen } from './DataLine'
import { standingsAround } from './matches'

const figureColumns = [tableColumns.seasons, { ...tableColumns.points, key: true }] as const

/**
 * The name of a club with each word whole, so it breaks only at a space or after a hyphen, also
 * with large text. `stickyColumns` would keep the words whole too. The table does without it:
 * its three clubs would gain next to nothing from columns that stay.
 */
const wholeWords = (name: string) =>
  name.split(/( |(?<=-))/).map((part, index) =>
    part === ' ' || part === '' ? (
      part
    ) : (
      <Text as="span" className="hf-data-table-whole" key={index}>
        {part}
      </Text>
    ),
  )

/**
 * The card "Eredivisie sinds 1990/91" of Historie (#2062): three clubs of the added-up
 * standings, with sc Heerenveen in the middle if possible (`standingsAround`, as in the card
 * Stand), their places in the whole ranking, and the way to the page with every club. `last` is
 * the last season that was added up. It counts the Eredivisie alone, whatever competition the
 * page has, as the card Mijlpalen does. It is white, as the column it stands in, and has no
 * image to share: the page it links to has an address of its own.
 */
export function AllTimeEredivisieCard({ clubs, last }: { clubs: readonly AllTimeClub[]; last: string }) {
  const rows = standingsAround(clubs)

  return (
    <Card aria-labelledby={allTimeCardId}>
      <Heading anchor id={allTimeCardId} level={2}>
        {allTimeHeading}
      </Heading>
      <Text appearance="meta">{`Onze eindstanden opgeteld, tot en met ${last}.`}</Text>
      <DataTable
        caption={`${allTimeHeading}: ${rows.length === 3 ? 'drie' : 'de'} clubs rond sc Heerenveen, tot en met ${last}`}
        columns={['Club', ...figureColumns]}
        legend={tableLegend(figureColumns)}
        rows={rows.map((club) => ({
          cells: [club.seasons, club.points],
          display: wholeWords(club.club),
          header: club.club,
          position: club.place,
          ...(club.ours ? { highlight: true, note: 'onze club' } : {}),
        }))}
        // The ranking is in its order for a reason.
        sortable={false}
      />
      <DataLine limits={whateverChosen('alleen de Eredivisie')} />
      <CardLink href={allTimePath}>Naar de ranglijst</CardLink>
    </Card>
  )
}
