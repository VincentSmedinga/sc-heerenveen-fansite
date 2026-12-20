import type { Metadata } from 'next'

import { Card, DataTable, Heading, Link, Page, Strong, Text } from '@fansite/design-system'

import { adminAreas } from '#src/beheer/areas'
import { regionName } from '#src/beheer/countries'
import { compact } from '#src/beheer/density'
import { parseItemId } from '#src/beheer/items'
import { findAdminReferee, type RefereeDetails } from '#src/beheer/referees'
import { requireRole } from '#src/beheer/require-role'
import { getDatabase } from '#src/database'

import { submitMergeReferees } from '../actions'
import { refereeMergePath, refereePath, refereesPath } from '../paths'
import { RefereeMergeForm } from './RefereeMergeForm'

// Render on each request: the referees change with every save and import.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Scheidsrechters samenvoegen' }

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

// The page that merges two referees that are one man. It shows the two next to each other and
// which of them stays. Nothing changes before the button is pressed. Everything in the address
// is input: two numbers that are no two referees get a sentence that says so, and no button.
export default async function MergeRefereesPage({ searchParams }: Props) {
  await requireRole('owner', 'editor')

  const { blijft, met, scheidsrechter } = await searchParams
  const firstId = parseItemId(scheidsrechter)
  const withId = parseItemId(met)
  const { db } = getDatabase()
  const first = firstId === undefined ? undefined : await findAdminReferee(db, firstId)
  const second = withId === undefined ? undefined : await findAdminReferee(db, withId)
  const problem =
    first === undefined || second === undefined
      ? 'Een van de twee scheidsrechters bestaat niet meer. Misschien zijn ze al samengevoegd.'
      : first.id === second.id
        ? 'Je koos twee keer dezelfde scheidsrechter. Kies een andere om mee samen te voegen.'
        : undefined
  const swapped = second !== undefined && parseItemId(blijft) === second.id
  const [kept, other] = swapped ? [second, first] : [first, second]

  return (
    <Page.Main areas={adminAreas} className={compact}>
      <Page.Cell area="head">
        <Heading level={1}>Scheidsrechters samenvoegen</Heading>
        {problem !== undefined || kept === undefined || other === undefined ? null : (
          <Text appearance="intro">
            {kept.name} blijft en {other.name} verdwijnt. Dat kun je niet terugdraaien. Lees daarom eerst wat er
            gebeurt.
          </Text>
        )}
      </Page.Cell>
      <Page.Cell area="main">
        {problem !== undefined || kept === undefined || other === undefined ? (
          <>
            <Text>
              <Strong>Samenvoegen kan niet.</Strong> {problem}
            </Text>
            <Text>
              <Link href={refereesPath}>Terug naar Scheidsrechters</Link>
            </Text>
          </>
        ) : (
          <MergePlan kept={kept} other={other} />
        )}
      </Page.Cell>
    </Page.Main>
  )
}

/** What the merge does, and the form that confirms it. */
function MergePlan({ kept, other }: { kept: RefereeDetails; other: RefereeDetails }) {
  const facts = (referee: RefereeDetails) => [
    referee.country === null ? 'Onbekend' : regionName(referee.country),
    referee.matches,
    referee.spellings.join(', '),
  ]
  const keptFacts = facts(kept)
  const otherFacts = facts(other)

  return (
    <>
      <Card aria-labelledby="twee-kop">
        <Heading id="twee-kop" level={2}>
          De twee scheidsrechters
        </Heading>
        <DataTable
          appearance="text"
          caption="De twee naast elkaar: de scheidsrechter die blijft en die verdwijnt"
          columns={['Gegeven', `Blijft: ${kept.name}`, `Verdwijnt: ${other.name}`]}
          rows={['Land', 'Wedstrijden', 'Schrijfwijzen'].map((header, index) => ({
            cells: [keptFacts[index], otherFacts[index]],
            header,
          }))}
          // A comparison side by side, not a list: no sorting.
          sortable={false}
        />
        <Text>
          De wedstrijden en schrijfwijzen van {other.name} gaan naar {kept.name}. Een latere import met een oude
          schrijfwijze komt dan bij {kept.name} uit.
          {kept.country === null && other.country !== null
            ? ` ${kept.name} krijgt het land ${regionName(other.country)}.`
            : ''}
        </Text>
        <Text>
          Moet de andere blijven?{' '}
          <Link href={refereeMergePath({ id: kept.id, keptId: other.id, withId: other.id })}>
            Laat {other.name} blijven en {kept.name} verdwijnen
          </Link>
        </Text>
      </Card>
      <RefereeMergeForm
        action={submitMergeReferees.bind(null, other.id, kept.id)}
        backHref={refereePath(kept.id)}
        backLabel={`Terug naar ${kept.name}, zonder samen te voegen`}
        label={`Voeg ${other.name} samen met ${kept.name}`}
      />
    </>
  )
}
