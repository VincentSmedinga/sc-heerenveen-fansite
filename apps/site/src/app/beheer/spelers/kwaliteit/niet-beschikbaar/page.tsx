import type { Metadata } from 'next'

import { listPersonMarks } from '@fansite/db/unavailable-marks'
import { Heading, Link, Notice, Page, Strong, Text } from '@fansite/design-system'

import { singleHeadedAreas } from '#src/beheer/areas'
import { compact } from '#src/beheer/density'
import { personQualityPath } from '#src/beheer/person-table'
import { requireRole } from '#src/beheer/require-role'
import { getDatabase } from '#src/database'

import { UnavailableCard } from './UnavailableCard'

// Render on each request: who is logged in and what the database holds are not known when the
// site is built.
export const dynamic = 'force-dynamic'

const title = 'Niet beschikbaar'

export const metadata: Metadata = { robots: { follow: false, index: false }, title }

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

/** What the last button did, by the word in the address. */
const notices: Record<string, { text: string; title: string }> = {
  'markering-weg': { text: 'Deze markering was er al niet meer.', title: 'Niets veranderd.' },
  mislukt: { text: 'Er is niets veranderd. Probeer het nog eens.', title: 'Niet gelukt.' },
  vernieuwd: { text: 'De dag van de laatste controle is vandaag.', title: 'Nog steeds niet beschikbaar.' },
  weggehaald: { text: 'Het gegeven staat weer in de tabel, als het nog ontbreekt.', title: 'Markering weggehaald.' },
}

/**
 * The gaps of the persons that nobody can fill (issue 1308), on a page of their own (issue
 * 2415). The head spans the page and the rest is one column.
 */
export default async function UnavailablePage({ searchParams }: Props) {
  await requireRole('owner', 'editor')

  const { gedaan } = await searchParams
  const marks = await listPersonMarks(getDatabase().db)
  const notice = typeof gedaan === 'string' ? notices[gedaan] : undefined

  return (
    <Page.Main areas={singleHeadedAreas} className={compact}>
      <Page.Cell area="head">
        <Text>
          <Link href={personQualityPath} icon="arrow-left">
            Personen
          </Link>
        </Text>
        <Heading level={1}>{title}</Heading>
        <Text appearance="intro">
          Ontbrekende gegevens die niemand kan vullen. Ze staan niet in de tabel van de personen. Komt het feit er
          alsnog, dan gaat de markering vanzelf weg.
        </Text>
      </Page.Cell>
      <Page.Cell area="main">
        {notice === undefined ? null : (
          <Notice>
            <Strong>{notice.title}</Strong> {notice.text}
          </Notice>
        )}
        {marks.length === 0 ? (
          <Text>Niets is gemarkeerd als niet beschikbaar.</Text>
        ) : (
          <UnavailableCard marks={marks} />
        )}
      </Page.Cell>
    </Page.Main>
  )
}
