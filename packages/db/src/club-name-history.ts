// The names the clubs on the site had in the years we played them, from a fixed table. They go
// into the lists of names of the clubs (`club_name_periods`) once (#1968); after that the
// editors keep the lists in the admin. The step sits after the migrations, as `migrateStadiums`
// does, and not in a migration: production starts with an empty database, where a migration
// runs before the import has made the clubs, and the step fills a club as soon as it is there.
import { and, eq, inArray, ne, sql } from 'drizzle-orm'

import type { Database } from './client.ts'
import type { NamePeriodLine } from './club-name-periods.ts'

import { normaliseClubName } from './clubs.ts'
import { auditLog, clubNamePeriods, clubNames, clubs } from './schema.ts'

/** A club that changed its name: its address on the site and its names, in order. */
export type ClubNameHistory = { names: readonly ClubNameStart[]; slug: string }

/**
 * A name in the table. The first name of a club has no start. Another starts with a season
 * (`1996/97`, counting from 1 July of that year) or with a day (`2000-01-01`).
 */
export type ClubNameStart = { name: string; startDay?: string; startSeason?: string }

/**
 * What the step reads and where it writes its one line per club it skips. A test gives its own
 * table and a function that keeps the lines.
 */
export type FillClubNamePeriodsOptions = { history?: readonly ClubNameHistory[]; write?: (line: string) => void }

/**
 * What the step did: the addresses of the clubs it gave a list, and the clubs it left alone
 * because a name of the table belongs to another club.
 */
export type FillClubNamePeriodsResult = {
  conflicts: { club: string; name: string; owner: string }[]
  filled: string[]
}

/**
 * The clubs on the site that had another name in the years we played them, and since when.
 * The names and starts come from the article of each club on nl.wikipedia (the history of its
 * names), read on 6 December 2026. A club is found by its address, which does not change when a
 * club is renamed. A club repeats a name when it went back to it, as ADO Den Haag did.
 */
export const clubNameHistory: readonly ClubNameHistory[] = [
  {
    names: [
      { name: 'FC Den Haag' },
      { name: 'ADO Den Haag', startSeason: '1992/93' },
      { name: 'FC Den Haag', startSeason: '1994/95' },
      { name: 'ADO Den Haag', startSeason: '1996/97' },
    ],
    slug: 'ado-den-haag',
  },
  { names: [{ name: 'FC Zwolle' }, { name: 'PEC Zwolle', startSeason: '2012/13' }], slug: 'pec-zwolle' },
  {
    names: [
      { name: 'Cambuur Leeuwarden' },
      { name: 'SC Cambuur-Leeuwarden', startSeason: '2007/08' },
      { name: 'SC Cambuur', startSeason: '2009/10' },
    ],
    slug: 'sc-cambuur',
  },
  {
    names: [{ name: "SC Heracles '74" }, { name: 'Heracles Almelo', startSeason: '1998/99' }],
    slug: 'heracles-almelo',
  },
  { names: [{ name: 'NAC' }, { name: 'NAC Breda', startSeason: '2003/04' }], slug: 'nac-breda' },
  { names: [{ name: 'RKC' }, { name: 'RKC Waalwijk', startSeason: '1996/97' }], slug: 'rkc-waalwijk' },
  { names: [{ name: 'Roda JC' }, { name: 'Roda JC Kerkrade', startSeason: '2010/11' }], slug: 'roda-jc-kerkrade' },
  { names: [{ name: 'RBC' }, { name: 'RBC Roosendaal', startDay: '2000-01-01' }], slug: 'rbc-roosendaal' },
  {
    names: [
      { name: 'TOP' },
      { name: 'TOP Oss', startSeason: '1994/95' },
      { name: 'FC Oss', startSeason: '2009/10' },
      { name: 'TOP Oss', startSeason: '2018/19' },
    ],
    slug: 'top-oss',
  },
  { names: [{ name: 'BVV Den Bosch' }, { name: 'FC Den Bosch', startSeason: '1992/93' }], slug: 'fc-den-bosch' },
  {
    names: [
      { name: 'Telstar' },
      { name: 'Stormvogels Telstar', startSeason: '2001/02' },
      { name: 'Telstar', startSeason: '2008/09' },
    ],
    slug: 'telstar',
  },
  { names: [{ name: 'VVV' }, { name: 'VVV-Venlo', startSeason: '2003/04' }], slug: 'vvv-venlo' },
  {
    names: [
      { name: 'SC Eindhoven' },
      { name: 'SBV Eindhoven', startSeason: '1997/98' },
      { name: 'FC Eindhoven', startSeason: '2002/03' },
    ],
    slug: 'fc-eindhoven',
  },
  { names: [{ name: 'FC Haarlem' }, { name: 'HFC Haarlem', startSeason: '1992/93' }], slug: 'haarlem' },
]

