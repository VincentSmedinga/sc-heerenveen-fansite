import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, it } from 'node:test'

import { failures, failureStarts } from './check-trial-import.js'

const root = path.join(import.meta.dirname, '..')
const script = path.join(import.meta.dirname, 'check-trial-import.js')
const read = (file) => readFileSync(path.join(root, file), 'utf8')

/** Runs the check on an output of the importer, as the step of the deploy does. */
function run(output) {
  const folder = mkdtempSync(path.join(tmpdir(), 'fansite-trial-import-'))

  try {
    const file = path.join(folder, 'import.txt')

    writeFileSync(file, output)

    return spawnSync(process.execPath, [script, file], { encoding: 'utf8' })
  } finally {
    rmSync(folder, { force: true, recursive: true })
  }
}

const noFeeds = 'There are no feeds to read: no source that is switched on has a feed. See `pnpm db:seed`.'

describe('the check on the trial run of the importer', () => {
  for (const line of [
    'Supporter accounts: warning, not cleaned up: database error ER_NO_SUCH_TABLE',
    'Reader messages: warning, not cleaned up (ER_NO_SUCH_TABLE)',
    'Reminders: warning, not sent: database error ER_NO_SUCH_TABLE',
    'Uitblinker: warning, windows not closed: database error ER_NO_SUCH_TABLE',
    'Doubtful mail: warning, not sent (ER_NO_SUCH_TABLE)',
    'Doubtful mail: warning, 1 line, 0 sent, 1 failed (EAUTH)',
    'Irrelevant items: warning, clean-up stopped (ER_NO_SUCH_TABLE)',
  ]) {
    it(`fails and names the line "${line}"`, () => {
      const { status, stdout } = run(`${line}\n${noFeeds}\n`)

      assert.equal(status, 1)
      assert.equal(stdout, `::error title=Trial run of the import::${line.replaceAll('%', '%25')}\n`)
    })
  }

  it('names the missing variables of an error in the same message', () => {
    const { status, stdout } = run(
      [
        'Supporter accounts: warning, not cleaned up: Environment variables are missing or invalid. See .env.example for what each one is for.',
        '- SITE_ENV is missing',
        noFeeds,
        '',
      ].join('\n'),
    )

    assert.equal(status, 1)
    assert.match(stdout, /for what each one is for\.%0A- SITE_ENV is missing\n$/u)
  })

  it('passes a warning about another site, and an output without warnings', () => {
    const output = [
      'Clubs: warning, not read from Wikidata: fetch failed',
      'Matches: warning, not imported: the page has changed',
      'Persons: warning, not read from Wikidata: fetch failed',
      noFeeds,
      '',
    ].join('\n')

    assert.deepEqual(failures(output), [])
    assert.equal(run(output).status, 0)
  })

  // A new wording in the importer would pass the check without anyone noticing.
  it('looks for the warnings as the importer writes them', () => {
    const sources = [
      'apps/importer/src/import-feeds.ts',
      'apps/importer/src/clean-up-items.ts',
      'packages/db/src/doubtful-mail.ts',
    ]
      .map(read)
      .join('')

    for (const start of failureStarts) {
      assert.ok(sources.includes(`${start},`), start)
    }
  })
})

describe('the step of the deploy that runs the importer', () => {
  const action = read('.github/actions/deploy/action.yml')
  const step = action.slice(action.indexOf('name: Run the importer from the folder'), action.indexOf('- id: secrets'))

  // The database is empty, so without it every deploy reads all of Wikipedia that is new.
  it('asks Wikipedia and Wikidata nothing', () => {
    assert.match(step, /import\.mjs" --no-wikipedia \|/u)
  })

  // Without it the clean-up of the accounts stops at the settings, and the deploy is red.
  it('says which environment it is, with no setting of the host', () => {
    assert.match(step, /\n {6}env:\n {8}SITE_ENV: local\n/u)
    assert.doesNotMatch(step, /secrets\.|inputs\./u)
  })

  it('checks the output of the importer before anything is copied', () => {
    assert.match(step, /node scripts\/check-trial-import\.js "\$RUNNER_TEMP\/import\.txt"/u)
    assert.ok(action.indexOf('check-trial-import.js') < action.indexOf('rsync -az'))
  })
})
