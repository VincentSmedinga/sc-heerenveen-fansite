import type { Metadata } from 'next'

import { describeEntryKickoff } from '@fansite/db/match-edits'
import { Button, Card, Field, Form, Heading, Input, Link, List, Notice, Page, Text } from '@fansite/design-system'
import { notFound } from 'next/navigation'
import { type ComponentProps, Fragment, type ReactNode } from 'react'

import { personPath } from '#src/app/beheer/personen/paths'
import { matchPath, opponentsPath } from '#src/app/beheer/wedstrijden/paths'
import { adminAreas } from '#src/beheer/areas'
import { compact } from '#src/beheer/density'
import { parseItemId, parseSearch, searchMaxLength } from '#src/beheer/items'
import { describeMinute } from '#src/beheer/live-report'
import {
  findOtherMatches,
  type FoundPerson,
  nobodyValue,
  type OpponentPlayerView,
  type OpponentScorerView,
  type OpponentScreen,
  readOpponentScreen,
  searchLimit,
  searchPersons,
} from '#src/beheer/opponent-choices'
import { describeDetails, profileLabels } from '#src/beheer/person-details'
import { nameValuesOf } from '#src/beheer/players'
import { requireRole } from '#src/beheer/require-role'
import { readSpellingOffers } from '#src/beheer/spelling-candidates'
import { getDatabase } from '#src/database'

import {
  submitChoice,
  submitLetImportChoose,
  submitLetImportChooseScorer,
  submitNewProfile,
  submitNewScorerProfile,
  submitScorerChoice,
} from './actions'
import { ChoiceForm } from './ChoiceForm'
import { NewProfileForm } from './NewProfileForm'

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

/** Whom the chooser is for, and what a choice for them does. */
type Target = {
  choose: ComponentProps<typeof ChoiceForm>['action']
  letImportChoose: () => Promise<void>
  /** Makes a new profile for the player (#2397). */
  makeProfile: ComponentProps<typeof NewProfileForm>['action']
  /** The name of the address parameter that opens the chooser. */
  parameter: 'doelpunt' | 'rij'
  player: OpponentPlayerView
  /** For which matches the choice counts. */
  scope: () => Promise<ReactNode>
}

const notices: Record<string, string> = {
  bewaard: 'De keuze is bewaard. Zij geldt in elke wedstrijd met deze naam bij deze club.',
  'bewaard-doelpunt': 'De keuze is bewaard. Zij geldt voor de doelpunten met deze naam in deze wedstrijd.',
  'bewaard-doelpunt-schrijfwijze':
    'De keuze en de schrijfwijze zijn bewaard. De keuze geldt voor de doelpunten met deze naam in deze wedstrijd, de schrijfwijze bij elke club.',
  'bewaard-schrijfwijze':
    'De keuze en de schrijfwijze zijn bewaard. De keuze geldt in elke wedstrijd met deze naam bij deze club, de schrijfwijze bij elke club.',
  import: 'De keuze is weg. De regels van de import beslissen weer.',
  weg: 'Deze speler of dit profiel bestaat niet meer. Er is niets veranderd.',
}

/** The groups of the list, in the order of the page: what still needs work comes first. */
const groups = [
  {
    action: 'Koppel',
    holds: (row: OpponentPlayerView) => !row.nobody && row.personId === null,
    id: 'nog-niet',
    title: 'Nog niet gekoppeld',
  },
  {
    action: 'Wijzig',
    holds: (row: OpponentPlayerView) => !row.nobody && row.personId !== null,
    id: 'gekoppeld',
    title: 'Gekoppeld',
  },
  { action: 'Wijzig', holds: (row: OpponentPlayerView) => row.nobody, id: 'geen-profiel', title: 'Geen profiel' },
]

