// Checks scripts/deploy-guard.js, which stands between a deploy and `rsync --delete`, and that
// the workflows of the deploys use it in the right order.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, it } from 'node:test'

import { checkImport, checkNewer, checkSecrets, checkTarget, pathProblem, requiredSecrets } from './deploy-guard.js'

const script = path.join(import.meta.dirname, 'deploy-guard.js')
const read = (file) => readFileSync(new URL(`../.github/${file}`, import.meta.url), 'utf8')

const home = '/home/account'
const production = `${home}/domains/sc.heerenveen.org`
const acceptance = `${home}/domains/acc.sc.heerenveen.org`

describe('the paths of a deploy to production', () => {
  const problem = (deployPath, documentRoot) => pathProblem({ deployPath, documentRoot, environment: 'productie' })

  it('takes a folder of the app and the document root of sc.heerenveen.org', () => {
    assert.equal(problem(`${production}/app`, `${production}/public_html`), undefined)
    assert.equal(problem(`${production}/apps/site`), undefined)
  })

  for (const [what, deployPath] of [
    ['an empty path', ''],
    ['no path', undefined],
    ['the folder of acceptance', `${acceptance}/app`],
    ['the forum', `${home}/domains/forum.heerenveen.org/public_html`],
    ['a name that only starts the same', `${home}/domains/sc.heerenveen.org.old/app`],
    ['a name that only ends the same', `${home}/domains/oldsc.heerenveen.org/app`],
    ['the folder of the domain itself', production],
    ['the folder of the domain with a slash', `${production}/`],
    ['a slash at the end', `${production}/app/`],
    ['a double slash', `${production}//app`],
    ['a double slash in front', `/${production}/app`],
    ['a way up', `${production}/../acc.sc.heerenveen.org/app`],
    ['a way up at the end', `${production}/app/..`],
    ['a dot', `${production}/./app`],
    ['a second folder called domains', `${home}/domains/acc.sc.heerenveen.org/domains/sc.heerenveen.org/app`],
    ['a relative path', 'domains/sc.heerenveen.org/app'],
    ['a home sign', '~/domains/sc.heerenveen.org/app'],
    ['a space', `${production}/my app`],
    ['a second line', `${production}/app\n${acceptance}`],
    ['a command', `${production}/app;rm`],
    ['public_html', `${production}/public_html`],
    ['a folder in public_html', `${production}/public_html/app`],
    ['private_html, which is a link to public_html', `${production}/private_html`],
  ]) {
    it(`refuses ${what} as DEPLOY_PATH`, () => {
      assert.match(problem(deployPath), /^DEPLOY_PATH /u)
    })
  }

  for (const [what, documentRoot] of [
    ['the one of acceptance', `${acceptance}/public_html`],
    ['one with a slash at the end', `${production}/public_html/`],
    ['another folder of production', `${production}/app`],
    ['a folder below public_html', `${production}/public_html/sub`],
    ['a folder between the domain and public_html', `${production}/x/sc.heerenveen.org/public_html`],
    ['a second public_html', `${production}/public_html/sc.heerenveen.org/public_html`],
    ['a way up', `${production}/../sc.heerenveen.org/public_html`],
    ['a name that only starts the same', `${home}/domains/sc.heerenveen.org.old/public_html`],
  ]) {
    it(`refuses ${what} as DOCUMENT_ROOT`, () => {
      assert.match(problem(`${production}/app`, documentRoot), /^DOCUMENT_ROOT /u)
    })
  }
})

