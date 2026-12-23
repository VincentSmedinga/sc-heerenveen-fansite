import type { Metadata } from 'next'

import { readPersonSpellings } from '@fansite/db/person-spellings'
import { persons } from '@fansite/db/schema'
import { Button, Card, Form, Heading, Link, List, Notice, Page, Text } from '@fansite/design-system'
import { eq } from 'drizzle-orm'

import { personPath } from '#src/app/beheer/personen/paths'
import { submitKeepSpelling } from '#src/app/beheer/spelers/kwaliteit/actions'
import { adminAreas } from '#src/beheer/areas'
import { compact } from '#src/beheer/density'
import { parseItemId } from '#src/beheer/items'
import { describeDetails } from '#src/beheer/person-details'
import { personQualityPath, spellingQualityPath } from '#src/beheer/person-table'
import { requireRole } from '#src/beheer/require-role'
import { readSpellingCandidates, type SpellingCandidate } from '#src/beheer/spelling-candidates'
import { getDatabase } from '#src/database'

// Render on each request: who is logged in and what the database holds are not known when the
// site is built.
export const dynamic = 'force-dynamic'

const title = 'Schrijfwijzen om na te kijken'

export const metadata: Metadata = { robots: { follow: false, index: false }, title }

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

/**
 * The names of sources that are linked to a profile and are no name or spelling of it yet
 * (#2399), one click each to keep one: some links may be wrong, so none is kept by itself.
 */
export default async function SpellingsQualityPage({ searchParams }: Props) {
  await requireRole('owner', 'editor')

  const query = await searchParams
  const notice = await readNotice(query)
  const candidates = await readSpellingCandidates(getDatabase().db)

  return (
    <Page.Main areas={adminAreas} className={compact}>
      <Page.Cell area="head">
        <Text>
          <Link href={personQualityPath} icon="arrow-left">
            Personen
          </Link>
        </Text>
        <Heading level={1}>{title}</Heading>
        <Text>
          Deze namen uit opstellingen en doelpunten zijn aan een profiel gekoppeld, maar zijn er nog geen naam of
          schrijfwijze van. Een schrijfwijze geldt bij elke club. Klopt een koppeling niet, bewaar de naam dan niet.
        </Text>
      </Page.Cell>
      <Page.Cell area="main">
        {notice === undefined ? null : (
          <Notice id="resultaat" tabIndex={-1}>
            {notice}
          </Notice>
        )}
        {candidates.length === 0 ? (
          <Text>Er zijn geen schrijfwijzen om na te kijken.</Text>
        ) : (
          <Card aria-labelledby="namen-kop">
            <Heading id="namen-kop" level={2}>
              Na te kijken ({candidates.length})
            </Heading>
            <List role="list">{candidates.map(renderCandidate)}</List>
          </Card>
        )}
      </Page.Cell>
    </Page.Main>
  )
}

/** What the last button did. The words in the address are only looked up, never shown. */
async function readNotice({ fout, profiel, schrijfwijze }: Record<string, string | string[] | undefined>) {
  if (fout === 'niet-bewaard') {
    return 'Er is niets veranderd: het profiel heeft de naam al, of bestaat niet meer.'
  }

  const id = parseItemId(profiel)

  if (id === undefined || typeof schrijfwijze !== 'string') {
    return undefined
  }

  const { db } = getDatabase()
  const [person] = await db.select({ name: persons.name }).from(persons).where(eq(persons.id, id))
  const kept = (await readPersonSpellings(db, id)).find((spelling) => spelling.key === schrijfwijze)

  return person === undefined || kept === undefined
    ? undefined
    : `‘${kept.name}’ staat nu bij de schrijfwijzen van ${person.name}.`
}

/** One name with its profile and clubs, and the button that keeps it. */
function renderCandidate(candidate: SpellingCandidate) {
  const { clubs, details, name, others, personId, personLabel } = candidate

  return (
    <List.Item key={`${personId}-${name}`}>
      <Text>
        ‘{name}’ is gekoppeld aan <Link href={personPath(personId, { back: spellingQualityPath })}>{personLabel}</Link>.{' '}
        {describeDetails(details)}
      </Text>
      <Text appearance="meta">Bij: {clubs.join(', ')}</Text>
      {others ? <Text>Ook een ander profiel heet zo: de import koppelt deze naam dan niet vanzelf.</Text> : null}
      <Form action={submitKeepSpelling.bind(null, personId, name)}>
        <Button appearance="soft" type="submit">
          Bewaar ‘{name}’ als schrijfwijze van {personLabel}
        </Button>
      </Form>
    </List.Item>
  )
}
