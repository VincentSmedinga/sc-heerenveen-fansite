import { Card, DataTable, Heading, Link, Text } from '@fansite/design-system'
import { Fragment } from 'react'

import type { EliminatedBy } from './cup-eliminated-by'

import { DataLine } from './DataLine'
import { cupEliminatedByCard } from './matchShortcuts'
import { opponentsPath } from './opponents'

/**
 * The card "Uitgeschakeld door" of the theme page Beker (#1944): the clubs that put us out of
 * the cup two times or more, in a table with a link to the page of each club under
 * Tegenstanders, the most first (see `cupEliminatedByOf`). The clubs that did it once are in a
 * sentence under the table, each a link to its page too, so eight rows of one do not make the
 * narrow column long, and without a club of two or more there is only that sentence. A last
 * sentence says what the card counts. Without a season we went out in there is no card.
 */
export function CupEliminatedByCard({ clubs }: { clubs: readonly EliminatedBy[] }) {
  if (clubs.length === 0) {
    return null
  }

  const more = clubs.filter(({ seasons }) => seasons > 1)
  // They are in order of name already, as the clubs of an equal number are.
  const once = clubs.filter(({ seasons }) => seasons === 1)

  return (
    <Card aria-labelledby={cupEliminatedByCard.id} surface="soft">
      <Heading anchor id={cupEliminatedByCard.id} level={2}>
        {cupEliminatedByCard.name}
      </Heading>
      {more.length === 0 ? null : (
        <DataTable
          caption="De clubs die sc Heerenveen twee keer of vaker uit de KNVB Beker gooiden, en hoe vaak"
          columns={['Club', 'Keer']}
          rows={more.map(({ name, seasons, slug }) => ({
            cells: [seasons],
            header: name,
            href: `${opponentsPath}/${slug}`,
          }))}
          // The clubs stand in their order, the most first.
          sortable={false}
        />
      )}
      {once.length === 0 ? null : (
        <Text appearance="meta">
          {'Eén keer: '}
          {once.map(({ name, slug }, index) => (
            <Fragment key={slug}>
              {index === 0 ? null : index === once.length - 1 ? ' en ' : ', '}
              <Link href={`${opponentsPath}/${slug}`}>{name}</Link>
            </Fragment>
          ))}
          .
        </Text>
      )}
      <DataLine
        limits={['alleen de beker']}
        missing={['Elk seizoen telt de club die ons als laatste versloeg, ook in de finale.']}
      />
    </Card>
  )
}