describe('the paths of a deploy to acceptance', () => {
  const problem = (documentRoot) =>
    pathProblem({ deployPath: `${acceptance}/app`, documentRoot, environment: 'acceptatie' })

  it('takes its own document root, or none', () => {
    assert.equal(problem(`${acceptance}/public_html`), undefined)
    assert.equal(problem(''), undefined)
  })

  for (const documentRoot of [
    `${production}/public_html`,
    `${acceptance}/public_html/`,
    `${home}/../domains/acc.sc.heerenveen.org/public_html`,
    'domains/acc.sc.heerenveen.org/public_html',
  ]) {
    it(`refuses ${documentRoot}`, () => {
      assert.match(problem(documentRoot), /^DOCUMENT_ROOT /u)
    })
  }

  it('takes a folder of its own below the domain as DEPLOY_PATH', () => {
    assert.equal(pathProblem({ deployPath: `${acceptance}/app`, environment: 'acceptatie' }), undefined)
  })

  for (const [what, deployPath] of [
    ['nothing', ''],
    ['the folder of production', `${production}/app`],
    ['the folder of the domain itself', acceptance],
    ['a slash at the end', `${acceptance}/app/`],
    ['a way up', `${acceptance}/app/..`],
    ['a relative path', 'domains/acc.sc.heerenveen.org/app'],
    ['public_html', `${acceptance}/public_html`],
    ['private_html', `${acceptance}/private_html`],
    ['a second line', `${acceptance}/app\n/`],
  ]) {
    it(`refuses ${what} as DEPLOY_PATH`, () => {
      assert.match(
        pathProblem({ deployPath, environment: 'acceptatie' }),
        /^DEPLOY_PATH in the environment acceptatie /u,
      )
    })
  }

  it('refuses an environment it does not know', () => {
    assert.match(pathProblem({ deployPath: `${production}/app`, environment: 'test' }), /no environment/u)
  })
})

describe('the secrets of a deploy', () => {
  const secrets = {
    DEPLOY_PATH: `${production}/app`,
    DOCUMENT_ROOT: `${production}/public_html`,
    ENVIRONMENT: 'productie',
    GUIDE: 'docs/productie.md',
    SSH_HOST: 'host.example',
    SSH_KNOWN_HOSTS: 'host.example ssh-ed25519 AAAA',
    SSH_PRIVATE_KEY: 'a-made-up-key',
    SSH_USER: 'account',
  }

  it('lets the deploy go on when all are there', () => {
    assert.deepEqual(checkSecrets(secrets), { code: 0, lines: [], ready: true })
  })

  for (const name of requiredSecrets) {
    it(`skips the deploy, green, without ${name}, whatever the paths hold`, () => {
      const result = checkSecrets({ ...secrets, DOCUMENT_ROOT: 'nonsense', [name]: '' })

      assert.equal(result.code, 0)
      assert.equal(result.ready, false)
      assert.deepEqual(result.lines, [
        `::notice title=Deploy skipped::${name} is not set in the environment productie. See docs/productie.md.`,
      ])
    })
  }

  it('goes on without DOCUMENT_ROOT', () => {
    assert.equal(checkSecrets({ ...secrets, DOCUMENT_ROOT: '' }).ready, true)
  })

  it('stops the run on a wrong path, and never prints a value of a secret', () => {
    const result = checkSecrets({ ...secrets, DEPLOY_PATH: `${acceptance}/app` })

    assert.equal(result.code, 1)
    assert.equal(result.ready, false)
    assert.match(result.lines.join(), /^::error title=Deploy stopped::DEPLOY_PATH .* See docs\/productie\.md\.$/u)
    assert.doesNotMatch(result.lines.join(), /acc\.sc|account|host\.example|made-up/u)
  })

  it('names an import as such, and keeps an import of production to the folder of production', () => {
    const skipped = checkSecrets({ ...secrets, SSH_HOST: '', WHAT: 'Import' })
    const stopped = checkSecrets({ ...secrets, DEPLOY_PATH: `${acceptance}/app`, DOCUMENT_ROOT: '', WHAT: 'Import' })

    assert.match(skipped.lines.join(), /^::notice title=Import skipped::/u)
    assert.match(stopped.lines.join(), /^::error title=Import stopped::DEPLOY_PATH /u)
    assert.equal(stopped.code, 1)
  })

  it('writes the outcome for the steps after it, as the workflow runs it', () => {
    const folder = mkdtempSync(path.join(tmpdir(), 'guard-'))
    const output = path.join(folder, 'output')
    const run = (env) =>
      spawnSync(process.execPath, [script, 'secrets'], {
        encoding: 'utf8',
        env: { ...env, GITHUB_OUTPUT: output },
      })

    writeFileSync(output, '')
    assert.equal(run(secrets).status, 0)
    assert.equal(run({ ...secrets, SSH_HOST: '' }).status, 0)
    assert.equal(run({ ...secrets, DEPLOY_PATH: '/srv/elsewhere' }).status, 1)
    assert.equal(readFileSync(output, 'utf8'), 'ready=true\nready=false\n')
    assert.equal(spawnSync(process.execPath, [script, 'nonsense']).status, 2)
    rmSync(folder, { force: true, recursive: true })
  })
})

