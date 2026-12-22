import type { Metadata } from 'next'

import { describeEntryKickoff } from '@fansite/db/match-edits'
import { Button, Card, Field, Form, Heading, Input, Link, List, Notice, Page, Text } from '@fansite/design-system'
import { notFound } from 'next/navigation'
import { Fragment } from 'react'

import { opponentsPath, reportPath } from '#src/app/beheer/wedstrijden/paths'
import { adminAreas } from '#src/beheer/areas'
import { compact } from '#src/beheer/density'
import { parseItemId, parseSearch, searchMaxLength } from '#src/beheer/items'
import {
  findOtherMatches,
  type FoundPerson,
  nobodyValue,
  type OpponentRowView,
  type OpponentScreen,
  readOpponentScreen,
  searchLimit,
  searchPersons,
} from '#src/beheer/opponent-choices'
import { requireRole } from '#src/beheer/require-role'
import { getDatabase } from '#src/database'

import { submitChoice, submitLetImportChoose } from './actions'
import { ChoiceForm } from './ChoiceForm'

// Render on each request: the choices and the line-ups change with every save and import.
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  robots: { follow: false, index: false },
  title: 'Spelers van de tegenstander',
}

type Props = {
  params: Promise<{ id: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

const notices: Record<string, string> = {
  bewaard: 'De keuze is bewaard. Zij geldt in elke wedstrijd met deze naam bij deze club.',
  import: 'De keuze is weg. De regels van de import beslissen weer.',
  weg: 'Deze speler, of wie je koos, bestaat niet meer. Er is niets veranderd.',
}

/** The groups of the list, in the order of the page: what still needs work comes first. */
const groups = [
  {
    action: 'Koppel',
    holds: (row: OpponentRowView) => !row.nobody && row.personId === null,
    id: 'nog-niet',
    title: 'Nog niet gekoppeld',
  },
  {
    action: 'Wijzig',
    holds: (row: OpponentRowView) => !row.nobody && row.personId !== null,
    id: 'gekoppeld',
    title: 'Gekoppeld',
  },
  { action: 'Wijzig', holds: (row: OpponentRowView) => row.nobody, id: 'niet-gekend', title: 'Kennen we niet' },
]

// The opponent's players of one report and the person of each (#2356). `rij` opens the chooser
// for one of them: a search with method GET, so the page works without JavaScript, and radio
// buttons to choose from. Everything in the address is input. The fragment `#resultaat` in the
// action of the search and after a save puts the focus on what happened.
export default async function OpponentsPage({ params, searchParams }: Props) {
  await requireRole('owner', 'editor')

  const id = parseItemId((await params).id)
  const { db } = getDatabase()
  const screen = id === undefined ? undefined : await readOpponentScreen(db, id)

  if (id === undefined || screen === undefined) {
    notFound()
  }

  const { gedaan, rij, zoek } = await searchParams
  const { match, rows } = screen
  const clubs = match.home ? `sc Heerenveen - ${match.opponent}` : `${match.opponent} - sc Heerenveen`
  const chosenRow = rows.find((row) => row.id === parseItemId(rij))
  const notice = typeof gedaan === 'string' ? notices[gedaan] : undefined

  return (
    <Page.Main areas={adminAreas} className={compact}>
      <Page.Cell area="head">
        <Text>
          <Link href={reportPath(match.id)} icon="arrow-left">
            Terug naar het verslag
          </Link>
        </Text>
        <Heading level={1}>Spelers van de tegenstander</Heading>
        <Text appearance="meta">
          {clubs} · {describeEntryKickoff(match)}
        </Text>
        <Text>
          Koppel de spelers van {match.opponent} aan iemand die we al kennen, bijvoorbeeld van een andere club.
        </Text>
      </Page.Cell>
      <Page.Cell area="main">
        {notice === undefined ? null : (
          <Notice id="resultaat" tabIndex={-1}>
            {notice}
          </Notice>
        )}
        {chosenRow === undefined
          ? null
          : await renderChooser(match, chosenRow, parseSearch(zoek), typeof zoek === 'string')}
        <Card aria-labelledby="spelers-kop">
          <Heading id="spelers-kop" level={2}>
            Opstelling van {match.opponent}
          </Heading>
          {rows.length === 0 ? (
            <Text>Dit verslag heeft geen spelers van de tegenstander.</Text>
          ) : (
            groups.map(({ action, holds, id: groupId, title }) => {
              const members = rows.filter(holds)

              return members.length === 0 ? null : (
                <Fragment key={groupId}>
                  <Heading appearance={4} level={3}>
                    {title} ({members.length})
                  </Heading>
                  <List role="list">
                    {members.map((row) => (
                      <List.Item key={row.id}>{renderRow(match.id, row, action)}</List.Item>
                    ))}
                  </List>
                </Fragment>
              )
            })
          )}
        </Card>
      </Page.Cell>
    </Page.Main>
  )
}

/** How the player is linked now, with what tells the person apart. */
function describeLink(row: OpponentRowView, persons: readonly FoundPerson[]) {
  if (row.nobody) {
    return 'De redactie koos: niemand die we kennen.'
  }
  if (row.personId === null) {
    return 'Nog niet gekoppeld.'
  }

  const person = persons.find(({ id }) => id === row.personId)
  const details = person === undefined ? '' : describePerson(person)

  return [`Nu gekoppeld aan ${row.personName ?? 'iemand zonder naam'}.`, details].filter(Boolean).join(' ')
}

/** What tells a person apart from a namesake. */
function describePerson({ birthDate, clubs, seasons }: FoundPerson) {
  return [
    birthDate === null ? undefined : `Geboren ${birthDate}.`,
    // A club such as N.E.C. ends in a full stop of its own.
    clubs.length === 0 ? undefined : `Tegen ons voor ${clubs.join(', ').replace(/\.$/, '')}.`,
    seasons.length === 0 ? undefined : `Bij sc Heerenveen in ${seasons.join(', ')}.`,
  ]
    .filter((part) => part !== undefined)
    .join(' ')
}

/** What a search found, in words. */
function describeSearch(search: string, total: number, listed: number) {
  if (search === '') {
    return 'Vul een naam in om te zoeken.'
  }
  if (total === 0) {
    return `Niemand gevonden met “${search}”.`
  }

  return total > searchLimit
    ? `${total} resultaten gevonden met “${search}”. Je ziet de eerste ${listed}: zoek op een langere naam.`
    : `${total} ${total === 1 ? 'resultaat' : 'resultaten'} gevonden met “${search}”.`
}

/** The search, the other matches and the choice for one player. */
async function renderChooser(match: OpponentScreen['match'], row: OpponentRowView, search: string, searched: boolean) {
  const { db } = getDatabase()
  const found = await searchPersons(db, search, row.personId)
  const others = await findOtherMatches(db, match, row.name)
  const listed = found.persons.filter((person) => person.id !== row.personId).length
  const options = [
    ...found.persons.map((person) => ({
      hint: describePerson(person),
      label: person.name,
      value: String(person.id),
    })),
    { hint: 'We koppelen deze naam dan aan niemand.', label: 'Niemand die we kennen', value: nobodyValue },
  ]
  // Only what an editor chose is filled in: a rule's link is what they came to judge.
  const value = row.chosen ? (row.personId === null ? nobodyValue : String(row.personId)) : undefined

  return (
    <Card aria-labelledby="kies-kop">
      <Heading id="kies-kop" level={2}>
        {row.name} koppelen
      </Heading>
      <Text>{describeLink(row, found.persons)}</Text>
      <Form action={`${opponentsPath(match.id)}#resultaat`} method="get">
        {/* The design system has no hidden field: the button sends the row. */}
        <Field hint="Een deel van de naam." id="zoek" label={`Zoek iemand op naam voor ${row.name}`} required={false}>
          <Input autoCorrect="off" defaultValue={search} maxLength={searchMaxLength} name="zoek" type="search" />
        </Field>
        <Button name="rij" type="submit" value={String(row.id)}>
          Zoek voor {row.name}
        </Button>
      </Form>
      {searched ? (
        <Notice id="resultaat" tabIndex={-1}>
          {describeSearch(search, found.total, listed)}
        </Notice>
      ) : null}
      {others.length === 0 ? (
        <Text>Geen andere wedstrijd tegen {match.opponent} heeft een speler met deze naam.</Text>
      ) : (
        <>
          <Text>De keuze geldt ook in deze wedstrijden met dezelfde naam bij {match.opponent}:</Text>
          <List role="list">
            {others.map((other) => (
              <List.Item key={other.id}>
                {describeEntryKickoff(other)}, {other.competition}
              </List.Item>
            ))}
          </List>
        </>
      )}
      <ChoiceForm
        action={submitChoice.bind(null, match.id, row.id)}
        key={`${row.id}-${search}`}
        name={row.name}
        options={options}
        value={value}
      />
      {row.chosen ? (
        <Form action={submitLetImportChoose.bind(null, match.id, row.id)}>
          <Button appearance="soft" type="submit">
            Laat de import weer kiezen voor {row.name}
          </Button>
        </Form>
      ) : null}
    </Card>
  )
}

/**
 * A player in the list: the name of the line-up is the link to the choice. The name of who is
 * linked follows only when the visitor reads another one.
 */
function renderRow(matchId: number, row: OpponentRowView, action: string) {
  const linked = !row.nobody && row.personId !== null
  const other = linked && row.personName?.normalize() !== row.name.normalize()

  return (
    <>
      <Link href={opponentsPath(matchId, { row: row.id })}>
        <Text as="span" className="hf-visually-hidden">
          {`${action} `}
        </Text>
        {row.name}
      </Link>
      {other ? (
        <>
          {' '}
          <Text aria-hidden="true" as="span">
            →
          </Text>
          <Text as="span" className="hf-visually-hidden">
            gekoppeld aan
          </Text>{' '}
          {row.personName ?? 'iemand zonder naam'}
        </>
      ) : null}
      {linked && row.chosen ? (
        <>
          {' '}
          <Text appearance="meta" as="span">
            door de redactie
          </Text>
        </>
      ) : null}
    </>
  )
}
