// Checks the five import workflows, the job they call first
// (.github/workflows/import-guard.yml) and the steps they share (.github/actions/import).
// The workflows are read as text, and the shell of their steps is run with an `ssh` of the
// test, to keep the rules that make them safe: a fixed choice of environment, a refusal before
// a secret is used, a back-up before anything is imported and no typed text in a command.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, it } from 'node:test'

const read = (file) => readFileSync(new URL(`../.github/${file}`, import.meta.url), 'utf8')
const action = read('actions/import/action.yml')
const guard = read('workflows/import-guard.yml')
const imports = {
  'import-old-site': { name: 'Import old site', timeout: 30 },
  'import-season': { name: 'Import season', options: '--season', season: 'required', timeout: 10 },
  'import-seasons': { name: 'Import seasons', options: '--from-season', season: 'required', timeout: 30 },
  'import-squads': { name: 'Import squads', options: '--from-squad', season: 'required', timeout: 30 },
  'import-tables': { name: 'Import tables', options: '--tables', season: 'optional', timeout: 15 },
}

/** The script of a step, without the indentation of the YAML. */
function script(text, name, indent) {
  const [, block] = /run: \|\n([^]*)/u.exec(step(text, name, indent))

  return block.replace(new RegExp(`^ {${indent + 4}}`, 'gmu'), '')
}

/** The text of one step, from its `- ` line to the next step or comment, or the end. */
function step(text, name, indent) {
  const spaces = ' '.repeat(indent)
  const start = text.search(new RegExp(`^${spaces}- (?:id: \\w+\\n${spaces}  )?name: ${name}$`, 'mu'))

  assert.notEqual(start, -1, `the step ${name} is missing`)

  const rest = text.slice(start + indent)
  const end = rest.search(new RegExp(`^${spaces}(?:# |- )`, 'mu'))

  return end === -1 ? rest : rest.slice(0, end)
}

