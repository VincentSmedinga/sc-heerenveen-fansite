// Refreshes the database of acceptance with the data of production, on the host (#2543, see
// docs/acceptatieomgeving.md). The workflow `refresh-acceptance.yml` runs the command
// (refresh-acceptance-command.ts), which `assemble` bundles into one file.
//
// The direction is fixed here: no argument and no input picks the source or the target. The
// target is the database of the environment this command starts in, which must be acceptance.
// The source is production, found at a fixed place in the home folder. Its login is used twice,
// both times only to read: the check of its migrations, which this command does itself, and the
// export of the version that runs there. Everything that writes or removes uses the login of
// acceptance, and the command refuses when that login can see the database of production. The
// export is streamed into acceptance and never becomes a file on the host.
//
// It imports nothing with an `import.meta.main` block (prepare.ts imports seed.ts, which has
// one): in the bundle such a block would run.
import { migrate } from 'drizzle-orm/mysql2/migrator'
import { type Connection, createConnection, type Pool, type RowDataPacket } from 'mysql2/promise'
import { spawn } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { parseEnv as parseEnvFile } from 'node:util'

import { migrateArticleBodies } from './article-body-migration.ts'
import { readConnection, withOptionFile } from './backup.ts'
import { connect } from './client.ts'
import { migrateClubNamePeriods } from './club-name-history.ts'
import { copyInfoTable } from './export-plan.ts'
import { loadExport, openExport, type RunningExport } from './load-export.ts'
import { lockNameFor, withLock } from './lock.ts'
import { checkMigrations } from './migration-check.ts'
import { migrateReferees } from './referees.ts'
import { migrateStadiums } from './stadiums.ts'

/** The line the command writes just before it removes anything. The workflow looks for it. */
export const emptiedLine = 'Removing the data of acceptance now. From here on, a failure needs the back-up.'

/** The made-up addresses of the accounts in an export (see `madeUpAddress`). */
const madeUpPattern = 'beheerder-%@example.invalid'

export type RefreshOptions = {
  /** `false` only checks and reports, and changes nothing. */
  apply: boolean
  /** How long to wait for a running import; ten minutes without it. Only the tests set it. */
  lockSeconds?: number
  /** The folder with the migrations of this version of the code. */
  migrationsFolder: string
  now?: Date
  production: ReturnType<typeof productionOnHost>
  write?: (line: string) => void
}

type Account = Record<string, unknown> & { id: number; role: string }

type Checked = Awaited<ReturnType<typeof checkRefresh>>

type Env = Record<string, string | undefined>

/**
 * Where production is on the host: its file of settings in the home folder and the folder of
 * its app, as docs/productie-instellen.md sets them up. Only the tests give other places.
 */
export function productionOnHost(home: string) {
  return {
    appFolder: path.join(home, 'domains/sc.heerenveen.org/app'),
    envFile: path.join(home, 'fansite-productie.env'),
  }
}

/**
 * Checks that the refresh may run, and with `apply` runs it: it takes the locks of the import
 * and the migrations, starts the export of production, removes every table of acceptance,
 * loads the export, runs the migrations that acceptance is ahead, and puts the accounts of the
 * editors of acceptance back. It doesn't restart the app and makes no back-up: the workflow
 * does both.
 */
export async function refreshAcceptance(
  env: Env,
  { apply, lockSeconds = 600, migrationsFolder, now = new Date(), production, write = console.log }: RefreshOptions,
) {
  const checked = await checkRefresh(env, production)
  const moment = now.toISOString().slice(0, 19).replace('T', ' ')

  if (!apply) {
    write('Dry run, nothing was changed.')
    write(
      `Would copy: the database of production as it is on ${moment} UTC, exported by the version ${checked.release} ` +
        'that runs there, into the database of acceptance.',
    )
    write(`Accounts of acceptance that stay, by number and role: ${describeAccounts(checked.accounts)}.`)

    return
  }

  const { close, pool } = connect(checked.targetUrl)

  try {
    const imports = await withLock(pool, lockNameFor(checked.targetUrl, 'import'), lockSeconds, async () => {
      const migrations = await withLock(
        pool,
        lockNameFor(checked.targetUrl, 'migrate'),
        Math.min(60, lockSeconds),
        () => copyProduction({ checked, env, migrationsFolder, pool, write }),
      )

      if (!migrations.ran) {
        throw new Error('Another process keeps the lock of the migrations. Nothing was changed.')
      }
    })

    if (!imports.ran) {
      throw new Error('An import keeps running on acceptance. Nothing was changed. Try again later.')
    }
  } finally {
    await close()
  }
}

