// Checks scripts/deploy-guard.js, which stands between a deploy and `rsync --delete`, and that
// the workflows of the deploys use it in the right order.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, it } from 'node:test'

import { checkImport, checkRef, checkSecrets, pathProblem, refProblem, requiredSecrets } from './deploy-guard.js'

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

describe('the ref of a deploy to production', () => {
  const release = { onMain: true, ref: 'refs/tags/v1.2.3', version: '1.2.3' }

  it('takes a tag vX.Y.Z on main with the version of package.json', () => {
    assert.equal(refProblem(release), undefined)
  })

  for (const ref of [
    'refs/heads/main',
    'refs/heads/v1.2.3',
    'refs/tags/1.2.3',
    'refs/tags/v1.2',
    'refs/tags/v1.2.3-rc.1',
    'refs/tags/v01.2.3',
    'refs/tags/v1.2.3 ',
    '',
    undefined,
  ]) {
    it(`refuses ${JSON.stringify(ref)}`, () => {
      assert.equal(refProblem({ ...release, ref }), 'only a tag vX.Y.Z goes to production.')
    })
  }

  it('refuses a tag that is not on main, and one of another version', () => {
    assert.equal(refProblem({ ...release, onMain: false }), 'the tag is not on main.')
    assert.equal(refProblem({ ...release, version: '1.2.4' }), 'the tag is version 1.2.3, and package.json says 1.2.4.')
  })

  describe('in a repository', () => {
    let folder
    const git = (...args) =>
      execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.org', ...args], {
        cwd: folder,
        stdio: 'pipe',
      })

    beforeEach(() => {
      folder = mkdtempSync(path.join(tmpdir(), 'guard-ref-'))
      git('init', '--initial-branch=main', '--quiet')
      writeFileSync(path.join(folder, 'package.json'), '{"version":"1.2.3"}')
      git('add', 'package.json')
      git('commit', '--quiet', '--no-verify', '-m', 'one')
      // What a checkout with the whole history has.
      git('update-ref', 'refs/remotes/origin/main', 'HEAD')
    })

    afterEach(() => rmSync(folder, { force: true, recursive: true }))

    const check = () => checkRef({ GITHUB_REF: 'refs/tags/v1.2.3' }, { cwd: folder })

    it('passes on a commit of main, also when main has moved on', () => {
      assert.equal(check().code, 0)

      git('commit', '--quiet', '--no-verify', '--allow-empty', '-m', 'two')
      git('update-ref', 'refs/remotes/origin/main', 'HEAD')
      git('checkout', '--quiet', 'HEAD~1')
      assert.equal(check().code, 0)
    })

    describe('and an import', () => {
      // A `gh` of the test: it writes what it is asked, and answers with the runs or fails.
      const run = ({ environment = 'productie', gh = 'exit 0', ref = 'refs/tags/v1.2.3' } = {}) => {
        writeFileSync(path.join(folder, 'gh'), `#!/usr/bin/env bash\necho "$@" > "${folder}/asked"\n${gh}\n`)
        chmodSync(path.join(folder, 'gh'), 0o755)

        return checkImport(
          {
            ENVIRONMENT: environment,
            GITHUB_REF: ref,
            GITHUB_REPOSITORY: 'owner/repository',
            PATH: `${folder}:${process.env.PATH}`,
          },
          { cwd: folder },
        )
      }

      it('takes every ref on acceptance, and asks GitHub nothing', () => {
        assert.deepEqual(run({ environment: 'acceptatie', gh: 'exit 1', ref: 'refs/heads/main' }), {
          code: 0,
          lines: [],
        })
        assert.throws(() => readFileSync(path.join(folder, 'asked')))
      })

      it('takes a release tag on production while no deploy runs or waits', () => {
        assert.equal(run().code, 0)
        assert.match(
          readFileSync(path.join(folder, 'asked'), 'utf8'),
          /^api repos\/owner\/repository\/actions\/workflows\/production\.yml\/runs\?per_page=100 --jq .*status != "completed"/u,
        )
      })

      it('refuses a branch on production, and says what to choose', () => {
        const result = run({ ref: 'refs/heads/main' })

        assert.equal(result.code, 1)
        assert.match(result.lines.join(), /^::error title=Import refused::only a tag vX\.Y\.Z .*Use workflow from/u)
      })

      it('refuses production while a deploy runs or waits, or when GitHub does not say', () => {
        const busy = run({ gh: "echo 'https://github.example/run/1'" })
        const unknown = run({ gh: 'exit 1' })

        assert.equal(busy.code, 1)
        assert.match(busy.lines.join(), /a deploy to production is running or waiting/u)
        assert.equal(unknown.code, 1)
        assert.match(unknown.lines.join(), /did not say/u)
      })

      it('refuses an environment it does not know', () => {
        assert.match(run({ environment: 'test' }).lines.join(), /no environment/u)
      })
    })

    it('refuses a commit that main does not have', () => {
      git('commit', '--quiet', '--no-verify', '--allow-empty', '-m', 'beside main')

      const result = check()

      assert.equal(result.code, 1)
      assert.match(result.lines.join(), /the tag is not on main/u)
    })
  })
})

describe('the workflows of the deploys', () => {
  const action = read('actions/deploy/action.yml')
  const production = read('workflows/production.yml')
  const release = read('workflows/release.yml')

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

    assert.equal(steps.length, 8)

    for (const step of steps) {
      assert.match(step, /^ {6}if: steps\.secrets\.outputs\.ready == 'true'/mu, step.split('\n')[0])
    }
  })

  it('check last that the importer can mail, with the file of the cron job of each environment', () => {
    assert.ok(action.trimEnd().endsWith('run: bash scripts/check-host-mail.sh'))
    assert.match(read('workflows/acceptance.yml'), /^ {10}env-file: fansite-acceptatie\.env$/mu)
    assert.match(production, /^ {10}env-file: fansite-productie\.env$/mu)
  })

  it('check the ref on production before the build', () => {
    const ref = production.indexOf('run: node scripts/deploy-guard.js ref')

    assert.ok(ref > production.indexOf('fetch-depth: 0'))
    assert.ok(production.indexOf('uses: ./.github/actions/deploy') > ref)
  })

  it('deploy production for a release tag or by hand, one at a time, to its own environment', () => {
    assert.match(production, /^on:\n {2}push:\n {4}tags: \['v\*'\]\n {2}workflow_dispatch:\n$/mu)
    assert.match(production, /^concurrency:\n {2}cancel-in-progress: false\n {2}group: production\n/mu)
    assert.match(production, /^permissions:\n {2}contents: read\n\n/mu)
    assert.match(production, /^ {4}environment:\n {6}name: productie\n/mu)
    assert.match(
      production,
      /environment: productie\n {10}guide: docs\/productie\.md\n {10}env-file: fansite-productie\.env\n {10}launched: \$\{\{ vars\.LANCERING \}\}/u,
    )
  })

  it('start production after a release, on its tag, with one permission more', () => {
    assert.match(
      release,
      /^permissions:\n {2}actions: write\n {2}contents: write\n {2}issues: write\n {2}pull-requests: write\n\n/mu,
    )
    assert.match(release, /if: steps\.release\.outputs\.release_created == 'true'/u)
    assert.match(
      release,
      /TAG: \$\{\{ steps\.release\.outputs\.tag_name \}\}\n {8}run: gh workflow run production\.yml --ref "\$TAG"/u,
    )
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
