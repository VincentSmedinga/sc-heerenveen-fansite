import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, it } from 'node:test'

const script = path.join(import.meta.dirname, 'back-up-host.sh')
const read = (file) => readFileSync(new URL(`../.github/${file}`, import.meta.url), 'utf8')
let folder
let app

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), 'fansite-back-up-host-'))
  // A space in the path: it must reach the host as one word.
  app = path.join(folder, 'home', 'app map')
  mkdirSync(path.join(folder, 'bin'))
  mkdirSync(path.join(folder, 'home'))
})

afterEach(() => {
  rmSync(folder, { force: true, recursive: true })
})

/**
 * Runs the script with an `ssh` of the test in place of the real one. It runs the remote
 * command on this computer, with a fake Node in place of the one of the host, or fails as SSH
 * does. `version` names what of a version of the site is in the folder of the app.
 */
function run({ deadline = '0', log, node, skip = 'true', ssh, version = ['drizzle', 'backup.mjs'] } = {}) {
  const fake = (name, body) => {
    writeFileSync(path.join(folder, 'bin', name), `#!/usr/bin/env bash\n${body}\n`)
    chmodSync(path.join(folder, 'bin', name), 0o755)
  }

  if (version.length > 0) {
    mkdirSync(path.join(app, 'packages/db'), { recursive: true })
  }

  if (version.includes('drizzle')) {
    mkdirSync(path.join(app, 'packages/db/drizzle'))
  }

  if (version.includes('backup.mjs')) {
    writeFileSync(path.join(app, 'packages/db/backup.mjs'), '')
  }

  // Like Node, it fails when the file it has to run is not there.
  fake(
    'node',
    `echo "$@" > "${folder}/asked"\n[ -f "$2" ] || { echo 'Cannot find module' >&2; exit 1; }\n${node ?? "echo 'Dumped fansite to /dumps/fansite.sql.gz (1 kB).'"}`,
  )
  fake(
    'ssh',
    ssh ??
      `command="\${@: -1}"\ncommand="\${command//\\/opt\\/alt\\/alt-nodejs24\\/root\\/usr\\/bin\\/node/node}"\nHOME="${folder}/home" bash -c "$command"`,
  )

  const summary = path.join(folder, 'summary')
  // With `log`, the output goes to that file, so the fake `ssh` can read it during the run.
  const file = log ? openSync(log, 'a') : 'pipe'
  const result = spawnSync('bash', [script], {
    encoding: 'utf8',
    env: {
      BEFORE: 'deploy',
      DEPLOY_PATH: app,
      ENV_FILE: 'fansite-test.env',
      GITHUB_STEP_SUMMARY: summary,
      HOME: folder,
      PATH: `${path.join(folder, 'bin')}:${process.env.PATH}`,
      RETRY_DEADLINE: deadline,
      RETRY_PAUSE: log ? '1' : '0',
      SKIP_WITHOUT_VERSION: skip,
      SSH_HOST: 'geheime-host.example',
      SSH_KEY: 'deploy_key',
      SSH_USER: 'geheime-gebruiker',
    },
    stdio: ['ignore', file, file],
  })

  return {
    ...result,
    output: log ? readFileSync(log, 'utf8') : result.stdout + result.stderr,
    summary: existsSync(summary) ? readFileSync(summary, 'utf8') : '',
  }
}