describe('with a repository of commits on main', () => {
  let folder
  const git = (...args) =>
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.org', ...args], {
      cwd: folder,
      encoding: 'utf8',
      stdio: 'pipe',
    }).trim()
  const commit = (message) => {
    git('commit', '--quiet', '--no-verify', '--allow-empty', '-m', message)

    return git('rev-parse', 'HEAD')
  }
  let one
  let two
  let three

  // A `gh` of the test. It writes what it is asked, and answers each question with a file.
  // The first pattern that fits answers.
  const gh = (answers = {}) => {
    const file = path.join(folder, 'gh')
    const cases = Object.entries(answers)
      .map(([part, answer]) => `  *${part}*) ${answer} ;;`)
      .join('\n')

    writeFileSync(file, `#!/usr/bin/env bash\necho "$@" >> "${folder}/asked"\ncase "$2" in\n${cases}\nesac\n`)
    chmodSync(file, 0o755)
  }
  const asked = () => readFileSync(path.join(folder, 'asked'), 'utf8')
  const echo = (rows) => `printf '%s\\n' ${rows.map((row) => `'${row}'`).join(' ')}`
  // What the filter of the script leaves of an answer: the total, and a row for each run.
  const lines = (shas) => echo([`total ${shas.length}`, ...shas.map((sha) => `${sha} completed success`)])
  const env = (extra) => ({ GITHUB_REPOSITORY: 'owner/repository', PATH: `${folder}:${process.env.PATH}`, ...extra })

  beforeEach(() => {
    folder = mkdtempSync(path.join(tmpdir(), 'guard-main-'))
    git('init', '--initial-branch=main', '--quiet')
    one = commit('one')
    two = commit('two')
    three = commit('three')
    // What a checkout with the whole history has.
    git('update-ref', 'refs/remotes/origin/main', 'HEAD')
  })

  afterEach(() => rmSync(folder, { force: true, recursive: true }))

  describe('the commit that goes to production', () => {
    // `acceptance` and `ci` are the successful runs of main. `running`, `failed` and `missing`
    // say what GitHub answers about a commit of which it names no success.
    const target = ({ acceptance = [], byCommit = {}, ci = [], ...extra }) => {
      const answers = {}

      for (const [workflow, shas] of [
        ['acceptance.yml', acceptance],
        ['ci.yml', ci],
      ]) {
        for (const sha of [one, two, three]) {
          const rows = byCommit[workflow]?.[sha] ?? (shas.includes(sha) ? ['completed success'] : ['in_progress null'])

          answers[`${workflow}*head_sha=${sha}`] = echo([`total ${rows.length}`, ...rows.map((row) => `${sha} ${row}`)])
        }

        answers[workflow] = lines(shas)
      }

      gh(answers)

      return checkTarget(env({ EVENT: 'workflow_run', ...extra }), { cwd: folder })
    }
    // The run that a finished workflow of `sha` starts.
    const after = (workflow, sha) => ({ TRIGGER_COMMIT: sha, TRIGGER_WORKFLOW: `.github/workflows/${workflow}` })

    it('is the commit that started the run, once both workflows have passed it', () => {
      const result = target({ acceptance: [two, one], ci: [two, one], ...after('ci.yml', two) })

      assert.deepEqual([result.code, result.commit], [0, two])
    })

    it('asks for successful runs on main, and not for those of pull requests or forks', () => {
      target({ acceptance: [one], ci: [one] })

      for (const workflow of ['acceptance.yml', 'ci.yml']) {
        assert.ok(
          asked().includes(
            `api repos/owner/repository/actions/workflows/${workflow}/runs?branch=main&per_page=100&status=success --jq `,
          ),
        )
      }

      assert.match(asked(), /\(\.event == "push" or \.event == "workflow_dispatch"\)/u)
      assert.match(asked(), /\.head_repository\.full_name == "owner\/repository"/u)
    })

    it('logs what GitHub answered about each workflow', () => {
      const result = target({ acceptance: [two, one], ci: [] })

      assert.match(
        result.lines.join('\n'),
        new RegExp(`acceptance\\.yml: total 2, 2 .*${two.slice(0, 9)} completed success`, 'u'),
      )
      assert.match(result.lines.join('\n'), /ci\.yml: total 0, 0 /u)
    })

    for (const [what, workflow, other] of [
      ['only acceptance passed', 'acceptance.yml', 'ci.yml'],
      ['only CI passed', 'ci.yml', 'acceptance.yml'],
    ]) {
      for (const [state, rows] of [
        ['runs', ['in_progress null']],
        ['waits', ['pending null']],
        ['failed', ['completed failure']],
      ]) {
        it(`is nothing, green, while ${what} for the commit that started the run and the other ${state}`, () => {
          const passed =
            workflow === 'ci.yml' ? { acceptance: [one], ci: [two, one] } : { acceptance: [two, one], ci: [one] }
          const result = target({ ...passed, byCommit: { [other]: { [two]: rows } }, ...after(workflow, two) })

          assert.deepEqual([result.code, result.commit], [0, ''])
          assert.match(result.lines.join(), /::notice title=Nothing deployed::.*not both/u)
        })
      }
    }

    it('stops red when GitHub lists no run of the other workflow for the commit', () => {
      const result = target({ byCommit: { 'acceptance.yml': { [two]: [] } }, ci: [two], ...after('ci.yml', two) })

      assert.deepEqual([result.code, result.commit], [1, ''])
      assert.match(result.lines.join(), /::error title=Deploy refused::GitHub lists no run of acceptance\.yml/u)
    })

    it('takes the commit when only the list of all runs lacks the newest ones', () => {
      const result = target({
        acceptance: [one],
        byCommit: { 'acceptance.yml': { [two]: ['completed success'] } },
        ci: [one],
        ...after('ci.yml', two),
      })

      assert.equal(result.commit, two)
    })

    it('trusts the event for the workflow that started the run, whatever GitHub answers', () => {
      const result = target({ acceptance: [two], byCommit: { 'ci.yml': { [two]: [] } }, ...after('ci.yml', two) })

      assert.equal(result.commit, two)
    })

    it('is nothing for a run of an older commit, whether its checks finish late or it runs again', () => {
      const result = target({ acceptance: [three, one], ci: [one, three], ...after('ci.yml', one) })

      assert.deepEqual([result.code, result.commit], [0, ''])
      assert.match(result.lines.join(), /newer commit/u)
    })

    const deployJob = (found, checks) => target({ FOUND_COMMIT: found, ...checks })

    it('is, in the deploy job, the commit of the first job when GitHub names none', () => {
      // What happened on 2 January 2027: the second question got an empty answer.
      const first = target({ acceptance: [two, one], ci: [two, one], ...after('ci.yml', two) })
      const second = deployJob(first.commit, {})

      assert.deepEqual([second.code, second.commit], [0, two])
    })

    it('is, in the deploy job, the commit of the first job when GitHub does not answer', () => {
      gh({ 'acceptance.yml': 'exit 1', 'ci.yml': 'exit 1' })

      const result = checkTarget(env({ EVENT: 'workflow_run', FOUND_COMMIT: two }), { cwd: folder })

      assert.deepEqual([result.code, result.commit], [0, two])
      assert.match(result.lines.join(), /gave no answer/u)
    })

    it('is, in the deploy job, a newer commit that passed, in the order of main and not of the runs', () => {
      // Merged quickly after each other: three has not passed CI yet, and the checks of one
      // finished last.
      assert.equal(deployJob(one, { acceptance: [one, three, two], ci: [one, two] }).commit, two)
    })

    it('never takes, in the deploy job, a commit older than that of the first job', () => {
      assert.equal(deployJob(two, { acceptance: [one], ci: [one] }).commit, two)
    })

    it('stops red in the deploy job when the commit of the first job is not on main', () => {
      const result = deployJob('f'.repeat(40), {})

      assert.deepEqual([result.code, result.commit], [1, ''])
    })

    it('is nothing, green, in the deploy job when the deploys were turned off meanwhile', () => {
      const result = deployJob(two, { PAUSE: 'uit' })

      assert.deepEqual([result.code, result.commit], [0, ''])
    })

    it('ignores a commit that passed and is not on main', () => {
      git('checkout', '--quiet', '-b', 'beside')

      const beside = commit('beside')

      assert.equal(target({ acceptance: [beside, one], ci: [beside, one], EVENT: 'workflow_dispatch' }).commit, one)
    })

    it('is nothing, green, while the deploys are off', () => {
      const result = target({ acceptance: [three], ci: [three], PAUSE: 'uit' })

      assert.deepEqual([result.code, result.commit], [0, ''])
      assert.match(result.lines.join(), /PRODUCTIE_DEPLOYS is uit/u)
      assert.throws(asked)
    })

    it('goes on with aan, and stops red on any other value', () => {
      const run = { acceptance: [three], ci: [three], ...after('ci.yml', three) }

      assert.equal(target({ ...run, PAUSE: 'aan' }).commit, three)
      assert.equal(target({ ...run, PAUSE: 'Uit' }).code, 1)
    })

    const byHand = (COMMIT, checks = { acceptance: [two, one], ci: [two, one] }) =>
      target({ ...checks, COMMIT, EVENT: 'workflow_dispatch', PAUSE: 'uit' })

    it('is the typed commit by hand, also an earlier one and while the deploys are off', () => {
      assert.equal(byHand(one).commit, one)
      assert.equal(byHand(one.slice(0, 7)).commit, one)
      assert.match(asked(), new RegExp(`per_page=100&head_sha=${one} `, 'u'))
    })

    it('is the typed commit in the deploy job too, without asking GitHub again', () => {
      const result = deployJob(one, { COMMIT: one.slice(0, 7), EVENT: 'workflow_dispatch' })

      assert.equal(result.commit, one)
      assert.throws(asked)
    })

    it('is the newest commit that passed by hand without one', () => {
      assert.equal(byHand('').commit, two)
    })

    it('stops red by hand without one when GitHub names no commit', () => {
      const result = byHand('', {})

      assert.equal(result.code, 1)
      assert.match(result.lines.join(), /names no commit/u)
    })

    it('refuses by hand a commit that did not pass', () => {
      const result = byHand(three)

      assert.equal(result.code, 1)
      assert.match(result.lines.join(), /::error title=Deploy refused::.*not both succeeded/u)
    })

    it('refuses by hand what is not one commit on main', () => {
      git('checkout', '--quiet', '-b', 'beside')

      const beside = commit('beside')

      for (const typed of [beside, 'main', 'HEAD~1', one.slice(0, 6), `${one} ; rm`, 'f'.repeat(40)]) {
        const result = byHand(typed, { acceptance: [beside, one], ci: [beside, one] })

        assert.deepEqual([result.code, result.commit], [1, ''], typed)
        assert.match(result.lines.join(), /not one commit on main/u)
      }
    })

    it('deploys nothing and stops red when GitHub does not say, in the first job', () => {
      gh({ 'acceptance.yml': 'exit 1' })

      for (const extra of [{ EVENT: 'workflow_run' }, { COMMIT: one, EVENT: 'workflow_dispatch' }]) {
        const result = checkTarget(env(extra), { cwd: folder })

        assert.deepEqual([result.code, result.commit], [1, ''])
      }
    })

    it('stops red when GitHub gives the lists but no answer about the commit', () => {
      // Patterns that fit one question each, because lint sorts the keys.
      gh({
        'acceptance.yml*status=success': lines([one]),
        'ci.yml*status=success': lines([two, one]),
        head_sha: 'exit 1',
      })

      const result = checkTarget(
        env({ EVENT: 'workflow_run', TRIGGER_COMMIT: two, TRIGGER_WORKFLOW: '.github/workflows/ci.yml' }),
        { cwd: folder },
      )

      assert.deepEqual([result.code, result.commit], [1, ''])
      assert.match(result.lines.join(), /GitHub did not say whether acceptance\.yml passed/u)
    })

    it('stops red when the commit that started the run is not on main', () => {
      const result = target({ acceptance: [one], ci: [one], ...after('ci.yml', 'f'.repeat(40)) })

      assert.deepEqual([result.code, result.commit], [1, ''])
      assert.match(result.lines.join(), /started this run is not on main/u)
    })

    it('writes the commit for the steps after it, as the workflow runs it', () => {
      const output = path.join(folder, 'output')

      gh({ 'acceptance.yml': lines([three]), 'ci.yml': lines([three]) })
      writeFileSync(output, '')

      const result = spawnSync(process.execPath, [script, 'target'], {
        cwd: folder,
        env: env({ EVENT: 'workflow_run', FOUND_COMMIT: three, GITHUB_OUTPUT: output }),
      })

      assert.equal(result.status, 0)
      assert.equal(readFileSync(output, 'utf8'), `commit=${three}\n`)
    })
  })

  describe('an automatic deploy over the version on the host', () => {
    const over = (release, checkout) => {
      git('checkout', '--quiet', checkout)

      return checkNewer({ HOST_RELEASE: release }, { cwd: folder })
    }

    it('goes on over an older commit, the same one, and a host without the file', () => {
      assert.equal(over(`${one}-123-1\n`, two).code, 0)
      assert.equal(over(`${two}-123-1`, two).code, 0)
      assert.equal(over('', one).code, 0)
    })

    it('stops red when the host has a newer commit', () => {
      const result = over(`${three}-123-1`, two)

      assert.equal(result.code, 1)
      assert.match(result.lines.join(), /^::error title=Deploy refused::production has a newer commit/u)
    })

    for (const [what, release] of [
      ['a commit that is not here', `${'f'.repeat(40)}-123-1`],
      ['something else', 'nonsense'],
    ]) {
      it(`stops red when the host has ${what}`, () => {
        const result = over(release, three)

        assert.equal(result.code, 1)
        assert.match(result.lines.join(), /not known here/u)
      })
    }
  })

  describe('an import', () => {
    const run = ({ environment = 'productie', ref = 'refs/heads/main', reviewers = 'echo 1', runs = 'true' } = {}) => {
      gh({ 'environments/productie-import': reviewers, 'production.yml': runs })

      return checkImport(env({ ENVIRONMENT: environment, GITHUB_REF: ref }))
    }

    it('takes every ref on acceptance, and asks GitHub nothing', () => {
      assert.deepEqual(run({ environment: 'acceptatie', ref: 'refs/heads/other', reviewers: 'exit 1' }), {
        code: 0,
        lines: [],
      })
      assert.throws(asked)
    })

    it('takes main on production while no deploy runs or waits', () => {
      assert.equal(run().code, 0)
      assert.match(asked(), /actions\/workflows\/production\.yml\/runs\?per_page=100 --jq .*status != "completed"/u)
    })

    it('refuses a branch or a tag on production, and says what to choose', () => {
      for (const ref of ['refs/heads/other', 'refs/tags/v1.2.3']) {
        const result = run({ ref })

        assert.equal(result.code, 1)
        assert.match(result.lines.join(), /^::error title=Import refused::.*starts from main.*Use workflow from/u)
      }
    })

    it('refuses production without a required reviewer on the environment of the approval', () => {
      for (const reviewers of ['echo 0', 'exit 1', 'true']) {
        const result = run({ reviewers })

        assert.equal(result.code, 1, reviewers)
        assert.match(result.lines.join(), /productie-import has no required reviewer/u)
      }
    })

    it('refuses production while a deploy runs or waits, or when GitHub does not say', () => {
      const busy = run({ runs: "echo 'https://github.example/run/1'" })
      const unknown = run({ runs: 'exit 1' })

      assert.equal(busy.code, 1)
      assert.match(busy.lines.join(), /a deploy to production is running or waiting/u)
      assert.equal(unknown.code, 1)
      assert.match(unknown.lines.join(), /did not say/u)
    })

    it('refuses an environment it does not know', () => {
      assert.match(run({ environment: 'test' }).lines.join(), /no environment/u)
    })
  })
})

