import type { Metadata } from 'next'

import { listImpossibleAges } from '@fansite/db/impossible-ages'
import { listPersonMarks } from '@fansite/db/unavailable-marks'
import { Card, DataTable, Heading, Link, Page, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import { personGapLegend, personGapTableColumns } from '#src/app/beheer/gap-table'
import { playersPath } from '#src/app/beheer/spelers/paths'
import { listsAreas } from '#src/beheer/areas'
import { compact } from '#src/beheer/density'
import { countNameGroups } from '#src/beheer/namesakes'
import { countPersonsWithout } from '#src/beheer/person-facts'
import { countPersonGapsByLetter, letterTablePath, personGapColumns, readPersonGaps } from '#src/beheer/person-table'
import { plural } from '#src/beheer/plural'
import { requireRole } from '#src/beheer/require-role'
import { listMissingShirtNumbers } from '#src/beheer/shirt-numbers'
import { readSpellingCandidates } from '#src/beheer/spelling-candidates'
import { getDatabase } from '#src/database'

import { OtherListsCard } from './OtherListsCard'

// Render on each request: who is logged in and what the database holds are not known when the
// site is built.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Kwaliteit van de personen' }

/**
 * What we miss of the persons in our squads, for an editor (issue 1165): one row for each
 * letter, with a column for each fact. A number is how many persons of the letter have a gap
 * in that column, and leads to them. Beside the table stand the other lists, each with what
 * waits in it (issue 2415). The counts are read one after the other: a fixed number of queries,
 * and never many at once (issue 2406).
 */
export default async function PersonQualityPage() {
  await requireRole('owner', 'editor')

  const { db } = getDatabase()
  const all = await readPersonGaps(db)
  const without = await countPersonsWithout(db)
  const shirtSeasons = await listMissingShirtNumbers(db)
  const impossibleAges = await listImpossibleAges(db)
  const nameGroups = await countNameGroups(db)
  const spellings = await readSpellingCandidates(db)
  const marks = await listPersonMarks(db)
  const counts = countPersonGapsByLetter(all)
  const withGaps = all.filter((person) => Object.keys(person.gaps).length > 0)
  const total = withGaps.reduce((sum, person) => sum + Object.keys(person.gaps).length, 0)

  return (
    <Page.Main areas={listsAreas} className={compact} columns="equal">
      <Page.Cell area="head">
        <Text>
          <Link href={playersPath} icon="arrow-left">
            Spelers
          </Link>
        </Text>
        <Heading level={1}>Kwaliteit van personen</Heading>
        <Text appearance="intro">
          {withGaps.length === 0
            ? 'Alle personen zijn compleet.'
            : `Nog ${plural(total, 'ontbrekend gegeven', 'ontbrekende gegevens')} bij ${plural(withGaps.length, 'persoon', 'personen')} van de ${formatNumber(all.length)}. Een getal in de tabel leidt naar de personen van die letter die dat gegeven missen.`}
        </Text>
      </Page.Cell>
      <Page.Cell area="lists">
        <OtherListsCard
          ages={impossibleAges.length}
          marks={marks.length}
          names={nameGroups}
          shirtNumbers={shirtSeasons.reduce((sum, season) => sum + season.missing.length, 0)}
          shirtSeasons={shirtSeasons.length}
          spellings={spellings.length}
          without={without}
        />
      </Page.Cell>
      <Page.Cell area="main">
        <Card aria-labelledby="letters-kop">
          <Heading id="letters-kop" level={2}>
            Per letter
          </Heading>
          <Text appearance="meta">{personGapLegend}</Text>
          <DataTable
            appearance="text"
            caption="Personen met ontbrekende gegevens per letter van de achternaam en per gegeven"
            columns={personGapTableColumns('Letter')}
            rows={[...counts].map(([letter, count]) => {
              const complete = personGapColumns.every(({ key }) => count.columns[key] === 0)
              const persons = plural(count.persons, 'persoon', 'personen')
              const shown = letter === '#' ? 'Overig' : letter

              return {
                cells: personGapColumns.map(({ key, name }) => {
                  const gaps = count.columns[key]

                  return gaps === 0
                    ? null
                    : {
                        content: (
                          <DataTable.Mark
                            description={`${gaps === 1 ? 'persoon mist' : 'personen missen'} het gegeven ${name} bij de letter ${shown}`}
                            href={letterTablePath(letter, key)}
                            key={key}
                          >
                            {String(gaps)}
                          </DataTable.Mark>
                        ),
                        sortValue: gaps,
                      }
                }),
                header: shown,
                href: letterTablePath(letter),
                secondary: complete ? `${persons}, alles compleet` : persons,
              }
            })}
          />
        </Card>
      </Page.Cell>
    </Page.Main>
  )
}
