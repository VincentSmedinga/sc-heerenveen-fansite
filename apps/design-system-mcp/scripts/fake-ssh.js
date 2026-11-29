// For the tests of the checks: an `ssh` that writes down its arguments and runs the command,
// its last argument, on this computer, as if this computer were the host.
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

/** The address that the fake host sees the runner come from. */
export const runnerAddress = '203.0.113.7'

const answers = `for command; do :; done
export SSH_CONNECTION='${runnerAddress} 51000 198.51.100.1 26'
exec sh -c "$command"
`

/**
 * Puts the fake first on the PATH of the returned `env`, which also names a host and an
 * account. `lines` replaces what it does after it wrote down its arguments.
 */
export function fakeSsh({ account = 'acct1234', lines = answers } = {}) {
  const folder = mkdtempSync(path.join(os.tmpdir(), 'fake-ssh-'))
  const callsFile = path.join(folder, 'calls')
  const file = path.join(folder, 'ssh')

  writeFileSync(file, `#!/bin/sh\nprintf '%s\\n' "$@" >> '${callsFile}'\n${lines}`)
  chmodSync(file, 0o755)

  return {
    calls: () => (existsSync(callsFile) ? readFileSync(callsFile, 'utf8') : ''),
    env: {
      HOME: folder,
      PATH: `${folder}${path.delimiter}${process.env['PATH']}`,
      SSH_HOST: 'host.example',
      SSH_USER: account,
    },
    remove: () => rmSync(folder, { force: true, recursive: true }),
  }
}
