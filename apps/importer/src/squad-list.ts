// The command that puts players in or takes them out of the squad of a season, from a list that
// is not in the repository (`squad-list-file.ts`): `pnpm run import:squad-list`, and on the
// host `import.mjs --squad-list`. It is the way to apply the rule for a squad (issue 3039) to
// older seasons, where Beheer would take too many clicks.
//
// Without `--yes` it only says what it would do. It changes nothing when a name in the list
// doesn't fit exactly one player: it says which it may mean. It leaves alone who the editors
// took out or put back themselves. A second run changes nothing. Its lines give counts only,
// because the log of the host may be public; `--names` adds the names, for a run on your own
// computer or over SSH.
//
// A player it puts in is a player of the editors (source `redactie`), so the import of the
// current season leaves them in the squad. It takes a player out as the button "Uit de
// selectie halen" does: the row stays with `in_squad` off and `removed_by_editors` on, so no
// import puts them back (issue 3041), and who played or scored that season stays in. Each
// change has a line in the log of the admin, without an account.
import type { Database } from '@fansite/db/client'
import type { Person, Player, PlayerPosition } from '@fansite/db/schema'

import { listLoggedActions, recordAction } from '@fansite/db/audit-log'
import { lockNameFor, withLock } from '@fansite/db/lock'
import { updatePlayerAddresses } from '@fansite/db/person-slugs'
import { readSpelledPersons } from '@fansite/db/person-spellings'
import { findOrAddEditorsPerson, setEditorsPersonFacts } from '@fansite/db/persons'
import { readPlayerUsage } from '@fansite/db/player-usage'
import { persons, playerNameMaxLength, players } from '@fansite/db/schema'
import { type NamedPlayer, readNamedPlayers } from '@fansite/db/shown-name'
import { storeCompleteness } from '@fansite/db/store-completeness'
import { nameKey } from '@fansite/shared/player-name'
import { asc, eq } from 'drizzle-orm'

import type { SquadList, SquadListSeason } from './squad-list-file.ts'

import { connect } from './connect.ts'
import { editDistance } from './old-site-name-clusters.ts'
import { fitsColumns, manualNames, nameOfTitle, personNameOf } from './person-name.ts'
import { personNames } from './person-names.ts'
import { PrivateListError } from './private-list.ts'
import { searchTerm } from './read-squad.ts'
import { readSquadList, squadListFolderOf } from './squad-list-file.ts'
import { describeError, printable } from './text.ts'

/** What the command says when it gets a wrong argument. */
export const squadListUsage = 'Usage: pnpm --filter @fansite/importer import:squad-list [--yes] [--names]'

export type SquadListOptions = {
  clock?: () => Date
  /** The environment, for `SQUAD_LIST_FOLDER`. */
  env?: Record<string, string | undefined>
  /** Names the players in the lines. */
  names?: boolean
  /** Where the lines go. */
  write?: (line: string) => void
  /** Really does it. Without it the command only says what it would do. */
  yes?: boolean
}

/** How many names a suggestion gives at most, and how far a name may be to be one. */
const mostSuggestions = 3
const furthestSuggestion = 3

const detailsHint = 'Run it with --names on your own computer or over SSH to see which.'

type Change =
  | { kind: 'add'; name: string; person: Known | NewPerson; season: string }
  | { kind: 'remove' | 'return'; name: string; row: NamedPlayer; season: string }

type Fault = { name: string; reason: string; season: string; suggestions: string[] }

/** A person, as the command knows them. */
type Known = Pick<Person, 'country' | 'familyName' | 'familyNamePrefix' | 'id' | 'line' | 'name' | 'wikipediaPage'>

/** A player the list names and the command leaves as they are, with the reason. */
type Left = { kind: 'editors' | 'played' | 'unchanged'; name: string; season: string }

/** A person the list makes: one for a name, also when two seasons have it. */
type NewPerson = { country: null | string; id: null | number; name: string; position: null | PlayerPosition }

type Plan = {
  changes: Change[]
  faults: Fault[]
  /** Names marked new that we know already, so no person is made. */
  knownNew: { name: string; season: string }[]
  left: Left[]
}

const isNew = (person: Known | NewPerson): person is NewPerson => 'position' in person

/** The name of a person, or of the title of their article while that was not read. */
const nameOfPerson = (person: Pick<Person, 'name' | 'wikipediaPage'>) =>
  person.name !== null && person.name !== '' ? person.name : nameOfTitle(person.wikipediaPage ?? '')

type SeasonKnowledge = {
  byId: ReadonlyMap<number, Known>
  made: Map<string, NewPerson>
  people: readonly Known[]
  personsOf: (name: string) => number[]
  rows: readonly NamedPlayer[]
}