/**
 * Puts the names of the table in `club_name_periods` and the ones the club does not know yet in
 * `club_names`, as saving a list in the admin does, for each club that exists. It leaves alone:
 * a club that has a list; a club whose list an editor saved or took away (`club-name.save` or
 * `club-name.reset` in the log), so a list that was taken away does not come back; and a club
 * when a name of the table belongs to another club, which it says in one line. It writes
 * nothing to the log, since no editor did it. Each club is one transaction.
 */
export async function fillClubNamePeriods(
  db: Database,
  options: FillClubNamePeriodsOptions = {},
): Promise<FillClubNamePeriodsResult> {
  const write = options.write ?? console.log
  const result: FillClubNamePeriodsResult = { conflicts: [], filled: [] }

  for (const history of options.history ?? clubNameHistory) {
    const outcome = await db.transaction(async (transaction) => {
      const [club] = await transaction
        .select({ id: clubs.id, name: clubs.name })
        .from(clubs)
        .where(eq(clubs.slug, history.slug))
        .for('update')

      if (club === undefined) {
        return 'skipped'
      }

      const [list] = await transaction
        .select({ id: clubNamePeriods.id })
        .from(clubNamePeriods)
        .where(eq(clubNamePeriods.clubId, club.id))
        .limit(1)
      const [edited] = await transaction
        .select({ id: auditLog.id })
        .from(auditLog)
        .where(and(eq(auditLog.itemId, club.id), inArray(auditLog.action, ['club-name.save', 'club-name.reset'])))
        .limit(1)

      if (list !== undefined || edited !== undefined) {
        return 'skipped'
      }

      const owners = await ownersOfNames(transaction, club.id)
      const taken = history.names.flatMap(({ name }) => {
        const owner = owners.get(normaliseClubName(name))

        return owner === undefined ? [] : [{ club: history.slug, name, owner }]
      })

      if (taken.length > 0) {
        return taken
      }

      const lines: NamePeriodLine[] = history.names.map((entry) => ({
        name: entry.name,
        note: null,
        startDay: entry.startDay ?? null,
        startSeason: entry.startSeason ?? null,
      }))

      await transaction.insert(clubNamePeriods).values(
        lines.map((line, position) => ({
          clubId: club.id,
          name: line.name,
          note: line.note,
          position,
          startDay: line.startDay,
          startSeason: line.startSeason,
        })),
      )

      const known = new Set(
        [
          club.name,
          ...(
            await transaction.select({ name: clubNames.name }).from(clubNames).where(eq(clubNames.clubId, club.id))
          ).map((row) => row.name),
        ].map(normaliseClubName),
      )
      const added: string[] = []

      for (const { name } of lines) {
        if (!known.has(normaliseClubName(name))) {
          known.add(normaliseClubName(name))
          added.push(name)
        }
      }
      if (added.length > 0) {
        await transaction.insert(clubNames).values(added.map((name) => ({ clubId: club.id, name })))
      }

      return 'filled'
    })

    if (outcome === 'filled') {
      result.filled.push(history.slug)
    } else if (outcome !== 'skipped') {
      result.conflicts.push(...outcome)
      write(
        `The names of ${history.slug} were not filled: ${outcome.map(({ name, owner }) => `"${name}" belongs to ${owner}`).join(', ')}.`,
      )
    }
  }

  return result
}

/**
 * The step after the migrations: gives each club of the table that has no list of names yet one
 * (`fillClubNamePeriods`). It can run again, and it does nothing in a database that has not had
 * the migration of the lists yet, which a test of an older migration relies on.
 */
export async function migrateClubNamePeriods(db: Database, options: FillClubNamePeriodsOptions = {}): Promise<void> {
  const [exists] = await db.execute(
    sql`select 1 from information_schema.tables where table_schema = database() and table_name = 'club_name_periods'`,
  )

  if ((exists as unknown as unknown[]).length === 0) {
    return
  }

  await fillClubNamePeriods(db, options)
}

/**
 * Every name another club has, by its normalised form with the name of that club: the name in
 * its heading and its other names. The first club to take a name keeps it, as in the importer.
 */
async function ownersOfNames(db: Pick<Database, 'select'>, clubId: number) {
  const owners = new Map<string, string>()
  const others = await db.select({ id: clubs.id, name: clubs.name }).from(clubs).where(ne(clubs.id, clubId))
  const names = await db
    .select({ clubId: clubNames.clubId, name: clubNames.name })
    .from(clubNames)
    .where(ne(clubNames.clubId, clubId))
  const clubNameOf = new Map(others.map((other) => [other.id, other.name]))

  for (const other of others) {
    owners.set(normaliseClubName(other.name), other.name)
  }
  for (const name of names) {
    const owner = clubNameOf.get(name.clubId)

    if (owner !== undefined && !owners.has(normaliseClubName(name.name))) {
      owners.set(normaliseClubName(name.name), owner)
    }
  }

  return owners
}
