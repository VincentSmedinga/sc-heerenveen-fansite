// The command that stores the staff of seasons from a list that is not in the repository
// (`staff-list-file.ts`): `pnpm run import:staff-list`, and on the host
// `import.mjs --staff-list`.
//
// Without `--yes` it only says what it would do. With it, the staff of every season in the
// list becomes the list: it adds, renames and removes the lines of the list itself (source
// `jubileumboek`), in one transaction. A season that is not in the list stays as it is, and so
// does every line of the editors (source `redactie`), also one they removed: see the comment
// at `seasonStaff` in the schema. A second run changes nothing. A head coach in the list is
// not stored, because the head coaches come from the periods in `staff`; the command counts
// them, and those we don't know as head coach of that season. Its lines give counts only,
// because the log of the host may be public; `--names` adds the names, for a run on your own
// computer or over SSH.
import type { Database } from '@fansite/db/client'
import type { SeasonStaffRow, StaffFunction } from '@fansite/db/schema'

import { lockNameFor, withLock } from '@fansite/db/lock'
import { seasonStaff, staff, staffFunctions } from '@fansite/db/schema'
import { servedInSeason } from '@fansite/db/staff'
import { nameKey } from '@fansite/shared/player-name'
import { and, asc, eq, inArray, notInArray } from 'drizzle-orm'

import type { StaffList } from './staff-list-file.ts'

import { connect } from './connect.ts'
import { PrivateListError } from './private-list.ts'
import { headCoachFunction, readStaffList, staffListFolderOf } from './staff-list-file.ts'
import { describeError, printable } from './text.ts'

/** What the command says when it gets a wrong argument. */
export const staffListUsage = 'Usage: pnpm --filter @fansite/importer import:staff-list [--yes] [--names]'

export type StaffListOptions = {
  /** The environment, for `STAFF_LIST_FOLDER`. */
  env?: Record<string, string | undefined>
  /** Names the people in the lines. */
  names?: boolean
  /** Where the lines go. */
  write?: (line: string) => void
  /** Really does it. Without it the command only says what it would do. */
  yes?: boolean
}

const detailsHint = 'Run it with --names on your own computer or over SSH to see which.'

type Plan = {
  functions: {
    /** The wanted functions that are new or that change. */
    changed: WantedFunction[]
    /** Functions the list made that no line and not the list uses any more. */
    remove: StaffFunction[]
    wanted: WantedFunction[]
  }
  seasons: SeasonPlan[]
}

/** What the plan says about the lines of one season. Every list holds the names. */
type SeasonPlan = {
  add: { functionKey: string; name: string }[]
  /** Lines of the list that the editors added, changed or removed themselves. */
  editors: string[]
  headCoaches: string[]
  remove: { id: number; name: string }[]
  rename: { id: number; name: string }[]
  /** Lines of the list that are already stored as they are. */
  same: string[]
  season: string
  unknownHeadCoaches: string[]
}

/** A function as it must become; `id` is empty for one that is new. */
type WantedFunction = Omit<StaffFunction, 'id'> & { id: null | number }

/**
 * For `remove:centenary-book`: takes the lines of the list out of the staff of one season, or
 * of every season, and then the functions of the list that no line uses. The lines of the
 * editors stay. Returns the line that says what it did, or none when there was nothing.
 */
export async function removeListedStaff(
  db: Pick<Database, 'delete' | 'select' | 'selectDistinct'>,
  season: string | undefined,
): Promise<string[]> {
  const chosen = and(
    eq(seasonStaff.source, 'jubileumboek'),
    season === undefined ? undefined : eq(seasonStaff.season, season),
  )
  const lines = await db.select({ id: seasonStaff.id }).from(seasonStaff).where(chosen)

  if (lines.length === 0) {
    return []
  }

  await db.delete(seasonStaff).where(chosen)

  const used = await db.selectDistinct({ id: seasonStaff.functionId }).from(seasonStaff)

  await db.delete(staffFunctions).where(
    and(
      eq(staffFunctions.source, 'jubileumboek'),
      used.length === 0
        ? undefined
        : notInArray(
            staffFunctions.id,
            used.map((one) => one.id),
          ),
    ),
  )

  return [`Staff of the list: ${lines.length} ${lines.length === 1 ? 'line' : 'lines'} removed`]
}