/**
 * The command. Returns the exit code: 0, or 1 when the list can't be read, a name does not fit,
 * the lock of the import is held or the database fails.
 */
export async function runSquadList(
  databaseUrl: string,
  {
    clock = () => new Date(),
    env = process.env,
    names = false,
    write = console.log,
    yes = false,
  }: SquadListOptions = {},
): Promise<number> {
  let list: SquadList

  try {
    list = await readSquadList(squadListFolderOf(env))
  } catch (error) {
    if (!(error instanceof PrivateListError)) {
      throw error
    }

    write(`Stopped, nothing was changed. ${error.message}.`)
    if (names) {
      error.details.forEach((line) => write(line))
    } else if (error.details.length > 0) {
      write(detailsHint)
    }

    return 1
  }

  const { close, db, pool } = connect(databaseUrl)
  const seasons = list.seasons.map((one) => one.season)

  try {
    const run = await withLock(pool, lockNameFor(databaseUrl, 'import'), 0, async () => {
      const now = clock()
      const plan = await db.transaction(async (transaction) => {
        const found = await planSquadList(transaction, list)

        if (yes && found.faults.length === 0) {
          await applyPlan(transaction, found.changes, now)
        }

        return found
      })

      if (plan.faults.length > 0) {
        describeFaults(plan.faults, names).forEach((line) => write(line))

        return 1
      }

      describePlan(plan, seasons, yes, names).forEach((line) => write(line))

      if (!yes) {
        write('Nothing was changed. Run it with --yes to make the changes.')

        return 0
      }

      // Every season of the list, so a run that stopped halfway is made good by the next one.
      for (const season of seasons) {
        await storeCompleteness(db, season, undefined, now)
      }
      await updatePlayerAddresses(db)

      return 0
    })

    if (!run.ran) {
      write('An import is still running on this database, so this command does nothing. Try again in a few minutes.')

      return 1
    }

    return run.result
  } catch (error) {
    // The message of a database error can quote a name.
    write(`Stopped by an error.${names ? ` ${describeError(error)}` : ` ${detailsHint}`}`)

    return 1
  } finally {
    await close()
  }
}

/** Makes the changes of the plan, with a line in the log of the admin for each. */
async function applyPlan(db: Pick<Database, 'insert' | 'select' | 'update'>, changes: readonly Change[], now: Date) {
  for (const change of changes) {
    const { name, season } = change
    let id: number

    if (change.kind === 'add') {
      id = await insertPlayer(db, change)
    } else {
      id = change.row.id
      const values: Partial<Player> =
        change.kind === 'remove'
          ? { inSquad: false, leftSquadAt: now, removedByEditors: true }
          : { inSquad: true, leftSquadAt: null, removedByEditors: false, source: 'redactie' }

      await db.update(players).set(values).where(eq(players.id, id))
    }

    const action = { add: 'player.add', remove: 'player.remove', return: 'player.edit' } as const
    const what = { add: 'Toegevoegd', remove: 'Uit de selectie gehaald', return: 'Weer in de selectie gezet' }

    await recordAction(
      db,
      {
        action: action[change.kind],
        detail: `${what[change.kind]} uit de lijst: ${name}, ${season}`,
        itemId: id,
        userId: null,
      },
      now,
    )
  }
}

/**
 * Whether the editors took this player out of the squad or put them in it themselves: by the
 * log of the admin, or by the mark that keeps the import from putting a player back, when the
 * command did not set it itself. A merge of persons keeps that mark and not the lines.
 */
async function chosenByEditors(
  db: Pick<Database, 'select'>,
  { id, removedByEditors }: Pick<Player, 'id' | 'removedByEditors'>,
): Promise<boolean> {
  const logged = await listLoggedActions(db, [id], ['player.add', 'player.edit', 'player.remove'])
  const byEditors = logged.some(
    (line) =>
      line.userId !== null &&
      // `restorePlayer` of the admin has no action of its own.
      (line.action !== 'player.edit' || line.detail?.startsWith('Weer in de selectie gezet:') === true),
  )

  return (
    byEditors || (removedByEditors && !logged.some((line) => line.action === 'player.remove' && line.userId === null))
  )
}

/** The lines about the names that don't fit. */
function describeFaults(faults: readonly Fault[], names: boolean): string[] {
  const head = `Stopped, nothing was changed. ${faults.length} ${faults.length === 1 ? 'name does' : 'names do'} not fit.`

  if (!names) {
    return [`${head} ${detailsHint}`]
  }

  return [
    head,
    ...faults.map(
      ({ name, reason, season, suggestions }) =>
        `${printable(name)} (${season}) ${reason}` +
        (suggestions.length === 0 ? '' : `; do you mean ${suggestions.map(printable).join(' or ')}?`),
    ),
  ]
}