/** Everything that must hold before anything changes. It only reads. */
async function checkRefresh(env: Env, production: ReturnType<typeof productionOnHost>) {
  const { DATABASE_URL: targetUrl, SITE_ENV: target } = env

  if (target !== 'acceptance') {
    throw new Error(
      `Refused: the target must have SITE_ENV=acceptance, and it is ${target ? `"${target}"` : 'not set'}.`,
    )
  }

  if (targetUrl === undefined) {
    throw new Error('DATABASE_URL of acceptance is missing.')
  }

  if (!existsSync(production.envFile)) {
    throw new Error('The file with settings of production is not in the home folder.')
  }

  const settings = parseEnvFile(readFileSync(production.envFile, 'utf8'))
  const { DATABASE_URL: sourceUrl, SITE_ENV: source } = settings

  if (source !== 'production') {
    throw new Error(
      `Refused: the source must have SITE_ENV=production, and it is ${source ? `"${source}"` : 'not set'}.`,
    )
  }

  if (sourceUrl === undefined) {
    throw new Error('DATABASE_URL of production is missing.')
  }

  const targetDatabase = readConnection(targetUrl).database
  const sourceDatabase = readConnection(sourceUrl).database

  if (targetDatabase.toLowerCase() === sourceDatabase.toLowerCase()) {
    throw new Error('Refused: production and acceptance name the same database.')
  }

  const backupScript = path.join(production.appFolder, 'packages/db/backup.mjs')

  if (!existsSync(backupScript)) {
    throw new Error('The export of production is not there: packages/db/backup.mjs in the folder of its app.')
  }

  const server = await createConnection({ uri: targetUrl })
  let accounts: Account[]

  try {
    const [visible] = await server.query<RowDataPacket[]>(
      'SELECT schema_name FROM information_schema.schemata WHERE LOWER(schema_name) = LOWER(?)',
      [sourceDatabase],
    )

    if (visible.length > 0) {
      throw new Error('Refused: the database user of acceptance can see the database of production.')
    }

    accounts = await readAccounts(server)
  } finally {
    await server.end()
  }

  if (accounts.length === 0) {
    throw new Error(
      'Refused: acceptance has no account to keep. After a failed refresh, restore the back-up first, or editors ' +
        'can no longer log in.',
    )
  }

  // Acceptance gets the migrations that production lacks. The other way round, it would not
  // know what is in the copy. This reads production's table of migrations, and nothing else.
  const { unknown } = await checkMigrations(sourceUrl)

  if (unknown > 0) {
    throw new Error('Refused: production has migrations that this version of acceptance does not know.')
  }

  const releaseFile = path.join(production.appFolder, '.release')
  const release = existsSync(releaseFile) ? readFileSync(releaseFile, 'utf8').slice(0, 12) : 'unknown'

  return { accounts, backupScript, release, settings, sourceUrl, targetUrl }
}

/** The accounts of the editors of acceptance: those without a made-up address. */
async function readAccounts(connection: Connection) {
  const [rows] = await connection
    .query<RowDataPacket[]>({
      sql: 'SELECT * FROM admin_users WHERE email NOT LIKE ? ORDER BY id',
      values: [madeUpPattern],
    })
    .catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ER_NO_SUCH_TABLE') return [[] as RowDataPacket[]] as const

      throw error
    })

  return rows as Account[]
}

const describeAccounts = (accounts: readonly Account[]) => accounts.map(({ id, role }) => `${id} (${role})`).join(', ')

/**
 * What to say about a failure. The log of the run is public, so a message of the database is
 * only its code: it can quote a value of a row, such as an address.
 */
export function describeFailure(error: unknown): string {
  const cause = error instanceof Error && error.cause instanceof Error ? error.cause : error

  if (cause instanceof Error && 'code' in cause && typeof cause.code === 'string') {
    return `The database answered with ${cause.code}.`
  }

  const message = error instanceof Error ? error.message : 'unknown error'

  // The client prints a line such as `ERROR 1062 (23000) at line 5: Duplicate entry '…'`.
  return message.replaceAll(/(ERROR \d+ \(\w+\)(?: at line \d+)?)[^\n]*/g, '$1')
}

async function copyProduction({
  checked,
  env,
  migrationsFolder,
  pool,
  write,
}: {
  checked: Checked
  env: Env
  migrationsFolder: string
  pool: Pool
  write: (line: string) => void
}) {
  // Read again under the locks, with the times as the database has them.
  const reader = await createConnection({ dateStrings: true, uri: checked.targetUrl })
  let accounts: Account[]

  try {
    accounts = await readAccounts(reader)
  } finally {
    await reader.end()
  }

  const dump = await startProductionExport(env, checked)

  try {
    write(emptiedLine)
    await dropTables(pool)
    await load(env, checked, dump)
  } catch (error) {
    dump.stop()

    throw error
  }

  const [info] = await pool.query<RowDataPacket[]>({
    dateStrings: true,
    sql: `SELECT dumped_at FROM ${copyInfoTable}`,
  })

  // The export adds this table for the copies on the owner's computer. Acceptance has no place
  // for it: its own export would stop on a table it doesn't know.
  await pool.query(`DROP TABLE ${copyInfoTable}`)
  await runMigrations(checked.targetUrl, migrationsFolder)
  await restoreAccounts(pool, accounts)

  write(`Loaded the data of production as it was on ${String(info[0]?.['dumped_at'])} UTC.`)
  write(`Accounts of acceptance that are kept, by number and role: ${describeAccounts(accounts)}.`)
}

