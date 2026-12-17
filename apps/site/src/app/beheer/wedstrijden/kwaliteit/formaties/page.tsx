import type { Metadata } from 'next'

import { oldSiteReportSource } from '@fansite/db/schema'
import { Card, Heading, Link, List, Page, Text } from '@fansite/design-system'

import { longDayOf, placeLetter } from '#src/app/beheer/gap-table'
import { reportPath } from '#src/app/beheer/wedstrijden/paths'
import { adminAreas } from '#src/beheer/areas'
import { compact } from '#src/beheer/density'
import { readUnusualFormations, usualFormations } from '#src/beheer/formations'
import { matchQualityPath } from '#src/beheer/quality'
import { requireRole } from '#src/beheer/require-role'
import { getDatabase } from '#src/database'

// Render on each request: who is logged in and what the database holds are not known when the
// site is built.
export const dynamic = 'force-dynamic'

const title = 'Afwijkende formaties'

// The stored value stays as it is; the editors read the name of the archive.
const sourceLabel = (source: string) => (source === oldSiteReportSource ? 'het archief van de Fansite' : source)

export const metadata: Metadata = { robots: { follow: false, index: false }, title }

/**
 * The matches whose formation of ours is not 4-3-3 or 4-2-3-1 (issue 1191), a list to read and
 * check, a season at a time. A line leads to the report of the match, where the formation is
 * changed.
 */
export default async function UnusualFormationsPage() {
  await requireRole('owner', 'editor')

  const { db } = getDatabase()
  const unusual = await readUnusualFormations(db)
  const seasons = [...new Set(unusual.map((match) => match.season))]

  return (
    <Page.Main areas={adminAreas} className={compact}>
      <Page.Cell area="head">
        <Text>
          <Link href={matchQualityPath} icon="arrow-left">
            Kwaliteit van wedstrijden
          </Link>
        </Text>
        <Heading level={1}>{title}</Heading>
        <Text appearance="intro">
          Wedstrijden waarvan de formatie van sc Heerenveen niet {usualFormations.join(' of ')} is: kijk of die klopt.
        </Text>
      </Page.Cell>
      <Page.Cell area="main">
        {unusual.length === 0 ? (
          <Card>
            <Text>Geen afwijkende formaties.</Text>
          </Card>
        ) : (
          seasons.map((season) => (
            <Card aria-labelledby={`seizoen-${season.replace('/', '-')}`} key={season}>
              <Heading id={`seizoen-${season.replace('/', '-')}`} level={2}>
                {season}
              </Heading>
              <List role="list">
                {unusual
                  .filter((match) => match.season === season)
                  .map((match) => (
                    <List.Item key={match.id}>
                      <Link href={reportPath(match.id)}>
                        {match.formation}: {match.opponent}{' '}
                        {match.neutral ? (
                          <>
                            <Text aria-hidden="true" as="span">
                              (n)
                            </Text>
                            <Text as="span" className="hf-visually-hidden">
                              op neutraal terrein
                            </Text>
                          </>
                        ) : (
                          `(${placeLetter(match)})`
                        )}
                        , {longDayOf(match.matchDate)}
                      </Link>
                      {match.source === null ? null : ` (${sourceLabel(match.source)})`}
                    </List.Item>
                  ))}
              </List>
            </Card>
          ))
        )}
      </Page.Cell>
    </Page.Main>
  )
}