describe('the back-up on the host', () => {
  it('runs backup.mjs of the version on the host and names the file in the summary', () => {
    const { output, status, summary } = run()

    assert.equal(status, 0, output)
    assert.equal(output, 'Dumped fansite to /dumps/fansite.sql.gz (1 kB).\n')
    assert.equal(
      summary,
      '### Back-up before the deploy\n```text\nDumped fansite to /dumps/fansite.sql.gz (1 kB).\n```\n',
    )
    assert.equal(
      readFileSync(path.join(folder, 'asked'), 'utf8').trim(),
      `--env-file=${folder}/home/fansite-test.env ${app}/packages/db/backup.mjs backup`,
    )
  })

  it('turns red when the dump fails, and names no file', () => {
    const { output, status, summary } = run({ node: "echo 'The backup failed: no space' >&2; exit 1" })

    assert.equal(status, 1)
    assert.match(output, /^The backup failed: no space$/mu)
    assert.match(output, /^::error title=No back-up::/mu)
    assert.doesNotMatch(output, /Attempt|geheim/u)
    assert.equal(summary, '')
  })

  it('turns red when a version is on the host without backup.mjs', () => {
    const { output, status } = run({ version: ['drizzle'] })

    assert.equal(status, 1)
    assert.match(output, /Cannot find module/u)
  })

  it('makes a dump when only backup.mjs is there', () => {
    const { status, summary } = run({ version: ['backup.mjs'] })

    assert.equal(status, 0)
    assert.match(summary, /Dumped/u)
  })

  it('skips the dump for the first deploy, when no version of the site is there, and says so', () => {
    const { output, status, summary } = run({ version: [] })

    assert.equal(status, 0, output)
    assert.match(output, /^::notice title=No back-up::There is no version of the site on the host yet/mu)
    assert.match(summary, /^### No back-up before the deploy\nThere is no version/u)
    assert.equal(existsSync(path.join(folder, 'asked')), false)
  })

  it('dumps with the previous version when a swap broke off and left none at the path of the app', () => {
    mkdirSync(path.join(`${app}.previous`, 'packages/db'), { recursive: true })
    writeFileSync(path.join(`${app}.previous`, 'packages/db/backup.mjs'), '')

    const { output, status } = run({ version: [] })

    assert.equal(status, 0, output)
    assert.match(
      readFileSync(path.join(folder, 'asked'), 'utf8'),
      /app map\.previous\/packages\/db\/backup\.mjs backup$/mu,
    )
  })

  it('does not use the previous version for another workflow than a deploy', () => {
    mkdirSync(path.join(`${app}.previous`, 'packages/db'), { recursive: true })
    writeFileSync(path.join(`${app}.previous`, 'packages/db/backup.mjs'), '')

    assert.equal(run({ skip: '', version: [] }).status, 1)
  })

  it('does not skip the dump for another workflow than a deploy', () => {
    const { status } = run({ skip: '', version: [] })

    assert.equal(status, 1)
  })

  it('turns red, and does not take it for a first deploy, when the connection fails', () => {
    const { output, status, summary } = run({ ssh: 'exit 255', version: [] })

    assert.equal(status, 1)
    assert.match(output, /^::error title=No back-up::/mu)
    assert.doesNotMatch(output, /no version|geheim/u)
    assert.equal(summary, '')
  })

  it('tries a failed connection again, and then makes the dump', () => {
    const { output, status, summary } = run({
      deadline: '30',
      ssh: `if [ ! -e "${folder}/tried" ]; then touch "${folder}/tried"; exit 255; fi\nprintf 'Dumped fansite.\\nbackup-exit=0\\n'`,
    })

    assert.equal(status, 0, output)
    assert.match(output, /^::warning title=Attempt failed::/mu)
    // The warning of the attempt is no part of the summary.
    assert.equal(summary, '### Back-up before the deploy\n```text\nDumped fansite.\n```\n')
  })

  it('shows the warning of a failed attempt before the next one starts', () => {
    const log = path.join(folder, 'log')
    const { status } = run({
      deadline: '30',
      log,
      ssh: `if [ ! -e "${folder}/tried" ]; then touch "${folder}/tried"; exit 255; fi\ngrep -q 'Attempt failed' "${log}" && touch "${folder}/seen"\necho 'backup-exit=0'`,
    })

    assert.equal(status, 0)
    assert.equal(existsSync(path.join(folder, 'seen')), true)
  })

  it('turns red when the connection ends before the dump says how it went', () => {
    const { status } = run({ ssh: "echo 'half'" })

    assert.equal(status, 1)
  })
})

describe('the workflows that back up', () => {
  const action = read('actions/deploy/action.yml')

  /** The text of the step that backs up, up to the next step or comment. */
  const step = (text) => {
    const start = text.indexOf('name: Back up the database on the host')

    assert.ok(start > 0)

    return text.slice(start).split(/\n\n/u)[0]
  }

  it('back up in the deploys before anything is copied, and a failure stops the deploy', () => {
    const dump = action.indexOf('run: bash scripts/back-up-host.sh')

    assert.ok(dump > 0)
    assert.ok(dump < action.indexOf('rsync -'))
    assert.ok(dump < action.indexOf('run: bash scripts/swap-on-host.sh'))
    assert.doesNotMatch(action, /continue-on-error|always\(\)|failure\(\)/u)
    assert.match(step(action), /SKIP_WITHOUT_VERSION: 'true'/u)
    assert.match(step(action), /ENV_FILE: \$\{\{ inputs\.env-file \}\}/u)
  })

  it('use the same step before a removal, which never skips and does not try again', () => {
    const workflow = read('workflows/clear-fans.yml')

    assert.ok(workflow.indexOf('actions/checkout@') < workflow.indexOf('name: Back up'))
    assert.match(step(workflow), /run: bash scripts\/back-up-host\.sh$/u)
    assert.match(step(workflow), /ENV_FILE: fansite-acceptatie\.env\n/u)
    assert.match(step(workflow), /SSH_KEY: acceptance_key\n/u)
    assert.match(step(workflow), /RETRY_DEADLINE: '0'\n/u)
    assert.doesNotMatch(workflow, /SKIP_WITHOUT_VERSION|continue-on-error|backup\.mjs backup/u)
  })

  it('keep the dump command in one place', () => {
    assert.doesNotMatch(action, /backup\.mjs backup/u)
    assert.doesNotMatch(read('actions/import/action.yml'), /backup\.mjs/u)
  })
})