// The opponent's players of one match and the person of each (#2356): the line-up, and the
// scorers who are in none (#2392). `rij` or `doelpunt` opens the chooser for one of them: a
// search with method GET, so the page works without JavaScript, and radio buttons to choose
// from. Everything in the address is input. The fragment `#resultaat` in the action of the
// search and after a save puts the focus on what happened.
export default async function OpponentsPage({ params, searchParams }: Props) {
  await requireRole('owner', 'editor')

  const id = parseItemId((await params).id)
  const { db } = getDatabase()
  const screen = id === undefined ? undefined : await readOpponentScreen(db, id)

  if (id === undefined || screen === undefined) {
    notFound()
  }

  const { doelpunt, gedaan, rij, zoek } = await searchParams
  const { match, rows, scorers } = screen
  const clubs = match.home ? `sc Heerenveen - ${match.opponent}` : `${match.opponent} - sc Heerenveen`
  const chosenRow = rows.find((row) => row.id === parseItemId(rij))
  const chosenScorer = scorers.find((scorer) => scorer.goalIds.includes(parseItemId(doelpunt) ?? 0))
  const notice = typeof gedaan === 'string' ? notices[gedaan] : undefined
  const search = parseSearch(zoek)
  const searched = typeof zoek === 'string'

  return (
    <Page.Main areas={adminAreas} className={compact}>
      <Page.Cell area="head">
        <Text>
          <Link href={matchPath(match.id)} icon="arrow-left">
            Terug naar de wedstrijd
          </Link>
        </Text>
        <Heading level={1}>Spelers van de tegenstander</Heading>
        <Text appearance="meta">
          {clubs} · {describeEntryKickoff(match)}
        </Text>
        <Text>Koppel de spelers van {match.opponent} aan hun profiel.</Text>
      </Page.Cell>
      <Page.Cell area="main">
        {notice === undefined ? null : (
          <Notice id="resultaat" tabIndex={-1}>
            {notice}
          </Notice>
        )}
        {chosenRow === undefined ? null : await renderChooser(match, rowTarget(match, chosenRow), search, searched)}
        {chosenScorer === undefined
          ? null
          : await renderChooser(match, scorerTarget(match, chosenScorer), search, searched)}
        {rows.length + scorers.length === 0 ? (
          <Text>Deze wedstrijd heeft geen spelers van de tegenstander.</Text>
        ) : null}
        {rows.length === 0 ? null : (
          <Card aria-labelledby="spelers-kop">
            <Heading id="spelers-kop" level={2}>
              Opstelling van {match.opponent}
            </Heading>
            {renderGroups(rows, (row, action) => renderPlayer(row, opponentsPath(match.id, { row: row.id }), action))}
          </Card>
        )}
        {scorers.length === 0 ? null : (
          <Card aria-labelledby="scorers-kop">
            <Heading id="scorers-kop" level={2}>
              Doelpuntenmakers van {match.opponent}
            </Heading>
            {renderGroups(scorers, (scorer, action) => (
              <>
                {renderPlayer(scorer, opponentsPath(match.id, { goal: scorer.id }), action)}
                {describeGoals(scorer) === '' ? null : (
                  <>
                    {' '}
                    <Text appearance="meta" as="span">
                      {describeGoals(scorer)}
                    </Text>
                  </>
                )}
              </>
            ))}
          </Card>
        )}
      </Page.Cell>
    </Page.Main>
  )
}

/** The goals of a scorer: the minutes we know, and whether one was an own goal. */
function describeGoals({ goals }: OpponentScorerView) {
  const minutes = goals.map(describeMinute).filter((minute) => minute !== '')
  const own = goals.filter((goal) => goal.ownGoal)
  const ownMinutes = own.map(describeMinute).filter((minute) => minute !== '')
  const note =
    own.length === 0
      ? undefined
      : own.length === goals.length || ownMinutes.length === 0
        ? 'eigen doelpunt'
        : `eigen doelpunt in ${ownMinutes.join(', ')}`

  return [...minutes, note].filter(Boolean).join(', ')
}

/** How the player is linked now, with what tells namesakes apart. */
function describeLink(row: OpponentPlayerView, persons: readonly FoundPerson[]) {
  if (row.nobody) {
    return 'De redactie koos: heeft geen profiel.'
  }
  if (row.personId === null) {
    return 'Nog niet gekoppeld.'
  }

  const person = persons.find(({ id }) => id === row.personId)
  const details = person === undefined ? '' : describePerson(person)

  return [`Nu gekoppeld aan het profiel van ${shownName(row)}.`, details].filter(Boolean).join(' ')
}

/** The other matches with a name of a line-up, where the choice applies too. */
function describeOthers(match: OpponentScreen['match'], others: Awaited<ReturnType<typeof findOtherMatches>>) {
  return others.length === 0 ? (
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
  )
}

/** What tells a person apart from a namesake, with the spelling the search found them by. */
function describePerson({ details, spelling }: FoundPerson) {
  return [spelling === undefined ? undefined : `Ook gespeld als ${spelling}.`, describeDetails(details)]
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
    ? `${total} profielen gevonden met “${search}”. Je ziet de eerste ${listed}: zoek op een langere naam.`
    : `${total} ${total === 1 ? 'profiel' : 'profielen'} gevonden met “${search}”.`
}

