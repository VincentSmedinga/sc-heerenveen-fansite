// The refresh of acceptance with the data of production (see refresh-acceptance.ts). Both
// databases are made up, on the server of the tests, each with a user of its own that sees its
// own database only, as on the host. The export of "production" is the real `backup.mjs
// export`, with a `mysqldump` and a client of our own that read and write real rows.
import type { RowDataPacket } from 'mysql2/promise'

import { randomBytes } from 'node:crypto'
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { connect } from './client.ts'
import { lockNameFor, withLock } from './lock.ts'
import { describeFailure, emptiedLine, productionOnHost, refreshAcceptance } from './refresh-acceptance.ts'
import { connectToServer, createTestDatabase, type TestDatabase } from './test-database.ts'

const now = new Date('2027-01-10T09:30:07.000Z')
const migrations = path.resolve(import.meta.dirname, '../drizzle')
const password = 'made-up'

type Side = { database: TestDatabase; name: string; url: string; user: string }

let work: string
let server: Awaited<ReturnType<typeof connectToServer>>
let acceptance: Side
let production: Side
let place: ReturnType<typeof productionOnHost>
let lines: string[]
let dumpCommand: string
let clientCommand: string

beforeAll(async () => {
  server = await connectToServer()
})

afterAll(async () => {
  await server?.end()
})

beforeEach(async () => {
  work = mkdtempSync(path.join(tmpdir(), 'fansite-refresh-test-'))
  lines = []
  dumpCommand = program('mysqldump', fakeDump())
  clientCommand = program('mysql', fakeClient())
  acceptance = await side(await createTestDatabase())
  production = await side(await createTestDatabase({ migrate: false }))
  await migrate(production, 2)
  place = productionOnHost(work)
  writeProductionFiles()
  await seed()
})

afterEach(async () => {
  for (const one of [acceptance, production]) {
    await server.query('DROP USER IF EXISTS ?@?', [one.user, '%'])
    await one.database.drop()
  }

  rmSync(work, { force: true, recursive: true })
})

/** Migrates a database without its last `skip` migrations, as a version that is behind does. */
async function migrate(one: Side, skip: number) {
  const folder = path.join(work, 'older-migrations')

  cpSync(migrations, folder, { recursive: true })

  const journalFile = path.join(folder, 'meta/_journal.json')
  const journal = JSON.parse(readFileSync(journalFile, 'utf8')) as { entries: unknown[] }

  journal.entries = journal.entries.slice(0, -skip)
  writeFileSync(journalFile, JSON.stringify(journal))

  const { close, db } = connect(one.database.url)

  try {
    const { migrate: run } = await import('drizzle-orm/mysql2/migrator')

    await run(db, { migrationsFolder: folder })
  } finally {
    await close()
  }
}

/** Writes a program that the command can start, and returns its path. */
function program(name: string, script: string) {
  const file = path.join(work, `${name}.mjs`)
  const wrapper = path.join(work, name)

  writeFileSync(file, script)
  writeFileSync(wrapper, `#!/bin/sh\nexec "${process.execPath}" "${file}" "$@"\n`)
  chmodSync(wrapper, 0o755)

  return wrapper
}

/** A database with a user of its own, which sees no other database. */
async function side(database: TestDatabase): Promise<Side> {
  const name = new URL(database.url).pathname.slice(1)
  const user = `fa_${randomBytes(6).toString('hex')}`
  const url = new URL(database.url)

  await server.query('CREATE USER ?@? IDENTIFIED BY ?', [user, '%', password])
  await server.query(`GRANT ALL PRIVILEGES ON \`${name.replaceAll('_', '\\_')}\`.* TO ?@?`, [user, '%'])
  url.username = user
  url.password = password

  return { database, name, url: url.href, user }
}

/** The file with settings and the app folder of production, as the host has them. */
function writeProductionFiles(settings: Record<string, string> = {}) {
  const values = { DATABASE_URL: production.url, MYSQLDUMP_COMMAND: dumpCommand, SITE_ENV: 'production', ...settings }

  writeFileSync(
    place.envFile,
    Object.entries(values)
      .map(([name, value]) => `${name}=${value}`)
      .join('\n'),
  )
  mkdirSync(path.join(place.appFolder, 'packages/db'), { recursive: true })
  writeFileSync(
    path.join(place.appFolder, 'packages/db/backup.mjs'),
    [
      `import { runBackupCommand } from ${JSON.stringify(path.join(import.meta.dirname, 'backup.ts'))}`,
      'process.exitCode = await runBackupCommand(process.argv.slice(2))',
    ].join('\n'),
  )
  writeFileSync(path.join(place.appFolder, '.release'), '0123456789abcdef0123456789abcdef01234567-1-1\n')
}