/** The lines about a plan: counts for each season, and with `names` who. */
function describePlan({ changes, knownNew, left }: Plan, seasons: readonly string[], yes: boolean, names: boolean) {
  const lines: string[] = []

  for (const season of seasons) {
    const head = `Squad list ${season}`
    const ofKind = <Kind extends Change['kind']>(kind: Kind) =>
      changes.filter((change) => change.season === season && change.kind === kind)
    const kept = (kind: Left['kind']) => left.filter((one) => one.season === season && one.kind === kind)
    const added = ofKind('add')
    const created = added.filter((change) => isNew((change as Extract<Change, { kind: 'add' }>).person))
    const groups: [string, { name: string }[]][] = [
      [yes ? 'added' : 'to add', added],
      ['of them with a new person', created],
      [yes ? 'back in the squad' : 'to put back', ofKind('return')],
      [yes ? 'taken out' : 'to take out', ofKind('remove')],
      ['stay because they played or scored', kept('played')],
      ['left as the editors chose', kept('editors')],
      ['already as listed', kept('unchanged')],
      ['marked new but known already', knownNew.filter((one) => one.season === season)],
    ]

    lines.push(`${head}: ${groups.map(([what, found]) => `${found.length} ${what}`).join(', ')}`)

    if (names) {
      for (const [what, found] of groups) {
        lines.push(...found.map((one) => `${head}: ${what}: ${printable(one.name)}`))
      }
    }
  }

  return lines
}

/** A new row of `players`, and first the person when the list makes one. */
async function insertPlayer(
  db: Pick<Database, 'insert' | 'select' | 'update'>,
  { name, person, season }: Extract<Change, { kind: 'add' }>,
): Promise<number> {
  let values: Pick<Player, 'country' | 'personId' | 'position' | 'searchTerm' | 'wikipediaPage'>

  if (isNew(person)) {
    if (person.id === null) {
      const parts = personNameOf(person.name, null, manualNames(personNames))
      const { id } = await findOrAddEditorsPerson(db, { name: parts, page: null })

      await setEditorsPersonFacts(db, id, {
        ...(person.country === null ? {} : { country: person.country }),
        ...(person.position === null ? {} : { line: person.position }),
      })
      person.id = id
    }
    values = {
      country: person.country,
      personId: person.id,
      position: person.position,
      searchTerm: searchTerm(name),
      wikipediaPage: null,
    }
  } else {
    values = {
      country: person.country,
      personId: person.id,
      position: person.line,
      searchTerm:
        person.familyName === null
          ? searchTerm(name)
          : [person.familyNamePrefix, person.familyName].filter(Boolean).join(' '),
      wikipediaPage: person.wikipediaPage,
    }
  }

  const [{ insertId }] = await db.insert(players).values({
    ...values,
    editorsFields: values.wikipediaPage === null ? [] : ['wikipedia_page'],
    season,
    source: 'redactie',
    sourceName: name,
  })

  return insertId
}

