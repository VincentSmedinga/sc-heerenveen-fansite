// Checks the workflow that refreshes acceptance with the data of production (#2543,
// .github/workflows/refresh-acceptance.yml). It is read as text, and the shell of its steps is
// run with an `ssh` of the test, to keep the rules that make it safe: started by hand with one
// choice, only the secrets of acceptance, a back-up before anything changes and no run next to
// a deploy.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, it } from 'node:test'

const read = (file) => readFileSync(new URL(`../.github/workflows/${file}`, import.meta.url), 'utf8')
const workflow = read('refresh-acceptance.yml')

/** The text of one step, from its `- ` line to the next step or comment, or the end. */
function step(name) {
  const start = workflow.search(new RegExp(`^ {6}- (?:id: \\w+\\n {8})?name: ${name}$`, 'mu'))

  assert.notEqual(start, -1, `the step ${name} is missing`)

  const rest = workflow.slice(start + 6)
  const end = rest.search(/^ {6}(?:# |- )/mu)

  return end === -1 ? rest : rest.slice(0, end)
}

const script = (name) => /run: \|\n([^]*)/u.exec(step(name))[1].replace(/^ {10}/gmu, '')

let folder

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), 'fansite-refresh-workflow-'))
})

afterEach(() => {
  rmSync(folder, { force: true, recursive: true })
})

/** Runs a step with an `ssh` that keeps its arguments, and returns what happened. */
function run(name, env, ssh = 'echo ok') {
  const program = path.join(folder, 'ssh')

  writeFileSync(program, `#!/bin/sh\nprintf '%s\\n' "$@" > "${folder}/args"\n${ssh}\n`)
  chmodSync(program, 0o755)

  const summary = path.join(folder, 'summary')

  writeFileSync(summary, '')

  const result = spawnSync('bash', ['-eo', 'pipefail', '-c', script(name)], {
    encoding: 'utf8',
    env: {
      GITHUB_REPOSITORY: 'made-up/repository',
      GITHUB_STEP_SUMMARY: summary,
      HOME: folder,
      PATH: `${folder}:${process.env['PATH']}`,
      RUNNER_TEMP: folder,
      ...env,
    },
  })
  let args = ''

  try {
    args = readFileSync(path.join(folder, 'args'), 'utf8')
  } catch {
    // The step did not start ssh.
  }

  return { args, status: result.status, summary: readFileSync(summary, 'utf8') }
}

const host = { DEPLOY_PATH: '/home/made-up/acc app', SSH_HOST: 'ssh.example.test', SSH_USER: 'made-up' }

