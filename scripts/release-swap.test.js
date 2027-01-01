// Checks scripts/release-swap.sh, which the deploys run on the host, on temporary folders, and
// scripts/swap-on-host.sh, which sends it there, with an `ssh` of the test.
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, it } from 'node:test'

const script = path.join(import.meta.dirname, 'release-swap.sh')
const runner = path.join(import.meta.dirname, 'swap-on-host.sh')
let folder
let domain
let app

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), 'fansite-swap-'))
  domain = path.join(folder, 'domains', 'acc.sc.heerenveen.org')
  // A space in the path: it must stay one word.
  app = path.join(domain, 'app map')
  mkdirSync(domain, { recursive: true })
  mkdirSync(path.join(folder, 'bin'))
})

afterEach(() => {
  rmSync(folder, { force: true, recursive: true })
})

const write = (file, text) => {
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, text)
}
const read = (file) => readFileSync(file, 'utf8')

/** The app as it runs, with the log, tmp/ and .htaccess of the host and the owner. */
function running(name = 'old') {
  version(app, name)
  write(path.join(app, 'stderr.log'), 'log\n')
  write(path.join(app, 'tmp/restart.txt'), '')
  write(path.join(app, '.htaccess'), 'rule\n')
}

/** Puts a version of the site in `at`, with the content of `.release` when it has one. */
function version(at, name, { release } = {}) {
  write(path.join(at, 'apps/site/server.js'), name)

  if (release !== undefined) {
    write(path.join(at, '.release'), `${release}\n`)
  }
}

const uploaded = (name = 'new', release = 'r1') => version(`${app}.new`, name, { release })
const served = (at = app) => read(path.join(at, 'apps/site/server.js'))
const versions = () => readdirSync(domain).sort()

/** A command in `bin` that fails on the call with `number` and does its work otherwise. */
function failing(command, number) {
  const real = spawnSync('bash', ['-c', `command -v ${command}`], { encoding: 'utf8' }).stdout.trim()
  const count = path.join(folder, `${command}-calls`)

  writeFileSync(
    path.join(folder, 'bin', command),
    `#!/usr/bin/env bash\necho >>"${count}"\n[ "$(wc -l <"${count}")" -eq ${number} ] && exit 1\nexec ${real} "$@"\n`,
  )
  chmodSync(path.join(folder, 'bin', command), 0o755)
}

function swap({ at = app, dry = false, release = 'r1', wait = 1 } = {}) {
  const result = spawnSync('sh', [script, ...(dry ? ['--dry-run'] : []), at, release], {
    encoding: 'utf8',
    env: { PATH: `${path.join(folder, 'bin')}:${process.env.PATH}`, SWAP_LOCK_WAIT: String(wait) },
  })

  return { ...result, output: result.stdout + result.stderr }
}

