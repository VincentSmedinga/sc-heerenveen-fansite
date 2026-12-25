import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, it } from 'node:test'

const script = path.join(import.meta.dirname, 'check-host-mail.sh')
let folder

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), 'fansite-host-mail-'))
  mkdirSync(path.join(folder, 'bin'))
  mkdirSync(path.join(folder, 'home'))
})

afterEach(() => {
  rmSync(folder, { force: true, recursive: true })
})

/**
 * Runs the script with an `ssh` of the test in place of the real one. It runs the remote
 * command on this computer, with a fake Node in place of the one of the host, or fails as SSH
 * does.
 */
function run({ file = true, node = 'exit 0', ssh } = {}) {
  const fake = (name, body) => {
    writeFileSync(path.join(folder, 'bin', name), `#!/usr/bin/env bash\n${body}\n`)
    chmodSync(path.join(folder, 'bin', name), 0o755)
  }

  fake('node', `echo "$@" > "${folder}/asked"\n${node}`)
  fake(
    'ssh',
    ssh ??
      `command="\${@: -1}"\nprintf '%s' "$command" > "${folder}/command"\ncommand="\${command//\\/opt\\/alt\\/alt-nodejs24\\/root\\/usr\\/bin\\/node/node}"\necho "welcome to geheime-host.example"\nHOME="${folder}/home" bash -c "$command"`,
  )

  if (file) {
    writeFileSync(path.join(folder, 'home', 'fansite-test.env'), '')
  }

  const result = spawnSync('bash', [script], {
    encoding: 'utf8',
    env: {
      DEPLOY_PATH: '/home/iemand/app map',
      ENV_FILE: 'fansite-test.env',
      GUIDE: 'docs/productie.md',
      HOME: folder,
      PATH: `${path.join(folder, 'bin')}:${process.env.PATH}`,
      RETRY_DEADLINE: '0',
      RETRY_PAUSE: '0',
      SSH_HOST: 'geheime-host.example',
      SSH_USER: 'geheime-gebruiker',
    },
  })

  return { ...result, output: result.stdout + result.stderr }
}

describe('the check of the mail on the host', () => {
  it('passes, and runs the importer of the host with the file of the cron job', () => {
    const { output, status } = run({ node: "echo 'Mail check: all is well.'" })

    assert.equal(status, 0, output)
    assert.equal(output, 'Mail check: all is well.\n')
    // The errors of the shell on the host could quote a path, and the log is public.
    assert.ok(readFileSync(path.join(folder, 'command'), 'utf8').startsWith('exec 2>/dev/null\n'))
    assert.equal(
      readFileSync(path.join(folder, 'asked'), 'utf8').trim(),
      `--env-file=${folder}/home/fansite-test.env /home/iemand/app map/apps/importer/import.mjs --check-mail`,
    )
  })

  it('turns red with a message that says what is missing, and shows no other line of the host', () => {
    const { output, status } = run({
      node: "echo 'stray line with geheim'; echo 'Mail check: - SMTP_HOST is missing' >&2; echo 'Mail check: 100% sure'; exit 1",
    })

    assert.equal(status, 1)
    assert.match(
      output,
      /^::error title=The importer can't mail::- SMTP_HOST is missing%0A100%25 sure%0AThe new version stays\. See docs\/productie\.md\.$/mu,
    )
    assert.doesNotMatch(output, /geheim|welcome|Attempt/u)
  })

  it('says that the file with settings is not there', () => {
    const { output, status } = run({ file: false })

    assert.equal(status, 1)
    assert.match(output, /::error [^\n]*the file with settings ~\/fansite-test\.env is not there\./u)
  })

  it('turns red when the importer says nothing, such as when it does not start', () => {
    const { output, status } = run({ node: "echo 'node: geheim: not found' >&2; exit 9" })

    assert.equal(status, 1)
    assert.match(output, /::error [^\n]*The check itself did not run on the host\./u)
    assert.doesNotMatch(output, /geheim/u)
  })

  it('says that the host could not be asked when SSH fails', () => {
    const { output, status } = run({ ssh: 'exit 255' })

    assert.equal(status, 1)
    assert.match(output, /::error [^\n]*The host could not be asked/u)
  })
})