describe('the workflow Refresh acceptance from production', () => {
  it('starts only by hand, with one choice that is nee by default', () => {
    assert.match(
      workflow,
      /\non:\n {2}workflow_dispatch:\n {4}inputs:\n {6}refresh:\n {8}default: 'nee'\n {8}description: .*\n {8}options:\n {10}- 'nee'\n {10}- 'ja'\n {8}required: true\n {8}type: choice\n\npermissions:\n {2}contents: read\n/u,
    )
    assert.doesNotMatch(
      workflow,
      /\n {2}(?:push|pull_request|schedule|workflow_run|workflow_call|repository_dispatch):/u,
    )
    assert.deepEqual([...new Set(workflow.match(/inputs\.\w+/gu))], ['inputs.refresh'])
  })

  it('has only the secrets of acceptance and pins every action', () => {
    assert.match(workflow, /\n {4}environment:\n {6}name: acceptatie\n/u)
    assert.doesNotMatch(workflow, /name: productie|PRODUCTION|productie-import|secrets\.PRODUCT/u)
    assert.deepEqual(
      [...new Set(workflow.match(/\$\{\{ secrets\.\w+/gu))].toSorted(),
      ['DEPLOY_PATH', 'SSH_HOST', 'SSH_KNOWN_HOSTS', 'SSH_PRIVATE_KEY', 'SSH_USER'].map(
        (name) => '${{ secrets.' + name,
      ),
    )

    for (const [, use] of workflow.matchAll(/uses: (.*)/gu)) {
      assert.match(use, /@[0-9a-f]{40} # v\d/u)
    }
  })

  it('never runs next to a deploy or an import of acceptance', () => {
    const group = /\nconcurrency:\n {2}cancel-in-progress: false\n {2}group: acceptance\n/u

    assert.match(workflow, group)
    assert.match(workflow, /\n {2}queue: max\n/u)
    assert.match(read('acceptance.yml'), group)
  })

  it('backs up before it changes anything, only with ja, and never skips the back-up', () => {
    const backup = step('Back up the database on the host')

    assert.match(backup, /if: steps\.secrets\.outputs\.ready == 'true' && inputs\.refresh == 'ja'\n/u)
    assert.match(backup, /run: bash scripts\/back-up-host\.sh\n/u)
    assert.match(backup, /BEFORE: refresh\n/u)
    assert.match(backup, /ENV_FILE: fansite-acceptatie\.env\n/u)
    assert.match(backup, /RETRY_DEADLINE: '0'\n/u)
    assert.ok(workflow.indexOf('name: Back up') < workflow.indexOf('name: Refresh on the host'))
    assert.doesNotMatch(workflow, /SKIP_WITHOUT_VERSION|continue-on-error|always\(\)/u)
  })

  it('only checks with nee, and changes with ja', () => {
    const dry = run('Refresh on the host', { ...host, REFRESH: 'nee' })

    assert.equal(dry.status, 0)
    assert.match(
      dry.args,
      /--env-file="\$HOME\/fansite-acceptatie\.env" \/home\/made-up\/acc\\ app\/packages\/db\/refresh-acceptance\.mjs 2>&1\n/u,
    )
    assert.match(dry.summary, /### Dry run: what would happen/u)

    const real = run('Refresh on the host', { ...host, REFRESH: 'ja' })

    assert.match(real.args, /refresh-acceptance\.mjs --apply 2>&1\n/u)
    assert.match(real.summary, /### What happened/u)
  })

  it('turns red when the command refuses, and still writes what it said', () => {
    const { status, summary } = run(
      'Refresh on the host',
      { ...host, REFRESH: 'ja' },
      "echo 'Refused: made up'; exit 1",
    )

    assert.equal(status, 1)
    assert.match(summary, /Refused: made up/u)
  })

  it('restarts the app of acceptance, and checks it, only with ja', () => {
    assert.match(step('Restart the app'), /inputs\.refresh == 'ja'/u)
    assert.match(step('Check the site'), /inputs\.refresh == 'ja'/u)
    assert.match(step('Check the site'), /check-acceptance\.js https:\/\/acc\.sc\.heerenveen\.org 60\n/u)

    const { args } = run('Restart the app', host)

    assert.match(
      args,
      /mkdir -p \/home\/made-up\/acc\\ app\/tmp && touch \/home\/made-up\/acc\\ app\/tmp\/restart\.txt\n/u,
    )
  })

  it('says how to restore only when the database was emptied', () => {
    assert.match(step('Say how to restore the back-up'), /if: failure\(\) && inputs\.refresh == 'ja'/u)

    writeFileSync(path.join(folder, 'refresh-output.txt'), 'Refused: made up\n')
    assert.match(run('Say how to restore the back-up', {}).summary, /Acceptance is as it was\./u)

    writeFileSync(
      path.join(folder, 'refresh-output.txt'),
      'Removing the data of acceptance now. From here on, a failure needs the back-up.\n',
    )

    const emptied = run('Say how to restore the back-up', {}).summary

    assert.match(emptied, /restore the back-up/u)
    assert.match(
      emptied,
      /made-up\/repository\/blob\/main\/docs\/acceptatieomgeving\.md#een-mislukte-verversing-terugzetten/u,
    )
  })
})
