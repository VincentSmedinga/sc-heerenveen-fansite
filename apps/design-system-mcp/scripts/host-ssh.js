// Runs a command on the host over SSH, with the key that the workflow wrote to ~/.ssh, and
// logs the address this runner comes from, as the host sees it. mijn.host can look that address
// up in its logs. The checks of ds.heerenveen.org and of the sources page on acceptance use it
// after they failed from the runner.
//
// The log is public and read by GitHub Actions, so what ssh or the host says goes through the
// rules of log-line.js first. Dependency-free.
import { execFile } from 'node:child_process'
import { isIP } from 'node:net'
import path from 'node:path'

import { shorten } from './log-line.js'

/** The key of the deploys to ds.heerenveen.org, as the step "Set up SSH" names it. */
export const designSystemKey = 'designsystem_key'

// Longer than ssh needs to connect, at most 10 seconds, and curl on the host needs to give up,
// at most 20.
const sshTimeout = 40_000

const messageLength = 500

/** The line that says when a check failed. */
export function failedAt() {
  return `The check failed at ${new Date().toISOString()} (UTC).`
}

/**
 * Logs the address this runner reaches the host from, or why it is unknown. `env` holds
 * SSH_HOST and SSH_USER, and `key` is the name of the key file in ~/.ssh. It only reports,
 * and never throws.
 */
export async function logRunnerAddress({ env, key, log }) {
  const user = env['SSH_USER'] ?? ''

  if ((env['SSH_HOST'] ?? '') === '' || user === '') {
    log('The address of the runner is unknown: SSH_HOST or SSH_USER is not set.')

    return
  }

  // SSH_CONNECTION starts with the address of the client. A login script may print more lines
  // before it.
  const connection = await runOnHost('printf "%s\\n" "$SSH_CONNECTION"', { env, key })
  const address = connection.stdout.trim().split('\n').at(-1).split(' ')[0]

  // Only an IP address is printed, so nothing else of the output reaches the log.
  if (isIP(address) === 0) {
    const reason = connection.problem ?? 'its answer holds no IP address'

    log(`The address of the runner is unknown: ${shorten(reason, messageLength, user)}.`)
  } else {
    log(`The runner reaches the host over SSH from the address ${address}.`)
  }
}

/** Runs a command. Returns what it printed and, if it failed, why. It never throws. */
export function run(command, args, { env, timeout = 0 }) {
  return new Promise((resolve) => {
    execFile(command, args, { env, maxBuffer: 20 * 1024 * 1024, timeout }, (error, stdout, stderr) => {
      let problem

      if (error !== null) {
        // Not the message of the error: it holds the whole command, with the account name.
        const code = typeof error.code === 'number' ? `exit code ${error.code}` : (error.code ?? error.signal)
        const reason = error.killed && timeout > 0 ? `no end within ${timeout / 1000} seconds` : code

        problem = [`${command}: ${reason}`, stderr.trim()].filter((part) => part !== '').join(', ')
      }

      resolve({ problem, stdout })
    })
  })
}

/** Runs `command` on the host, with the same connection as the other steps of the workflow. */
export function runOnHost(command, { env, key }) {
  return run(
    'ssh',
    [
      ...['-p', '26', '-i', path.join(env['HOME'] ?? '', '.ssh', key)],
      ...['-o', 'IdentitiesOnly=yes', '-o', 'StrictHostKeyChecking=yes'],
      ...['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=10'],
      `${env['SSH_USER']}@${env['SSH_HOST']}`,
      command,
    ],
    { env, timeout: sshTimeout },
  )
}