describe('the swap on the host', () => {
  it('puts the new version at the path of the app and keeps the old one beside it', () => {
    running()
    uploaded()

    const { output, status } = swap()

    assert.equal(status, 0, output)
    assert.equal(served(), 'new')
    assert.equal(served(`${app}.previous`), 'old')
    assert.deepEqual(versions(), ['app map', 'app map.previous'])
    assert.equal(output, 'Swap: The new version is in place. Restarted the app.\n')
  })

  it('takes stderr.log, tmp/ and .htaccess along, and the log stays one file', () => {
    running()
    uploaded()
    write(path.join(app, 'tmp/other'), 'kept')

    assert.equal(swap().status, 0)
    assert.equal(read(path.join(app, 'stderr.log')), 'log\n')
    assert.equal(read(path.join(app, '.htaccess')), 'rule\n')
    assert.equal(read(path.join(app, 'tmp/other')), 'kept')
    // The old process still writes to the file it opened, and the new folder shows those lines.
    writeFileSync(path.join(`${app}.previous`, 'stderr.log'), 'late\n', { flag: 'a' })
    assert.equal(read(path.join(app, 'stderr.log')), 'log\nlate\n')
  })

  it('touches tmp/restart.txt, so the host starts the app again', () => {
    running()
    uploaded()
    const before = new Date('2000-01-01T00:00:00Z')
    spawnSync('touch', ['-t', '200001010000', path.join(app, 'tmp/restart.txt')])

    assert.equal(swap().status, 0)
    assert.ok(statSync(path.join(app, 'tmp/restart.txt')).mtime > before)
  })

  it('removes the previous version of the deploy before, so there are never more than three', () => {
    running('second')
    version(`${app}.previous`, 'first')
    uploaded('third')

    assert.equal(swap().status, 0)
    assert.equal(served(), 'third')
    assert.equal(served(`${app}.previous`), 'second')
    assert.deepEqual(versions(), ['app map', 'app map.previous'])
  })

  it('works on a host without a version of the site: the first deploy', () => {
    uploaded()

    const { output, status } = swap()

    assert.equal(status, 0, output)
    assert.equal(served(), 'new')
    assert.ok(existsSync(path.join(app, 'tmp/restart.txt')))
    assert.deepEqual(versions(), ['app map'])
  })

  it('keeps what DirectAdmin put in an empty folder of the app at the first deploy', () => {
    write(path.join(app, 'stderr.log'), 'from the host\n')
    uploaded()

    assert.equal(swap().status, 0)
    assert.equal(read(path.join(app, 'stderr.log')), 'from the host\n')
    assert.equal(served(), 'new')
  })

  for (const [what, prepare] of [
    ['without the file .release', () => version(`${app}.new`, 'half')],
    ['with the .release of another run', () => version(`${app}.new`, 'half', { release: 'r0' })],
    ['without the site in it', () => write(path.join(`${app}.new`, '.release'), 'r1\n')],
    ['that is not there', () => {}],
  ]) {
    it(`refuses a new folder ${what}, and leaves the app as it is`, () => {
      running()
      version(`${app}.previous`, 'older')
      prepare()

      const { output, status } = swap()

      assert.equal(status, 1)
      assert.match(output, /^Swap: The new version is not complete on the host/u)
      assert.equal(served(), 'old')
      assert.equal(served(`${app}.previous`), 'older')
      assert.equal(read(path.join(app, 'stderr.log')), 'log\n')
    })
  }

  it('only restarts when it runs a second time', () => {
    running()
    uploaded()
    assert.equal(swap().status, 0)

    const { output, status } = swap()

    assert.equal(status, 0, output)
    assert.match(output, /was already in place/u)
    assert.equal(served(), 'new')
    assert.equal(served(`${app}.previous`), 'old')
    assert.equal(read(path.join(app, 'stderr.log')), 'log\n')
  })

  it('finishes a swap that broke off between the two renames', () => {
    // The app is moved aside, and the new folder is not at its path yet.
    version(`${app}.previous`, 'old')
    write(path.join(`${app}.previous`, 'stderr.log'), 'log\n')
    write(path.join(`${app}.previous`, 'tmp/restart.txt'), '')
    uploaded()

    const { output, status } = swap()

    assert.equal(status, 0, output)
    assert.equal(served(), 'new')
    assert.equal(served(`${app}.previous`), 'old')
    assert.equal(read(path.join(app, 'stderr.log')), 'log\n')
  })

  it('keeps the previous version when something made the folder of the app again', () => {
    version(`${app}.previous`, 'old')
    write(path.join(app, 'stderr.log'), 'new log\n')
    uploaded()

    assert.equal(swap().status, 0)
    assert.equal(served(), 'new')
    assert.equal(served(`${app}.previous`), 'old')
  })

  it('puts the previous version back when the new one cannot be moved in place', () => {
    running()
    uploaded()
    failing('mv', 2)

    const { output, status } = swap()

    assert.equal(status, 1)
    assert.match(output, /Put the previous version back/u)
    assert.equal(served(), 'old')
    assert.equal(read(path.join(app, 'stderr.log')), 'log\n')

    assert.equal(swap().status, 0)
    assert.equal(served(), 'new')
    assert.equal(served(`${app}.previous`), 'old')
  })

  for (const [command, number] of [
    ['mv', 1],
    // The fourth `rm` is the one of the previous version, after those of the carried files.
    ['rm', 4],
  ]) {
    it(`leaves the app as it is when ${command} fails before the swap, and works the next time`, () => {
      running()
      version(`${app}.previous`, 'older')
      uploaded()
      failing(command, number)

      assert.equal(swap().status, 1)
      assert.equal(served(), 'old')
      assert.equal(swap().status, 0)
      assert.equal(served(), 'new')
      assert.equal(served(`${app}.previous`), 'old')
    })
  }

  it('waits for another swap, and stops when it does not end', () => {
    running()
    uploaded()
    mkdirSync(`${app}.lock`)

    const { output, status } = swap()

    assert.equal(status, 1)
    assert.match(output, /Another swap is still running/u)
    assert.equal(served(), 'old')
    assert.ok(existsSync(`${app}.lock`))
  })

  it('goes on when the other swap ends while it waits', () => {
    running()
    uploaded()
    mkdirSync(`${app}.lock`)
    spawn('sh', ['-c', 'sleep 1 && rmdir "$0"', `${app}.lock`], { stdio: 'ignore' })

    const { output, status } = swap({ wait: 30 })

    assert.equal(status, 0, output)
    assert.equal(served(), 'new')
    assert.deepEqual(versions(), ['app map', 'app map.previous'])
  })

  it('takes over the lock of a script that was killed long ago', () => {
    running()
    uploaded()
    mkdirSync(`${app}.lock`)
    spawnSync('touch', ['-t', '200001010000', `${app}.lock`])

    const { output, status } = swap()

    assert.equal(status, 0, output)
    assert.equal(served(), 'new')
    assert.deepEqual(versions(), ['app map', 'app map.previous'])
  })

  it('changes nothing with --dry-run, and prints the commands', () => {
    running()
    version(`${app}.previous`, 'older')
    uploaded()

    const { output, status } = swap({ dry: true })

    assert.equal(status, 0, output)
    assert.match(output, new RegExp(`^would run: mv ${app} ${app}\\.previous$`, 'mu'))
    assert.match(output, new RegExp(`^would run: mv ${app}\\.new ${app}$`, 'mu'))
    assert.equal(served(), 'old')
    assert.equal(served(`${app}.previous`), 'older')
    assert.equal(served(`${app}.new`), 'new')
  })

  for (const [what, at] of [
    ['an empty path', () => ''],
    ['the root', () => '/'],
    ['a relative path', () => 'domains/acc.sc.heerenveen.org/app'],
    ['the folder of the domain', () => domain],
    ['the folder of the domain with a slash', () => `${domain}/`],
    ['a slash at the end', () => `${app}/`],
    ['a way up', () => `${app}/..`],
    ['a dot', () => `${domain}/./app`],
    ['a folder outside domains', () => path.join(folder, 'app')],
  ]) {
    it(`refuses ${what} and removes nothing`, () => {
      running()
      version(`${app}.previous`, 'older')
      uploaded()

      const { output, status } = swap({ at: at() })

      assert.equal(status, 1)
      assert.match(output, /Nothing was changed\.\n$/u)
      assert.equal(served(), 'old')
      assert.equal(served(`${app}.previous`), 'older')
    })
  }

  it('refuses an empty release, which every folder without .release would match', () => {
    running()
    version(`${app}.new`, 'half')

    assert.equal(swap({ release: '' }).status, 1)
    assert.equal(served(), 'old')
  })

  it('refuses a folder that is a symbolic link', () => {
    running()
    uploaded()
    version(path.join(folder, 'elsewhere'), 'elsewhere')
    symlinkSync(path.join(folder, 'elsewhere'), `${app}.previous`)

    const { status } = swap()

    assert.equal(status, 1)
    assert.equal(served(path.join(folder, 'elsewhere')), 'elsewhere')
    assert.equal(served(), 'old')
  })
})

