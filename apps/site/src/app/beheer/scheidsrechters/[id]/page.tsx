import type { Metadata } from 'next'

import {
  Button,
  Card,
  Field,
  Form,
  Heading,
  Link,
  List,
  Notice,
  Page,
  Select,
  Strong,
  Text,
} from '@fansite/design-system'
import { notFound } from 'next/navigation'

import { sideAreas } from '#src/beheer/areas'
import { countryChoices } from '#src/beheer/countries'
import { compact } from '#src/beheer/density'
import { parseItemId } from '#src/beheer/items'
import { plural } from '#src/beheer/plural'
import { findAdminReferee, listAdminReferees } from '#src/beheer/referees'
import { requireRole } from '#src/beheer/require-role'
import { getDatabase } from '#src/database'

import { submitReferee } from '../actions'
import { refereeMergePagePath, refereesPath } from '../paths'
import { RefereeForm } from '../RefereeForm'

// Render on each request: the referee changes with every save and import.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Scheidsrechter' }

type Props = {
  params: Promise<{ id: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

const notices: Record<string, { text: string; title: string }> = {
  niets: { text: 'Er was niets te veranderen.', title: 'Niets veranderd' },
  opgeslagen: { text: 'De scheidsrechter is bewaard.', title: 'Opgeslagen' },
  samengevoegd: {
    text: 'De twee zijn één scheidsrechter. De wedstrijden en schrijfwijzen van de ander staan nu hier.',
    title: 'Samengevoegd',
  },
}

// The form of one referee, and beside it how the sources write the name and the way to merge
// him with another.
export default async function RefereePage({ params, searchParams }: Props) {
  await requireRole('owner', 'editor')

  const id = parseItemId((await params).id)
  const referee = id === undefined ? undefined : await findAdminReferee(getDatabase().db, id)

  if (referee === undefined) {
    notFound()
  }

  const { gedaan } = await searchParams
  const notice = typeof gedaan === 'string' ? notices[gedaan] : undefined
  const others = (await listAdminReferees(getDatabase().db)).filter((other) => other.id !== referee.id)

  return (
    <Page.Main areas={sideAreas} className={compact}>
      <Page.Cell area="head">
        <Text>
          <Link href={refereesPath} icon="arrow-left">
            Terug naar Scheidsrechters
          </Link>
        </Text>
        <Heading level={1}>{referee.name}</Heading>
        <Text>{plural(referee.matches, 'wedstrijd', 'wedstrijden')}</Text>
      </Page.Cell>
      <Page.Cell area="main">
        {notice === undefined ? null : (
          <Notice>
            <Strong>{notice.title}.</Strong> {notice.text}
          </Notice>
        )}
        <Card aria-labelledby="gegevens-kop">
          <Heading id="gegevens-kop" level={2}>
            Naam en land
          </Heading>
          <RefereeForm
            action={submitReferee.bind(null, referee.id)}
            countries={countryChoices()}
            initial={{
              achternaam: referee.familyName,
              land: referee.country ?? '',
              tussenvoegsel: referee.familyNamePrefix ?? '',
              voornaam: referee.givenName ?? '',
            }}
            key={`${referee.id}-${gedaan ?? ''}`}
            name={referee.name}
          />
        </Card>
      </Page.Cell>
      <Page.Section area="side" aria-label="Schrijfwijzen en samenvoegen">
        <Card aria-labelledby="schrijfwijzen-kop">
          <Heading id="schrijfwijzen-kop" level={2}>
            Schrijfwijzen
          </Heading>
          <Text appearance="meta">Zo vindt de import deze scheidsrechter terug.</Text>
          <List role="list">
            {referee.spellings.map((spelling) => (
              <List.Item key={spelling}>{spelling}</List.Item>
            ))}
          </List>
        </Card>
        {others.length === 0 ? null : (
          <Card aria-labelledby="samenvoegen-kop">
            <Heading id="samenvoegen-kop" level={2}>
              Samenvoegen
            </Heading>
            <Text>
              Staat {referee.name} twee keer in de lijst? Kies de ander. Je leest eerst wat samenvoegen doet; er
              verandert niets voor je daar op de knop drukt.
            </Text>
            <Form action={refereeMergePagePath} method="get">
              <Field id="met" label={`Dezelfde scheidsrechter als ${referee.name}`}>
                <Select name="met">
                  {others.map((other) => (
                    <Select.Option key={other.id} value={String(other.id)}>
                      {`${other.name} (${plural(other.matches, 'wedstrijd', 'wedstrijden')})`}
                    </Select.Option>
                  ))}
                </Select>
              </Field>
              {/* The button sends this referee: the design system has no hidden field. */}
              <Button appearance="soft" name="scheidsrechter" type="submit" value={String(referee.id)}>
                Bekijk wat samenvoegen met {referee.name} doet
              </Button>
            </Form>
          </Card>
        )}
      </Page.Section>
    </Page.Main>
  )
}