/** The search and the choice for one player. */
async function renderChooser(match: OpponentScreen['match'], target: Target, search: string, searched: boolean) {
  const { db } = getDatabase()
  const { player } = target
  const found = await searchPersons(db, search, player.personId)
  const scope = await target.scope()
  const listed = found.persons.filter((person) => person.id !== player.personId).length
  const labels = profileLabels(found.persons)
  const options = [
    ...found.persons.map((person, index) => ({
      hint: describePerson(person),
      label: labels[index]!,
      value: String(person.id),
    })),
    { hint: 'We koppelen deze naam dan niet.', label: 'Heeft geen profiel', value: nobodyValue },
  ]
  // Only what an editor chose is filled in: a rule's link is what they came to judge.
  const value = player.chosen ? (player.personId === null ? nobodyValue : String(player.personId)) : undefined
  const name = shownName(player)
  const offers = await readSpellingOffers(db, player.name, found.persons)
  const spellings = offers.map(({ others, personId }) => ({
    ...(others ? { hint: 'Ook een ander profiel heet zo: de import koppelt deze naam dan niet vanzelf.' } : {}),
    label: `Bewaar ‘${player.name}’ als schrijfwijze van ${labels[found.persons.findIndex((one) => one.id === personId)]}. Dat geldt bij elke club.`,
    value: String(personId),
  }))

  return (
    <Card aria-labelledby="kies-kop">
      <Heading id="kies-kop" level={2}>
        {name} koppelen
      </Heading>
      <Text>{describeLink(player, found.persons)}</Text>
      {player.personId === null ? null : (
        <Text>
          <Link
            href={personPath(player.personId, {
              back: opponentsPath(match.id, target.parameter === 'rij' ? { row: player.id } : { goal: player.id }),
            })}
          >
            Profiel van {name}
          </Link>
        </Text>
      )}
      {player.personId !== null && name.normalize() !== player.name.normalize() ? (
        <Text>De bron schrijft: {player.name}.</Text>
      ) : null}
      <Form action={`${opponentsPath(match.id)}#resultaat`} method="get">
        {/* The design system has no hidden field: the button sends the player. */}
        <Field hint="Een deel van de naam." id="zoek" label={`Zoek een profiel op naam voor ${name}`} required={false}>
          <Input autoCorrect="off" defaultValue={search} maxLength={searchMaxLength} name="zoek" type="search" />
        </Field>
        <Button name={target.parameter} type="submit" value={String(player.id)}>
          Zoek voor {name}
        </Button>
      </Form>
      {searched ? (
        <Notice id="resultaat" tabIndex={-1}>
          {describeSearch(search, found.total, listed)}
        </Notice>
      ) : null}
      {scope}
      <ChoiceForm
        action={target.choose}
        key={`${target.parameter}-${player.id}-${search}`}
        name={name}
        options={options}
        spellings={spellings}
        value={value}
      />
      <Heading appearance={4} level={3}>
        Nieuw profiel maken
      </Heading>
      <Text>Staat {name} er niet bij? Dan maak je een profiel en koppel je dat.</Text>
      <NewProfileForm
        action={target.makeProfile}
        initial={{ ...nameValuesOf({ name: player.name }, undefined), geboren: '' }}
        key={`nieuw-${target.parameter}-${player.id}`}
        name={name}
      />
      {player.chosen ? (
        <Form action={target.letImportChoose}>
          <Button appearance="soft" type="submit">
            Laat de import weer kiezen voor {name}
          </Button>
        </Form>
      ) : null}
    </Card>
  )
}

/** The groups of a card with what is left to do first; a group without players is not there. */
function renderGroups<Player extends OpponentPlayerView>(
  players: readonly Player[],
  render: (player: Player, action: string) => ReactNode,
) {
  return groups.map(({ action, holds, id, title }) => {
    const members = players.filter(holds)

    return members.length === 0 ? null : (
      <Fragment key={id}>
        <Heading appearance={4} level={3}>
          {title} ({members.length})
        </Heading>
        <List role="list">
          {members.map((player) => (
            <List.Item key={player.id}>{render(player, action)}</List.Item>
          ))}
        </List>
      </Fragment>
    )
  })
}

/** A player in the list: the name is the link to the choice. */
function renderPlayer(player: OpponentPlayerView, href: string, action: string) {
  return (
    <>
      <Link href={href}>
        <Text as="span" className="hf-visually-hidden">
          {`${action} `}
        </Text>
        {shownName(player)}
      </Link>
      {player.chosen && !player.nobody ? (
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

/** A row of the line-up, whose choice is for its name at the club. */
function rowTarget(match: OpponentScreen['match'], row: OpponentPlayerView): Target {
  return {
    choose: submitChoice.bind(null, match.id, row.id),
    letImportChoose: submitLetImportChoose.bind(null, match.id, row.id),
    makeProfile: submitNewProfile.bind(null, match.id, row.id),
    parameter: 'rij',
    player: row,
    scope: async () => describeOthers(match, await findOtherMatches(getDatabase().db, match, row.name)),
  }
}

/** A scorer who is in no line-up, whose choice is for their name in this match only. */
function scorerTarget(match: OpponentScreen['match'], scorer: OpponentScorerView): Target {
  return {
    choose: submitScorerChoice.bind(null, match.id, scorer.id),
    letImportChoose: submitLetImportChooseScorer.bind(null, match.id, scorer.id),
    makeProfile: submitNewScorerProfile.bind(null, match.id, scorer.id),
    parameter: 'doelpunt',
    player: scorer,
    scope: async () => <Text>De keuze geldt voor de doelpunten met deze naam in deze wedstrijd.</Text>,
  }
}

/** The name a player is shown with: that of their profile, or else that of the source. */
function shownName(player: OpponentPlayerView) {
  return player.personName || player.name
}