describe('sending the swap to the host', () => {
  /** Runs swap-on-host.sh with an `ssh` that runs the remote command on this computer. */
  function send({ deployPath = app, ssh } = {}) {
    writeFileSync(path.join(folder, 'bin', 'ssh'), `#!/usr/bin/env bash\n${ssh ?? 'bash -c "${@: -1}"'}\n`)
    chmodSync(path.join(folder, 'bin', 'ssh'), 0o755)

    const result = spawnSync('bash', [runner], {
      encoding: 'utf8',
      env: {
        DEPLOY_PATH: deployPath,
        HOME: folder,
        PATH: `${path.join(folder, 'bin')}:${process.env.PATH}`,
        RELEASE: 'r1',
        RETRY_DEADLINE: '2',
        RETRY_PAUSE: '0',
        SSH_HOST: 'geheime-host.example',
        SSH_USER: 'geheime-gebruiker',
      },
    })

    return { ...result, output: result.stdout + result.stderr }
  }

  it('swaps the folders in one command, and logs no path or secret', () => {
    running()
    uploaded()

    const { output, status } = send()

    assert.equal(status, 0, output)
    assert.equal(served(), 'new')
    assert.equal(output, 'Swap: The new version is in place. Restarted the app.\n')
  })

  it('turns red without trying again when the host refuses, and keeps the app', () => {
    running()

    const { output, status } = send()

    assert.equal(status, 1)
    assert.match(output, /not complete on the host/u)
    assert.match(output, /^::error title=Not swapped::/mu)
    assert.doesNotMatch(output, /Attempt|geheim|domains/u)
    assert.equal(served(), 'old')
  })

  it('tries again after a connection that dropped after the swap, and then only restarts', () => {
    running()
    uploaded()
    const first = path.join(folder, 'first')

    const { output, status } = send({
      ssh: `bash -c "\${@: -1}"; if [ ! -e "${first}" ]; then touch "${first}"; exit 255; fi`,
    })

    assert.equal(status, 0, output)
    assert.match(output, /was already in place/u)
    assert.equal(served(), 'new')
    assert.equal(served(`${app}.previous`), 'old')
  })

  it('turns red when the host cannot be reached', () => {
    running()
    uploaded()

    const { output, status } = send({ ssh: 'exit 255' })

    assert.equal(status, 1)
    assert.match(output, /^::error title=Not swapped::/mu)
    assert.doesNotMatch(output, /geheim|domains/u)
    assert.equal(served(), 'old')
  })

  it('stops without a path of the app, before it connects', () => {
    const { status } = send({ deployPath: '', ssh: `touch "${path.join(folder, 'connected')}"` })

    assert.notEqual(status, 0)
    assert.equal(existsSync(path.join(folder, 'connected')), false)
  })
})