/** What both programs share: the login from the option file, as the real clients read it. */
const login = `
import { createConnection } from '${import.meta.resolve('mysql2/promise')}'
import { readFileSync } from 'node:fs'
const file = process.argv.find((arg) => arg.startsWith('--defaults-extra-file=')).split('=')[1]
const text = readFileSync(file, 'utf8')
const value = (key) => JSON.parse(new RegExp('^' + key + '=(".*")$', 'm').exec(text)[1])
const settings = { host: value('host'), port: Number(/^port=(\\d+)$/m.exec(text)[1]), user: value('user'), password: value('password') }
`

/** A client that runs what it reads on the database in its last argument. */
function fakeClient() {
  return `${login}
const chunks = []
for await (const chunk of process.stdin) chunks.push(chunk)
const connection = await createConnection({ ...settings, database: process.argv.at(-1), multipleStatements: true })
await connection.query(Buffer.concat(chunks).toString())
await connection.end()
`
}

/** A `mysqldump` that prints the tables it is asked for as SQL. */
function fakeDump() {
  return `${login}
const args = process.argv.slice(2)
const noData = args.includes('--no-data')
const [database, ...tables] = args.filter((arg) => !arg.startsWith('--'))
const connection = await createConnection({ ...settings, database, dateStrings: true })
console.log('SET FOREIGN_KEY_CHECKS=0;')
for (const table of tables) {
  const [[create]] = await connection.query('SHOW CREATE TABLE ??', [table])
  console.log(create['Create Table'] + ';')
  if (noData) continue
  const [rows] = await connection.query('SELECT * FROM ??', [table])
  for (const row of rows) {
    const columns = Object.keys(row).map((name) => connection.escapeId(name))
    const values = Object.values(row).map((item) => connection.escape(item))
    console.log('INSERT INTO ' + connection.escapeId(table) + ' (' + columns + ') VALUES (' + values + ');')
  }
}
console.log('-- Dump completed on today')
await connection.end()
`
}

async function seed() {
  const accounts =
    'INSERT INTO admin_users (id, email, role, first_name, conflict_mail, doubtful_mail, created_at, disabled_at) VALUES ?'

  await acceptance.database.pool.query(accounts, [
    [
      [1, 'eigenaar@example.test', 'owner', 'Eig', true, true, '2026-10-01 08:00:00', null],
      [2, 'redactie@example.test', 'editor', 'Red', false, false, '2026-10-02 08:00:00', '2026-11-01 08:00:00'],
      [4, 'beheerder-4@example.invalid', 'author', 'Account 4', true, false, '2026-10-03 08:00:00', null],
      [9, 'proef@example.test', 'author', 'Proef', true, false, '2026-10-04 08:00:00', null],
    ],
  ])
  await acceptance.database.pool.query(
    "INSERT INTO daily_reports (day, sent_at) VALUES ('2026-12-01', '2026-12-01 07:00:00')",
  )
  await production.database.pool.query(accounts, [
    [
      [1, 'echte.eigenaar@example.com', 'owner', 'Echt', true, true, '2026-10-01 08:00:00', null],
      [2, 'echte.redactie@example.com', 'editor', 'Anders', true, true, '2026-10-02 08:00:00', null],
      [3, 'echte.auteur@example.com', 'author', 'Nieuw', true, true, '2026-12-01 08:00:00', null],
    ],
  ])
  await production.database.pool.query(
    "INSERT INTO daily_reports (day, sent_at) VALUES ('2027-01-09', '2027-01-09 07:00:00')",
  )
  await production.database.pool.query(
    "INSERT INTO supporters (screen_name, screen_name_key, email) VALUES ('EchteFan', 'echtefan', 'echte.fan@example.com')",
  )
}

const env = (overrides: Record<string, string | undefined> = {}) => ({
  DATABASE_URL: acceptance.url,
  HOME: work,
  MYSQL_COMMAND: clientCommand,
  SITE_ENV: 'acceptance',
  ...overrides,
})

const run = (apply: boolean, overrides: Record<string, string | undefined> = {}) =>
  refreshAcceptance(env(overrides), {
    apply,
    migrationsFolder: migrations,
    now,
    production: place,
    write: (line) => lines.push(line),
  })

async function rows(one: Side, sql: string) {
  const [found] = await one.database.pool.query<RowDataPacket[]>({ dateStrings: true, sql })

  return found.map((row) => ({ ...row }))
}

