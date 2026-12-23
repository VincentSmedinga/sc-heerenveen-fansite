import type { Metadata } from 'next'

import { Card, Heading, Link, List, Page, Text } from '@fansite/design-system'

import { personPartPath } from '#src/app/beheer/personen/paths'
import { playerPath } from '#src/app/beheer/spelers/paths'
import { adminAreas } from '#src/beheer/areas'
import { compact } from '#src/beheer/density'
import { personQualityPath, shirtNumberQualityPath } from '#src/beheer/person-table'
import { plural } from '#src/beheer/plural'
import { requireRole } from '#src/beheer/require-role'
import { listMissingShirtNumbers, type MissingShirtNumber } from '#src/beheer/shirt-numbers'
import { getDatabase } from '#src/database'

// Render on each request: who is logged in and what the database holds are not known when the
// site is built.
export const dynamic = 'force-dynamic'

const title = 'Rugnummers die ontbreken'

export const metadata: Metadata = { robots: { follow: false, index: false }, title }

/**
 * The players without a shirt number in the seasons in which we know most numbers (#2402). It
 * changes nothing; each name leads to the place to fill the number in: the part Rugnummers of
 * his profile, or, without a profile, his form of that season.
 */
export default async function MissingShirtNumbersPage() {
  await requireRole('owner', 'editor')

  const seasons = await listMissingShirtNumbers(getDatabase().db)

  return (
    <Page.Main areas={adminAreas} className={compact}>
      <Page.Cell area="head">
        <Text>
          <Link href={personQualityPath} icon="arrow-left">
            Personen
          </Link>
        </Text>
        <Heading level={1}>{title}</Heading>
        <Text>Alleen de seizoenen waarin we van de helft of meer van de spelers die meededen een nummer kennen.</Text>
      </Page.Cell>
      <Page.Cell area="main">
        {seasons.length === 0 ? (
          <Text>In deze seizoenen ontbreekt geen rugnummer.</Text>
        ) : (
          seasons.map(({ missing, season }) => {
            const heading = `rugnummers-${season.replace('/', '-')}`

            return (
              <Card aria-labelledby={heading} key={season}>
                <Heading id={heading} level={2}>
                  {season}
                </Heading>
                <Text appearance="meta">{plural(missing.length, 'nummer ontbreekt', 'nummers ontbreken')}</Text>
                <List role="list">{missing.map((player) => renderPlayer(player, season))}</List>
              </Card>
            )
          })
        )}
      </Page.Cell>
    </Page.Main>
  )
}

/** One player: his name, linked to where his number is filled in. */
function renderPlayer({ id, name, personId }: MissingShirtNumber, season: string) {
  const href =
    personId === null ? playerPath(id) : personPartPath(personId, 'rugnummers', { back: shirtNumberQualityPath })

  return (
    <List.Item key={id}>
      {/* The accessible name has the season, so two links to one player differ. */}
      <Link aria-label={`${name}, ${season}`} href={href}>
        {name}
      </Link>
    </List.Item>
  )
}