describe('the import workflows', () => {
  for (const [file, { name, options, season, timeout }] of Object.entries(imports)) {
    const workflow = read(`workflows/${file}.yml`)

    it(`${name} starts by hand, on acceptance unless production is chosen`, () => {
      assert.match(workflow, new RegExp(`^name: ${name}$`, 'mu'))
      assert.match(
        workflow,
        /\non:\n {2}workflow_dispatch:\n {4}inputs:\n {6}environment:\n {8}default: acceptatie\n {8}description: .*\n {8}options:\n {10}- acceptatie\n {10}- productie\n {8}required: true\n {8}type: choice\n/u,
      )
    })

    it(`${name} asks the guard first, then the owner, and only then uses the secrets and the group`, () => {
      const check = workflow.slice(workflow.indexOf('\n  check:\n'), workflow.indexOf('\n  approve:\n'))
      const approve = workflow.slice(workflow.indexOf('\n  approve:\n'), workflow.indexOf('\n  import:\n'))
      const job = workflow.slice(workflow.indexOf('\n  import:\n'))

      assert.match(workflow, /\npermissions:\n {2}contents: read\n\njobs:\n/u)
      assert.match(check, /permissions:\n {6}actions: read\n {6}contents: read\n/u)
      assert.match(check, /uses: \.\/\.github\/workflows\/import-guard\.yml\n/u)
      assert.match(check, /environment: \$\{\{ inputs\.environment \}\}\n/u)
      assert.doesNotMatch(check, /secrets/u)
      // The approval: the environment with the reviewer, outside the group, without a secret.
      assert.match(approve, /\n {4}needs: check\n/u)
      assert.match(
        approve,
        /\n {4}environment:\n {6}name: \$\{\{ inputs\.environment == 'productie' && 'productie-import' \|\| 'acceptatie' \}\}\n/u,
      )
      assert.doesNotMatch(approve, /concurrency|secrets\./u)
      assert.match(job, /\n {4}needs: approve\n/u)
      assert.doesNotMatch(workflow, /\n {4}if:|always\(\)|failure\(\)|continue-on-error/u)
      assert.match(job, /\n {4}environment:\n {6}name: \$\{\{ inputs\.environment \}\}\n/u)
      assert.match(job, new RegExp(`\\n {4}timeout-minutes: ${timeout}\\n`, 'u'))
      // The group of production.yml for production, and of acceptance.yml for acceptance.
      assert.match(
        job,
        /\n {4}concurrency:\n {6}cancel-in-progress: false\n {6}group: \$\{\{ inputs\.environment == 'productie' && 'production' \|\| 'acceptance' \}\}\n {6}queue: max\n/u,
      )
      assert.doesNotMatch(workflow, /^concurrency:/mu)
    })

    it(`${name} leaves the steps on the host to the shared action, with the secrets of its job`, () => {
      assert.ok(workflow.indexOf('actions/checkout@') < workflow.indexOf('uses: ./.github/actions/import'))
      assert.match(workflow, /\n {10}environment: \$\{\{ inputs\.environment \}\}\n {10}options: /u)

      for (const secret of ['DEPLOY_PATH', 'SSH_HOST', 'SSH_KNOWN_HOSTS', 'SSH_PRIVATE_KEY', 'SSH_USER']) {
        const input = secret.toLowerCase().replaceAll('_', '-')

        assert.ok(workflow.includes(`          ${input}: \${{ secrets.${secret} }}\n`), input)
      }

      assert.doesNotMatch(workflow, /ssh -|back-up-host|fansite-\w+\.env/u)

      if (options) {
        assert.ok(workflow.includes(`options: ${options}\n`))
        assert.ok(workflow.includes(`season-check: ${season}\n`))
        assert.ok(workflow.includes('season: ${{ inputs.season }}\n'))
        assert.doesNotMatch(workflow, /back-up:/u)
      }
    })
  }

  it('pin every action to a full commit, and put no input or secret in a command', () => {
    for (const text of [action, guard, ...Object.keys(imports).map((file) => read(`workflows/${file}.yml`))]) {
      for (const [, used] of text.matchAll(/uses: (\S+)/gu)) {
        assert.match(used, /^\.\/|@[0-9a-f]{40}$/u)
      }

      for (const [, command] of text.matchAll(/^ +(?:- )?run: (\|\n(?:(?: {8,}.*)?\n)+|.*)/gmu)) {
        assert.doesNotMatch(command, /\$\{\{/u)
      }
    }
  })

  it('leave the removal of the input of Fans on acceptance only', () => {
    const clear = read('workflows/clear-fans.yml')

    assert.match(clear, /\n {6}name: acceptatie\n/u)
    assert.match(clear, /\n {2}group: acceptance\n/u)
    assert.doesNotMatch(clear, /productie|inputs\.environment|actions\/import/u)
  })
})

describe('the guard of the imports', () => {
  it('has no environment and no secret', () => {
    assert.match(guard, /\non:\n {2}workflow_call:\n/u)
    assert.match(guard, /\npermissions:\n {2}actions: read\n {2}contents: read\n/u)
    assert.match(guard, /ENVIRONMENT: \$\{\{ inputs\.environment \}\}\n/u)
    assert.match(guard, /run: node scripts\/deploy-guard\.js import\n$/u)
    assert.doesNotMatch(guard, /secrets\.|\n {4}environment:/u)
  })
})

describe('the steps the imports share', () => {
  const names = [
    'Check that this is no re-run on production',
    'Check the season',
    'Check the secrets',
    'Set up SSH',
    'Back up the database on the host',
  ]

  it('check the season and the secrets, set up SSH and back up before they import', () => {
    const places = [...names, 'Import on the host'].map((name) =>
      action.search(new RegExp(`^ {4}(?:- | {2})name: ${name}$`, 'mu')),
    )

    assert.ok(places.every((place) => place > 0))
    assert.deepEqual(
      places,
      places.toSorted((a, b) => a - b),
    )
    assert.doesNotMatch(action, /continue-on-error|always\(\)|failure\(\)|SKIP_WITHOUT_VERSION/u)

    for (const name of ['Set up SSH', 'Back up the database on the host', 'Import on the host']) {
      assert.match(step(action, name, 4), /if: steps\.secrets\.outputs\.ready == 'true'/u, name)
    }
  })

  it('take the settings, the guide and the back-up from the environment that was chosen', () => {
    const secrets = step(action, 'Check the secrets', 4)
    const backUp = step(action, 'Back up the database on the host', 4)

    assert.match(secrets, /GUIDE: \$\{\{ inputs\.environment == 'productie' && 'docs\/productie\.md' \|\|/u)
    assert.match(secrets, /WHAT: Import\n/u)
    assert.match(secrets, /run: node scripts\/deploy-guard\.js secrets\n/u)
    assert.match(backUp, /inputs\.back-up != 'false'\n/u)
    assert.match(backUp, /ENV_FILE: fansite-\$\{\{ inputs\.environment \}\}\.env\n/u)
    assert.match(backUp, /RETRY_DEADLINE: '0'\n/u)
    assert.match(backUp, /run: bash scripts\/back-up-host\.sh\n+$/u)
    assert.match(action, /\n {2}back-up:\n {4}description: .*\n {4}default: 'true'\n/u)
  })

  describe('in a shell', () => {
    let folder

    beforeEach(() => {
      folder = mkdtempSync(path.join(tmpdir(), 'fansite-import-'))
      // Writes the remote command and fails as asked.
      writeFileSync(
        path.join(folder, 'ssh'),
        `#!/usr/bin/env bash\nprintf '%s' "\${@: -1}" > "${folder}/command"\necho 'Matches: 1 new'\nexit "\${SSH_EXIT:-0}"\n`,
      )
      chmodSync(path.join(folder, 'ssh'), 0o755)
    })

    afterEach(() => rmSync(folder, { force: true, recursive: true }))

    const bash = (body, env) => {
      const summary = path.join(folder, 'summary')
      const output = path.join(folder, 'output')

      writeFileSync(summary, '')
      writeFileSync(output, '')

      const result = spawnSync('bash', ['-eo', 'pipefail', '-c', body], {
        encoding: 'utf8',
        env: {
          ...env,
          GITHUB_OUTPUT: output,
          GITHUB_STEP_SUMMARY: summary,
          PATH: `${folder}:${process.env.PATH}`,
          RUNNER_TEMP: folder,
        },
      })

      return { ...result, outputs: readFileSync(output, 'utf8'), summary: readFileSync(summary, 'utf8') }
    }
    const run = (env) =>
      bash(script(action, 'Import on the host', 4), {
        DEPLOY_PATH: '/home/account/an app',
        ENV_FILE: 'fansite-productie.env',
        SSH_HOST: 'host.example',
        SSH_USER: 'account',
        ...env,
      })
    const command = () => readFileSync(path.join(folder, 'command'), 'utf8')
    const node = '/opt/alt/alt-nodejs24/root/usr/bin/node --env-file="$HOME/fansite-productie.env" '

    it('runs the importer of the chosen environment, with the path and the season as one word each', () => {
      assert.equal(run({ OPTIONS: '--season', SEASON: '2025/26', SEASON_CHECK: 'required' }).status, 0)
      assert.equal(command(), `${node}/home/account/an\\ app/apps/importer/import.mjs --season 2025/26`)

      run({ OPTIONS: '--tables', SEASON: '', SEASON_CHECK: 'optional' })
      assert.match(command(), /import\.mjs --tables ''$/u)

      run({ OPTIONS: '--old-site --report', SEASON_CHECK: '' })
      assert.match(command(), /import\.mjs --old-site --report$/u)
    })

    it('refuses a re-run on production, and no first run or re-run on acceptance', () => {
      const check = (ENVIRONMENT, ATTEMPT) =>
        bash(script(action, 'Check that this is no re-run on production', 4), { ATTEMPT, ENVIRONMENT }).status

      assert.equal(check('productie', '1'), 0)
      assert.equal(check('productie', '2'), 1)
      assert.equal(check('acceptatie', '2'), 0)
    })

    it('refuses options that are not of a workflow', () => {
      assert.equal(run({ OPTIONS: '--season; rm -rf /' }).status, 1)
      assert.throws(command)
    })

    it('shows the report and the status in the summary, and keeps the exit code', () => {
      assert.equal(run({ OPTIONS: '--old-site', SUMMARY: '' }).summary, '')
      assert.equal(run({ OPTIONS: '--old-site --report', SUMMARY: 'markdown' }).summary, 'Matches: 1 new\n')

      const status = run({ OPTIONS: '--status', SSH_EXIT: '3', SUMMARY: 'text' })

      assert.equal(status.status, 3)
      assert.equal(status.summary, '```text\nMatches: 1 new\n```\n')
    })

    it('takes a season like 2025/26, and an empty one only where it is optional', () => {
      const check = (CHECK, SEASON) => bash(script(action, 'Check the season', 4), { CHECK, SEASON }).status

      assert.equal(check('required', '2025/26'), 0)
      assert.equal(check('optional', '1998/99'), 0)
      assert.equal(check('optional', ''), 0)
      assert.equal(check('required', ''), 1)
      assert.equal(check('required', '2025/26; rm'), 1)
      assert.equal(check('optional', '2025'), 1)
    })

    it('backs up for an import of the old site, and not for its report or status', () => {
      const workflow = read('workflows/import-old-site.yml')
      const check = (ACTION) => bash(script(workflow, 'Check the action', 6), { ACTION })

      assert.match(workflow, /\n {6}action:\n {8}default: import\n/u)
      assert.match(workflow, /\n {8}options:\n {10}- import\n {10}- report\n {10}- status\n/u)
      assert.equal(check('import').outputs, 'options=--old-site\nback-up=true\nsummary=\n')
      assert.equal(check('report').outputs, 'options=--old-site --report\nback-up=false\nsummary=markdown\n')
      assert.equal(check('status').outputs, 'options=--status\nback-up=false\nsummary=text\n')
      assert.equal(check('import; rm').status, 1)

      for (const name of ['options', 'back-up', 'summary']) {
        assert.ok(workflow.includes(`${name}: \${{ steps.action.outputs.${name} }}\n`), name)
      }
    })
  })
})