/** Removes every table of the database of acceptance. The database itself stays. */
async function dropTables(pool: Pool) {
  const connection = await pool.getConnection()

  try {
    const [tables] = await connection.query<RowDataPacket[]>(
      "SELECT table_name AS name FROM information_schema.tables WHERE table_schema = DATABASE() AND table_type = 'BASE TABLE'",
    )

    await connection.query('SET FOREIGN_KEY_CHECKS = 0')

    for (const row of tables) {
      await connection.query('DROP TABLE ??', [String(row['name'])])
    }

    await connection.query('SET FOREIGN_KEY_CHECKS = 1')
  } finally {
    connection.release()
  }
}

/** Loads the export with the client of the database server, with the login of acceptance. */
async function load(env: Env, { targetUrl }: Checked, dump: NonNullable<RunningExport>) {
  const target = readConnection(targetUrl)
  const command = env['MYSQL_COMMAND'] ?? 'mysql'

  await withOptionFile(target, (optionFile) =>
    loadExport(
      dump,
      command,
      [`--defaults-extra-file=${optionFile}`, '--default-character-set=utf8mb4', target.database],
      'Set MYSQL_COMMAND to its full path.',
    ),
  )
}

/**
 * Puts the accounts of the editors of acceptance back, with their numbers, names, roles and
 * choices. Where production has an account with the same number, acceptance wins. The other
 * accounts of production keep their made-up address and get no mail: their address never
 * receives any, and each attempt would bounce into the mailbox of the editors.
 */
async function restoreAccounts(pool: Pool, accounts: readonly Account[]) {
  await pool.query('UPDATE admin_users SET conflict_mail = 0, doubtful_mail = 0 WHERE email LIKE ?', [madeUpPattern])

  for (const account of accounts) {
    await pool.query('INSERT INTO admin_users SET ? ON DUPLICATE KEY UPDATE ?', [account, account])
  }
}

/** The migrations that acceptance has and production doesn't have yet, on the loaded data. */
async function runMigrations(url: string, migrationsFolder: string) {
  const { close, db } = connect(url)

  try {
    await migrate(db, { migrationsFolder })
    await migrateArticleBodies(db)
    await migrateStadiums(db)
    await migrateReferees(db)
    await migrateClubNamePeriods(db)
  } finally {
    await close()
  }
}

/** Starts the export of the version that runs on production, and waits until it sends. */
async function startProductionExport(env: Env, { backupScript, settings, sourceUrl }: Checked) {
  // Only these variables go along. Never the environment of this process: its DATABASE_URL is
  // the one of acceptance, and an export must read production.
  const childEnv = Object.fromEntries(
    Object.entries({
      DATABASE_URL: sourceUrl,
      HOME: env['HOME'] ?? process.env['HOME'],
      MYSQLDUMP_COMMAND: settings['MYSQLDUMP_COMMAND'] ?? env['MYSQLDUMP_COMMAND'],
      PATH: process.env['PATH'],
    }).filter(([, value]) => value !== undefined),
  ) as NodeJS.ProcessEnv
  const child = spawn(process.execPath, [backupScript, 'export'], { env: childEnv, stdio: ['ignore', 'pipe', 'pipe'] })
  const dump = await openExport(child, 'The export of production', '').catch(withoutItsWords)

  if (dump === undefined) {
    throw new Error('The export of production sent nothing. Nothing was changed.')
  }

  const done = dump.done.catch(withoutItsWords)

  // loadExport handles a failure when it gets there.
  done.catch(() => {})

  return { ...dump, done }
}

/**
 * Throws a failure of the export of production again with its exit code and error code only.
 * What the export prints can name the user and the database, and the log of the run is public.
 */
function withoutItsWords(error: unknown): never {
  const message = error instanceof Error ? error.message : ''
  const [what = 'The export of production failed'] = message.split(/\.(?: It said:)?(?:\n|$)/)
  const code = /\bER_[A-Z_]+\b|\b(?:error|errno):? \d+\b/i.exec(message)?.[0]

  throw new Error(`${what}${code === undefined ? '' : ` (${code})`}.`)
}