/** The part of the plan of one season. */
async function planSeason(
  db: Pick<Database, 'select'>,
  plan: Plan,
  { add, remove, season }: SquadListSeason,
  { byId, made, people, personsOf, rows }: SeasonKnowledge,
) {
  // Rows and persons the list already used in this season, so no player is listed twice.
  const used = new Set<string>()
  const fault = (name: string, reason: string, suggestions: string[] = []) =>
    plan.faults.push({ name, reason, season, suggestions })
  const once = (name: string, key: string) => {
    if (used.has(key)) {
      fault(name, 'is the same player as another name in the list')

      return false
    }
    used.add(key)

    return true
  }
  const rowsFor = (name: string) => {
    const key = nameKey(name)
    const ids = new Set(personsOf(name))

    return rows.filter(
      (row) =>
        nameKey(row.name) === key ||
        nameKey(row.sourceName) === key ||
        (row.personId !== null && ids.has(row.personId)),
    )
  }

  for (const name of remove) {
    const found = rowsFor(name)
    const [row] = found

    if (row === undefined) {
      fault(
        name,
        'is not a player of the season',
        suggest(
          name,
          rows.map((one) => one.name),
        ),
      )
    } else if (found.length > 1) {
      fault(
        name,
        'fits more than one player of the season',
        found.map((one) => one.name),
      )
    } else if (once(name, `row ${row.id}`)) {
      if (!row.inSquad) {
        plan.left.push({ kind: 'unchanged', name: row.name, season })
      } else if (await chosenByEditors(db, row)) {
        plan.left.push({ kind: 'editors', name: row.name, season })
      } else {
        const { appearances, goals } = await readPlayerUsage(db, row.id)

        if (appearances > 0 || goals > 0) {
          plan.left.push({ kind: 'played', name: row.name, season })
        } else {
          plan.changes.push({ kind: 'remove', name: row.name, row, season })
        }
      }
    }
  }

  for (const entry of add) {
    const { name } = entry
    const found = rowsFor(name)
    const [row] = found

    if (found.length > 1) {
      fault(
        name,
        'fits more than one player of the season',
        found.map((one) => one.name),
      )

      continue
    }
    if (row !== undefined) {
      if (!once(name, `row ${row.id}`)) {
        continue
      }
      if (row.inSquad) {
        plan.left.push({ kind: 'unchanged', name: row.name, season })
      } else if (await chosenByEditors(db, row)) {
        plan.left.push({ kind: 'editors', name: row.name, season })
      } else {
        plan.changes.push({ kind: 'return', name: row.name, row, season })
      }

      continue
    }

    const ids = personsOf(name)
    let person: Known | NewPerson

    if (ids.length > 1) {
      fault(name, 'fits more than one person we know')

      continue
    }

    const known = ids[0] === undefined ? undefined : byId.get(ids[0])

    if (known !== undefined) {
      if (entry.new === true) {
        plan.knownNew.push({ name, season })
      }
      person = known
    } else if (entry.new === true) {
      const parts = personNameOf(name, null, manualNames(personNames))

      if (!fitsColumns(parts)) {
        fault(name, 'is too long for a person')

        continue
      }

      person = made.get(nameKey(name)) ?? {
        country: entry.country ?? null,
        id: null,
        name,
        position: entry.position ?? null,
      }
      made.set(nameKey(name), person)
    } else {
      fault(name, 'is nobody we know, and not marked new', suggest(name, people.map(nameOfPerson)))

      continue
    }

    const shown = isNew(person) ? person.name : nameOfPerson(person)
    const page = isNew(person) ? null : person.wikipediaPage

    if (shown === '' || [...shown].length > playerNameMaxLength) {
      fault(name, 'has a name that is too long for a player')
    } else if (
      rows.some((one) => nameKey(one.sourceName) === nameKey(shown) || (page !== null && one.wikipediaPage === page))
    ) {
      fault(name, 'would get the name or the page of another player of the season')
    } else if (once(name, isNew(person) ? `new ${nameKey(person.name)}` : `person ${person.id}`)) {
      plan.changes.push({ kind: 'add', name: shown, person, season })
    }
  }
}

/** Works out what the list asks for. It only reads. */
async function planSquadList(db: Pick<Database, 'select'>, list: SquadList): Promise<Plan> {
  const plan: Plan = { changes: [], faults: [], knownNew: [], left: [] }
  const people: Known[] = await db
    .select({
      country: persons.country,
      familyName: persons.familyName,
      familyNamePrefix: persons.familyNamePrefix,
      id: persons.id,
      line: persons.line,
      name: persons.name,
      wikipediaPage: persons.wikipediaPage,
    })
    .from(persons)
    .orderBy(asc(persons.id))
  const byKey = new Map<string, Set<number>>()
  const byId = new Map(people.map((person) => [person.id, person]))
  const spelled = await readSpelledPersons(db)
  const made = new Map<string, NewPerson>()

  for (const person of people) {
    const key = nameKey(nameOfPerson(person))

    byKey.set(key, (byKey.get(key) ?? new Set()).add(person.id))
  }

  const personsOf = (name: string) => [
    ...new Set([...(byKey.get(nameKey(name)) ?? []), ...(spelled.get(nameKey(name)) ?? [])]),
  ]

  for (const season of list.seasons) {
    const rows = await readNamedPlayers(db, eq(players.season, season.season))
    await planSeason(db, plan, season, { byId, made, people, personsOf, rows })
  }

  return plan
}

/** The names closest to one that fits nobody, the closest first. */
function suggest(name: string, among: readonly string[]): string[] {
  const key = nameKey(name)
  const surname = key.split(' ').at(-1)

  return [...new Set(among)]
    .map((other) => {
      const otherKey = nameKey(other)
      const distance = editDistance(key, otherKey)

      return { distance, fits: distance <= furthestSuggestion || otherKey.split(' ').at(-1) === surname, other }
    })
    .filter((one) => one.fits)
    .sort((a, b) => a.distance - b.distance || a.other.localeCompare(b.other, 'nl'))
    .slice(0, mostSuggestions)
    .map((one) => one.other)
}