/**
 * The command. Returns the exit code: 0, or 1 when the list can't be read, the import holds
 * its lock or the database fails.
 */
export async function runStaffList(
  databaseUrl: string,
  { env = process.env, names = false, write = console.log, yes = false }: StaffListOptions = {},
): Promise<number> {
  let list: StaffList

  try {
    list = await readStaffList(staffListFolderOf(env))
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

  try {
    const run = await withLock(pool, lockNameFor(databaseUrl, 'import'), 0, async () => {
      const plan = await db.transaction(async (transaction) => {
        const found = await planStaffList(transaction, list)

        if (yes) {
          await applyPlan(transaction, found)
        }

        return found
      })

      describePlan(plan, yes, names).forEach((line) => write(line))
      if (!yes) {
        write('Nothing was changed. Run it with --yes to make the changes.')
      }
    })

    if (!run.ran) {
      write('An import is still running on this database, so this command does nothing. Try again in a few minutes.')

      return 1
    }

    return 0
  } catch (error) {
    // The message of a database error can quote a name.
    write(`Stopped by an error.${names ? ` ${describeError(error)}` : ` ${detailsHint}`}`)

    return 1
  } finally {
    await close()
  }
}

/** Makes the changes of the plan: first what goes, so a name is free for what comes. */
async function applyPlan(db: Pick<Database, 'delete' | 'insert' | 'update'>, { functions, seasons }: Plan) {
  const ids = new Map<string, number>()

  for (const { id, ...values } of functions.wanted) {
    if (id !== null) {
      ids.set(nameKey(values.singular), id)
    }
  }
  for (const wanted of functions.changed) {
    const { id, ...values } = wanted

    if (id === null) {
      const [{ insertId }] = await db.insert(staffFunctions).values(values)

      ids.set(nameKey(values.singular), insertId)
    } else {
      await db.update(staffFunctions).set(values).where(eq(staffFunctions.id, id))
    }
  }

  const gone = seasons.flatMap((season) => season.remove.map((line) => line.id))

  if (gone.length > 0) {
    await db.delete(seasonStaff).where(inArray(seasonStaff.id, gone))
  }

  for (const { add, rename, season } of seasons) {
    for (const { id, name } of rename) {
      await db.update(seasonStaff).set({ name }).where(eq(seasonStaff.id, id))
    }
    for (const { functionKey, name } of add) {
      await db.insert(seasonStaff).values({ functionId: ids.get(functionKey)!, name, season, source: 'jubileumboek' })
    }
  }

  if (functions.remove.length > 0) {
    await db.delete(staffFunctions).where(
      inArray(
        staffFunctions.id,
        functions.remove.map((one) => one.id),
      ),
    )
  }
}

/** The lines about a plan: counts for the functions and each season, and with `names` who. */
function describePlan({ functions, seasons }: Plan, yes: boolean, names: boolean): string[] {
  const added = functions.changed.filter((one) => one.id === null)
  const lines = [
    `Staff functions: ${added.length} ${yes ? 'added' : 'to add'}, ${functions.changed.length - added.length} ${yes ? 'changed' : 'to change'}, ${functions.remove.length} ${yes ? 'removed' : 'to remove'}`,
  ]

  for (const plan of seasons) {
    const head = `Staff list ${plan.season}`
    const groups: [string, string[]][] = [
      [yes ? 'added' : 'to add', plan.add.map((line) => line.name)],
      [yes ? 'renamed' : 'to rename', plan.rename.map((line) => line.name)],
      [yes ? 'removed' : 'to remove', plan.remove.map((line) => line.name)],
      ['already as listed', plan.same],
      ['left as the editors chose', plan.editors],
      ['head coaches, not stored', plan.headCoaches],
      ['of them unknown as head coach', plan.unknownHeadCoaches],
    ]

    lines.push(`${head}: ${groups.map(([what, found]) => `${found.length} ${what}`).join(', ')}`)

    if (names) {
      for (const [what, found] of groups) {
        lines.push(...found.map((name) => `${head}: ${what}: ${printable(name)}`))
      }
    }
  }

  return lines
}

/**
 * The functions as they must become: those of the list first, in its order and with its words,
 * then the others in the order they had. The words of a function of the editors stay.
 */
function planFunctions(list: StaffList, stored: readonly StaffFunction[]) {
  const byKey = new Map(stored.map((one) => [nameKey(one.singular), one]))
  const used = new Set(list.seasons.flatMap((season) => season.staff.map((entry) => nameKey(entry.function))))
  const wanted: WantedFunction[] = []
  const listed = new Set<string>()

  for (const { plural, singular } of list.functions) {
    const key = nameKey(singular)
    const now = byKey.get(key)

    // The head coach is never stored, and a function nobody has is not made.
    if (key === headCoachFunction || (now === undefined && !used.has(key))) {
      continue
    }
    listed.add(key)
    wanted.push(
      now === undefined
        ? { id: null, plural, position: 0, singular, source: 'jubileumboek' }
        : now.source === 'redactie'
          ? { ...now }
          : { ...now, plural, singular },
    )
  }

  wanted.push(...stored.filter((one) => !listed.has(nameKey(one.singular))).map((one) => ({ ...one })))
  wanted.forEach((one, index) => {
    one.position = index + 1
  })

  return { listed, wanted }
}

/** Works out what the list asks for. It writes nothing. */
async function planStaffList(db: Pick<Database, 'select'>, list: StaffList): Promise<Plan> {
  // Locked until the transaction ends, so what an editor saves meanwhile waits for it.
  const stored = await db
    .select()
    .from(staffFunctions)
    .orderBy(asc(staffFunctions.position), asc(staffFunctions.id))
    .for('update')
  const rows: SeasonStaffRow[] = await db.select().from(seasonStaff).orderBy(asc(seasonStaff.id)).for('update')
  const coaches = await db.select().from(staff).where(eq(staff.role, 'coach'))
  const functionKeys = new Map(stored.map((one) => [one.id, nameKey(one.singular)]))
  const lineKey = (functionKey: string, name: string) => `${functionKey}|${nameKey(name)}`
  const rowKey = (row: SeasonStaffRow) => lineKey(functionKeys.get(row.functionId)!, row.name)
  const listedSeasons = new Set(list.seasons.map((one) => one.season))
  // Lines that stay in the database, so their function does too.
  const kept = new Set(
    rows.filter((row) => row.source === 'redactie' || !listedSeasons.has(row.season)).map((row) => row.functionId),
  )

  const seasons = list.seasons.map(({ season, staff: entries }) => {
    const plan: SeasonPlan = {
      add: [],
      editors: [],
      headCoaches: [],
      remove: [],
      rename: [],
      same: [],
      season,
      unknownHeadCoaches: [],
    }
    const inSeason = rows.filter((row) => row.season === season)
    const editors = new Set(inSeason.filter((row) => row.source === 'redactie').map(rowKey))
    const ours = new Map(inSeason.filter((row) => row.source === 'jubileumboek').map((row) => [rowKey(row), row]))
    const known = new Set(coaches.filter((coach) => servedInSeason(coach, season)).map((coach) => nameKey(coach.name)))

    for (const { function: title, name } of entries) {
      const functionKey = nameKey(title)
      const key = lineKey(functionKey, name)

      if (functionKey === headCoachFunction) {
        plan.headCoaches.push(name)
        if (!known.has(nameKey(name))) {
          plan.unknownHeadCoaches.push(name)
        }
      } else if (editors.has(key)) {
        plan.editors.push(name)
      } else {
        const row = ours.get(key)

        if (row === undefined) {
          plan.add.push({ functionKey, name })
        } else {
          ours.delete(key)
          kept.add(row.functionId)
          if (row.name === name) {
            plan.same.push(name)
          } else {
            plan.rename.push({ id: row.id, name })
          }
        }
      }
    }
    plan.remove = [...ours.values()].map(({ id, name }) => ({ id, name }))

    return plan
  })

  const { listed, wanted } = planFunctions(list, stored)
  const remove = stored.filter(
    (one) => one.source === 'jubileumboek' && !kept.has(one.id) && !listed.has(nameKey(one.singular)),
  )
  const removed = new Set(remove.map((one) => one.id))
  const left = wanted.filter((one) => one.id === null || !removed.has(one.id))

  left.forEach((one, index) => {
    one.position = index + 1
  })

  const before = new Map(stored.map((one) => [one.id, one]))
  const changed = left.filter((one) => {
    const now = one.id === null ? undefined : before.get(one.id)

    return (
      now === undefined || now.plural !== one.plural || now.singular !== one.singular || now.position !== one.position
    )
  })

  return { functions: { changed, remove, wanted: left }, seasons }
}
