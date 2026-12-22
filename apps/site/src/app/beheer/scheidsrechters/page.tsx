import type { Metadata } from 'next'

import {
  Button,
  Card,
  DataTable,
  Field,
  Filter,
  Form,
  Heading,
  Input,
  Notice,
  Page,
  Text,
} from '@fansite/design-system'

import { toolbarAreas } from '#src/beheer/areas'
import { regionName } from '#src/beheer/countries'
import { compact } from '#src/beheer/density'
import { parseSearch, searchMaxLength } from '#src/beheer/items'
import { listAdminReferees, searchReferees, sortName } from '#src/beheer/referees'
import { requireRole } from '#src/beheer/require-role'
import { getDatabase } from '#src/database'

import { refereeListPath, refereePath, refereesPath } from './paths'

// Render on each request: the referees change with every import.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { robots: { follow: false, index: false }, title: 'Scheidsrechters' }

type SearchParams = Record<string, string | string[] | undefined>

const notices: Record<string, string> = {
  weg: 'Deze scheidsrechter bestaat niet. Er is niets veranderd. Kies hieronder een scheidsrechter.',
}

// Every referee by family name, with the country and the number of matches. The search is a
// form with method GET, so the page works without JavaScript. A missing country is said in
// words.
export default async function RefereesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireRole('owner', 'editor')

  const { fout, q: rawSearch, tonen } = await searchParams
  const search = parseSearch(rawSearch)
  const show = tonen === 'zonder-land' ? 'zonder-land' : undefined
  const found = searchReferees(await listAdminReferees(getDatabase().db), search)
  const withoutCountry = found.filter((referee) => referee.country === null)
  const shown = show === undefined ? found : withoutCountry
  const notice = typeof fout === 'string' ? notices[fout] : undefined

  return (
    <Page.Main areas={toolbarAreas} className={compact}>
      <Page.Cell area="head">
        <Heading level={1}>Scheidsrechters</Heading>
        <Text appearance="intro">
          Kies een scheidsrechter om de naam of het land te verbeteren, of om twee dezelfde samen te voegen.
        </Text>
      </Page.Cell>
      <Page.Toolbar>
        <Form action={refereesPath} method="get">
          <Field hint="Een deel van de naam." id="zoek" label="Zoeken" required={false}>
            <Input autoCorrect="off" defaultValue={search} maxLength={searchMaxLength} name="q" type="search" />
          </Field>
          {/* The button sends the filter: the design system has no hidden field. */}
          <Button name={show === undefined ? undefined : 'tonen'} type="submit" value={show}>
            Zoeken
          </Button>
        </Form>
      </Page.Toolbar>
      <Page.Cell area="main">
        {notice === undefined ? null : <Notice>{notice}</Notice>}
        <Card aria-labelledby="scheidsrechters-kop">
          <Heading className="hf-visually-hidden" id="scheidsrechters-kop" level={2}>
            Scheidsrechters
          </Heading>
          <Filter
            items={[
              {
                current: show === undefined,
                href: refereeListPath(undefined, search),
                label: `Alles (${found.length})`,
              },
              {
                current: show !== undefined,
                href: refereeListPath('zonder-land', search),
                label: `Zonder land (${withoutCountry.length})`,
              },
            ]}
            label="Scheidsrechters filteren"
          />
          {shown.length === 0 ? (
            <Text>
              {search === ''
                ? show === undefined
                  ? 'Er zijn nog geen scheidsrechters.'
                  : 'Elke scheidsrechter heeft een land.'
                : `Geen scheidsrechter gevonden met “${search}”${show === undefined ? '' : ' en zonder land'}.`}
            </Text>
          ) : (
            <DataTable
              appearance="text"
              caption="Scheidsrechters op achternaam, met hun land en aantal wedstrijden"
              columns={['Scheidsrechter', 'Land', { name: 'Wedstrijden', numeric: true }]}
              rows={shown.map((referee) => {
                const country = referee.country === null ? 'Onbekend' : regionName(referee.country)

                return {
                  cells: [country, referee.matches],
                  header: referee.name,
                  href: refereePath(referee.id),
                  sortHeader: sortName(referee),
                }
              })}
            />
          )}
        </Card>
      </Page.Cell>
    </Page.Main>
  )
}