/** What acceptance holds, to see that nothing changed. */
const state = async () => ({
  accounts: await rows(acceptance, 'SELECT * FROM admin_users ORDER BY id'),
  reports: await rows(acceptance, 'SELECT * FROM daily_reports ORDER BY day'),
})

describe('the refusals', () => {
  const refuses = async (message: RegExp, overrides: Record<string, string | undefined> = {}) => {
    const before = await state()

    await expect(run(true, overrides)).rejects.toThrow(message)
    expect(await state()).toEqual(before)
    expect(lines).not.toContain(emptiedLine)
  }

  it('refuses a target that is not acceptance', async () => {
    await refuses(/target must have SITE_ENV=acceptance, and it is "production"/, { SITE_ENV: 'production' })
    await refuses(/target must have SITE_ENV=acceptance, and it is not set/, { SITE_ENV: undefined })
  })

  it('refuses a source that is not production', async () => {
    writeProductionFiles({ SITE_ENV: 'acceptance' })

    await refuses(/source must have SITE_ENV=production, and it is "acceptance"/)
  })

  it('refuses when both name the same database', async () => {
    writeProductionFiles({ DATABASE_URL: acceptance.url })

    await refuses(/name the same database/)
  })

  it('refuses when the user of acceptance can see the database of production', async () => {
    await server.query(`GRANT SELECT ON \`${production.name.replaceAll('_', '\\_')}\`.* TO ?@?`, [acceptance.user, '%'])

    await refuses(/can see the database of production/)
  })

  it('refuses without the export of production', async () => {
    rmSync(path.join(place.appFolder, 'packages/db/backup.mjs'))

    await refuses(/export of production is not there/)
  })

  it('refuses when acceptance has no account to keep', async () => {
    await acceptance.database.pool.query("DELETE FROM admin_users WHERE email NOT LIKE 'beheerder-%'")

    await refuses(/no account to keep/)
  })

  it('refuses when production has a migration that this version does not know', async () => {
    await production.database.pool.query("INSERT INTO __drizzle_migrations (hash, created_at) VALUES ('made-up', 1)")

    await refuses(/migrations that this version of acceptance does not know/)
  })

  it('changes nothing when the export fails before it sends anything', async () => {
    writeProductionFiles({ MYSQLDUMP_COMMAND: program('failing', 'process.exit(3)') })

    await refuses(/export of production stopped with code 1/i)
  })

  it('reports a failed export of production by its codes only, since the log is public', async () => {
    const said = `mysqldump: Got error: 1045: "Access denied for user 'made-up'@'localhost'"`

    writeProductionFiles({
      MYSQLDUMP_COMMAND: program('denied', `console.error(${JSON.stringify(said)}); process.exit(2)`),
    })

    await refuses(/^The export of production stopped with code 1 \(error: 1045\)\.$/)
  })

  it('keeps the words of an export that fails halfway out of the log too', async () => {
    const said = `mysqldump: Got error: 2013: "Lost connection to server of 'made-up'@'localhost'"`

    writeProductionFiles({
      MYSQLDUMP_COMMAND: program(
        'halfway',
        `console.log('SELECT 1;'); console.error(${JSON.stringify(said)}); process.exitCode = 2`,
      ),
    })

    await expect(run(true)).rejects.toThrow(/^The export of production stopped with code 1 \(error: 2013\)\.$/)
    expect(lines).toContain(emptiedLine)
  })

  it('waits for a running import, and changes nothing when it keeps running', async () => {
    const { close, pool } = connect(acceptance.database.url)

    try {
      await withLock(pool, lockNameFor(acceptance.url, 'import'), 0, async () => {
        const before = await state()

        await expect(
          refreshAcceptance(env(), {
            apply: true,
            lockSeconds: 0,
            migrationsFolder: migrations,
            production: place,
            write: (line) => lines.push(line),
          }),
        ).rejects.toThrow(/import keeps running/)
        expect(await state()).toEqual(before)
      })
    } finally {
      await close()
    }
  })
})

describe('the dry run', () => {
  it('says what would happen, without an address, and changes nothing', async () => {
    const before = await state()

    await run(false)

    expect(lines).toEqual([
      'Dry run, nothing was changed.',
      'Would copy: the database of production as it is on 2027-01-10 09:30:07 UTC, exported by the version 0123456789ab that runs there, into the database of acceptance.',
      'Accounts of acceptance that stay, by number and role: 1 (owner), 2 (editor), 9 (author).',
    ])
    expect(await state()).toEqual(before)
  })
})