describe('the steps of the deploy that copy and swap', () => {
  const action = readFileSync(new URL('../.github/actions/deploy/action.yml', import.meta.url), 'utf8')
  // Each command on one line.
  const commands = action.replaceAll(/\\\n\s*/gu, '')

  it('copy to the folder beside the app, never over the app itself', () => {
    const copies = commands.split('\n').filter((line) => line.includes('$SSH_USER@$SSH_HOST:$DEPLOY_PATH'))

    assert.equal(copies.length, 2)
    assert.match(copies[0], /"\$RUNNER_TEMP\/site\/" "\$SSH_USER@\$SSH_HOST:\$DEPLOY_PATH\.new\/"$/u)
    assert.match(copies[1], /"\$RUNNER_TEMP\/release" "\$SSH_USER@\$SSH_HOST:\$DEPLOY_PATH\.new\/\.release"$/u)
  })

  it('put .release there after the build, and swap after both, for the same release', () => {
    const at = (text) => {
      const index = commands.indexOf(text)

      assert.ok(index > 0, text)

      return index
    }

    assert.ok(at('$DEPLOY_PATH.new/"') < at('$DEPLOY_PATH.new/.release"'))
    assert.ok(at('$DEPLOY_PATH.new/.release"') < at('run: bash scripts/swap-on-host.sh'))
    // The commit that was built with the run and the attempt, which the swap gets too.
    assert.match(action, /RELEASE="\$\(git rev-parse HEAD\)-\$GITHUB_RUN_ID-\$GITHUB_RUN_ATTEMPT"\n/u)
    assert.match(action, /echo "RELEASE=\$RELEASE" >> "\$GITHUB_ENV"\n/u)
    assert.match(action, /printf '%s\\n' "\$RELEASE" > "\$RUNNER_TEMP\/release"/u)
    assert.doesNotMatch(action, /^ +RELEASE: /mu)
  })
})