describe('the workflows of the deploys', () => {
  const action = read('actions/deploy/action.yml')
  const production = read('workflows/production.yml')
  const release = read('workflows/release.yml')
  const [gate, deploy] = production.split('\n  deploy:\n')

  it('check the secrets and the paths before anything connects to the host', () => {
    const guard = action.indexOf('run: node scripts/deploy-guard.js secrets')

    assert.ok(guard > 0)

    for (const connects of [
      '~/.ssh/deploy_key',
      'rsync -',
      'ssh -p',
      'back-up-host.sh',
      'swap-on-host.sh',
      'check-sources.js h',
      'check-production.js h',
      'check-host-mail.sh',
    ]) {
      assert.ok(action.indexOf(connects) > guard, connects)
    }
  })

  it('run every step that touches the host only when the secrets are there', () => {
    const after = action.slice(action.indexOf('run: node scripts/deploy-guard.js secrets'))
    const steps = after.split(/^ {4}- /mu).slice(1)

    assert.equal(steps.length, 9)

    for (const step of steps) {
      assert.match(step, /^ {6}if: steps\.secrets\.outputs\.ready == 'true'/mu, step.split('\n')[0])
    }
  })

  it('check for a newer version on the host before the dump, for an automatic deploy to production', () => {
    const newer = action.indexOf('node scripts/deploy-guard.js newer')

    assert.ok(newer > 0 && newer < action.indexOf('run: bash scripts/back-up-host.sh'))
    assert.match(action, /if: steps\.secrets\.outputs\.ready == 'true' && inputs\.newer-only == 'true'\n/u)
    assert.match(deploy, /newer-only: \$\{\{ github\.event_name != 'workflow_dispatch' \}\}\n/u)
    assert.doesNotMatch(read('workflows/acceptance.yml'), /newer-only/u)
  })

  it('name the commit that was built, and never that of the run', () => {
    assert.doesNotMatch(action, /github\.sha \}\}/u)
    assert.match(action, /git rev-parse HEAD/u)
  })

  it('check last that the importer can mail, with the file of the cron job of each environment', () => {
    assert.ok(action.trimEnd().endsWith('run: bash scripts/check-host-mail.sh'))
    assert.match(read('workflows/acceptance.yml'), /^ {10}env-file: fansite-acceptatie\.env$/mu)
    assert.match(production, /^ {10}env-file: fansite-productie\.env$/mu)
  })

  it('deploy production after acceptance or CI on main, or by hand, and never for a tag', () => {
    assert.match(
      production,
      /^on:\n {2}workflow_run:\n {4}workflows: \[Acceptance, CI\]\n {4}types: \[completed\]\n {4}branches: \[main\]\n {2}workflow_dispatch:\n/mu,
    )
    assert.doesNotMatch(production, /tags:|\n {2}push:/u)
    assert.match(read('workflows/acceptance.yml'), /^name: Acceptance$/mu)
    assert.match(read('workflows/ci.yml'), /^name: CI$/mu)
    assert.match(production, /^permissions:\n {2}actions: read\n {2}contents: read\n\n/mu)
  })

  it('go on after a successful run of this repository only', () => {
    assert.match(gate, /github\.event\.workflow_run\.conclusion == 'success'/u)
    assert.match(gate, /github\.event\.workflow_run\.event != 'pull_request'/u)
    assert.match(gate, /github\.event\.workflow_run\.head_repository\.full_name == github\.repository/u)
  })

  it('decide outside the group whether there is something to deploy, and in the group take one at a time', () => {
    assert.doesNotMatch(gate, /concurrency:|environment:|secrets\./u)
    assert.match(gate, /run: node scripts\/deploy-guard\.js target\n/u)
    assert.match(deploy, /\n {4}needs: gate\n {4}if: needs\.gate\.outputs\.commit != ''\n/u)
    assert.match(deploy, /\n {4}concurrency:\n {6}cancel-in-progress: false\n {6}group: production\n {6}queue: max\n/u)
    assert.match(deploy, /\n {4}environment:\n {6}name: productie\n/u)
    assert.match(
      deploy,
      /environment: productie\n {10}guide: docs\/productie\.md\n {10}env-file: fansite-productie\.env\n {10}launched: \$\{\{ vars\.LANCERING \}\}/u,
    )
  })

  it('find the commit again in the group, and check it out before the build', () => {
    const target = deploy.indexOf('run: node scripts/deploy-guard.js target')
    const checkout = deploy.indexOf('run: git checkout --quiet --detach "$COMMIT"')

    assert.ok(target > deploy.indexOf('fetch-depth: 0'))
    assert.ok(checkout > target)
    assert.ok(deploy.indexOf('uses: ./.github/actions/deploy') > checkout)
    assert.doesNotMatch(deploy.slice(0, checkout), /TRIGGER_COMMIT/u)
    assert.match(deploy, /FOUND_COMMIT: \$\{\{ needs\.gate\.outputs\.commit \}\}\n/u)
    assert.match(gate, /TRIGGER_WORKFLOW: \$\{\{ github\.event\.workflow_run\.path \}\}\n/u)
  })

  it('start nothing on production after a release', () => {
    assert.match(release, /^permissions:\n {2}contents: write\n {2}issues: write\n {2}pull-requests: write\n\n/mu)
    assert.doesNotMatch(release, /production\.yml --ref|gh workflow run/u)
  })

  it('pin every action to a full commit', () => {
    for (const file of [action, production, release]) {
      for (const [, used] of file.matchAll(/uses: (\S+)/gu)) {
        assert.match(used, /^\.\/|@[0-9a-f]{40}$/u)
      }
    }
  })

  it('put no secret and no input in the text of a command', () => {
    for (const file of [action, production, release]) {
      for (const [, command] of file.matchAll(/^ +(?:- )?run: (\|\n(?: {8,}.*\n|\n)+|.*)/gmu)) {
        assert.doesNotMatch(command, /\$\{\{/u)
      }
    }
  })
})