describe('the refresh', () => {
  beforeEach(async () => {
    await run(true)
  })

  it('keeps the accounts of the editors of acceptance, which win over an account with the same number', async () => {
    expect(
      await rows(
        acceptance,
        'SELECT id, email, role, first_name, conflict_mail, doubtful_mail, disabled_at FROM admin_users ORDER BY id',
      ),
    ).toEqual([
      {
        conflict_mail: 1,
        disabled_at: null,
        doubtful_mail: 1,
        email: 'eigenaar@example.test',
        first_name: 'Eig',
        id: 1,
        role: 'owner',
      },
      {
        conflict_mail: 0,
        disabled_at: '2026-11-01 08:00:00',
        doubtful_mail: 0,
        email: 'redactie@example.test',
        first_name: 'Red',
        id: 2,
        role: 'editor',
      },
      // Only on production: its made-up address stays, and it gets no mail.
      {
        conflict_mail: 0,
        disabled_at: null,
        doubtful_mail: 0,
        email: 'beheerder-3@example.invalid',
        first_name: 'Account 3',
        id: 3,
        role: 'author',
      },
      // Only on acceptance.
      {
        conflict_mail: 1,
        disabled_at: null,
        doubtful_mail: 0,
        email: 'proef@example.test',
        first_name: 'Proef',
        id: 9,
        role: 'author',
      },
    ])
  })

  it('brings the data of production without a fan, and what was only on acceptance is gone', async () => {
    expect(await rows(acceptance, 'SELECT day FROM daily_reports')).toEqual([{ day: '2027-01-09' }])
    expect(await rows(acceptance, 'SELECT COUNT(*) AS total FROM supporters')).toEqual([{ total: 0 }])

    const addresses = await rows(acceptance, 'SELECT email FROM admin_users')

    expect(JSON.stringify(addresses)).not.toContain('example.com')
    expect(lines.join('\n')).not.toContain('@')
  })

  it('runs the migrations that production does not have yet, and leaves no table of the copy', async () => {
    const journal = JSON.parse(readFileSync(path.join(migrations, 'meta/_journal.json'), 'utf8')) as {
      entries: unknown[]
    }

    expect(await rows(acceptance, 'SELECT COUNT(*) AS total FROM __drizzle_migrations')).toEqual([
      { total: journal.entries.length },
    ])
    expect(await rows(acceptance, "SHOW TABLES LIKE 'season\\_staff'")).toHaveLength(1)
    expect(await rows(acceptance, "SHOW TABLES LIKE 'acceptance\\_copy'")).toHaveLength(0)
    expect(lines).toContain(emptiedLine)
    expect(lines).toContainEqual(
      expect.stringMatching(/^Loaded the data of production as it was on \d{4}-\d\d-\d\d \d\d:\d\d:\d\d UTC\.$/),
    )
  })

  it('leaves production as it was', async () => {
    expect(await rows(production, 'SELECT email FROM admin_users ORDER BY id')).toEqual([
      { email: 'echte.eigenaar@example.com' },
      { email: 'echte.redactie@example.com' },
      { email: 'echte.auteur@example.com' },
    ])
    expect(await rows(production, 'SELECT COUNT(*) AS total FROM supporters')).toEqual([{ total: 1 }])
  })
})

describe('describeFailure', () => {
  it('keeps the code of a message of the database and drops what it quotes', () => {
    const client = new Error(
      "mysql stopped with code 1. It said:\nERROR 1062 (23000) at line 5: Duplicate entry 'a@example.com'",
    )

    expect(describeFailure(client)).toBe('mysql stopped with code 1. It said:\nERROR 1062 (23000) at line 5')
    expect(
      describeFailure(
        new Error('Failed query: insert … params: a@example.com', {
          cause: Object.assign(new Error('a@example.com'), { code: 'ER_DUP_ENTRY' }),
        }),
      ),
    ).toBe('The database answered with ER_DUP_ENTRY.')
  })
})

describe('the bundle of the command', () => {
  it('holds no module that runs itself when it is the entry of the bundle', () => {
    const seen = new Set<string>()
    const visit = (file: string) => {
      if (seen.has(file)) return

      seen.add(file)

      const code = readFileSync(file, 'utf8')

      expect(code, path.basename(file)).not.toMatch(/^if \(import\.meta\.main\)/m)

      for (const [, from] of code.matchAll(/^(?:import|export)(?! type)[^'\n]*?from '(\.[^']+)'/gm)) {
        visit(path.resolve(path.dirname(file), from!))
      }

      for (const [, from] of code.matchAll(/^} from '(\.[^']+)'/gm)) {
        visit(path.resolve(path.dirname(file), from!))
      }
    }

    visit(path.join(import.meta.dirname, 'refresh-acceptance-command.ts'))

    expect([...seen].map((file) => path.basename(file))).toContain('backup.ts')
  })
})
