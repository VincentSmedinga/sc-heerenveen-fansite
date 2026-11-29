// Checks the sources page on acceptance after a deploy. The page must answer 200, link to the
// site of the Leeuwarder Courant and name no test source. The workflow Acceptance runs it.
//
//   node scripts/check-sources.js <address of the page> [seconds to try, 60 without it]
//
// Asks every 5 seconds with curl, which gets 10 seconds for an answer and follows no redirect.
// Fails (exit code 1) when no attempt passes. Each failed attempt logs why, with the status and
// the headers of the answer. The failure also logs the last page, the time, and, over SSH with
// SSH_HOST and SSH_USER, the address of this runner and what the host answers when it asks for
// the page itself. That last request never makes the check pass.
//
// The log is public and read by GitHub Actions, so everything the host sent goes through the
// rules of log-line.js first. Dependency-free.
import { execFile } from 'node:child_process'
import { isIP } from 'node:net'
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

import { describeAnswer, errorAnnotation, excerpt, logLine, redact } from '../../design-system-mcp/scripts/log-line.js'

// The check looks for the link, not for the name: the icon sits inside the last word of it.
const realSource = 'href="https://www.lc.nl"'
const testSource = 'Testkrant'

export const timing = { pause: 5000, seconds: 60 }

// --include puts the status and the headers before the body, the same on the runner and on the
// host, so the host needs no file. Neither changes what curl asks. There is no --location.
const curlOptions = ['--silent', '--show-error', '--max-time', '10', '--include']

// Longer than ssh needs to connect and curl on the host needs to give up.
const sshTimeout = 30_000

const messageLength = 500
const titleLength = 200

/** Asks for the page until it passes, for at most `seconds`. Returns true when it did. */
export async function checkSources(
  url,
  { env = process.env, log = console.log, pause = timing.pause, seconds = timing.seconds } = {},
) {
  const user = env['SSH_USER'] ?? ''
  const deadline = Date.now() + seconds * 1000
  // The last attempt that got an answer. A later one may time out without one.
  let lastAnswer

  do {
    const answer = readAnswer(await run('curl', [...curlOptions, url], { env }))
    const unmet = unmetRequirements(answer)

    if (unmet.length === 0) {
      log(`${url} shows the real sources.`)

      return true
    }

    lastAnswer = answer.status === undefined ? lastAnswer : answer
    log(`${url} does not pass yet: ${explain(answer, unmet, user)}`)
    await sleep(pause)
  } while (Date.now() < deadline)

  log(`The check failed at ${new Date().toISOString()} (UTC).`)

  if (lastAnswer === undefined) {
    log(`${url} gave no answer at all.`)
  } else {
    log(`The last answer of ${url}: ${describeAnswer(lastAnswer, user)}.`)
    logPage(lastAnswer.body, user, log)
  }

  await askTheHost(url, { env, log })

  if (env['GITHUB_ACTIONS'] === 'true') {
    log(
      errorAnnotation(
        'Acceptance check failed',
        `${url} does not answer 200 with the real sources. See docs/acceptatieomgeving.md.`,
      ),
    )
  }

  return false
}

/**
 * Logs the address this runner comes from, as the host sees it, and what the host answers when
 * it asks for the page. It only reports: the check has failed already.
 */
async function askTheHost(url, { env, log }) {
  const host = env['SSH_HOST'] ?? ''
  const user = env['SSH_USER'] ?? ''

  if (host === '' || user === '') {
    log('No request from the host: SSH_HOST or SSH_USER is not set.')

    return
  }

  const ssh = (command) =>
    run(
      'ssh',
      [
        ...['-p', '26', '-i', path.join(env['HOME'] ?? '', '.ssh/acceptance_key')],
        ...['-o', 'IdentitiesOnly=yes', '-o', 'StrictHostKeyChecking=yes'],
        ...['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=10'],
        `${user}@${host}`,
        command,
      ],
      { env, timeout: sshTimeout },
    )

  // SSH_CONNECTION starts with the address of the client. A login script may print more lines
  // before it.
  const connection = await ssh('printf "%s\\n" "$SSH_CONNECTION"')
  const address = connection.stdout.trim().split('\n').at(-1).split(' ')[0]

  if (isIP(address) === 0) {
    const reason = connection.problem ?? 'its answer holds no IP address'

    log(`The address of the runner is unknown: ${shorten(reason, messageLength, user)}.`)
  } else {
    log(`The runner reaches the host over SSH from the address ${address}.`)
  }

  const quoted = `'${url.replaceAll("'", String.raw`'\''`)}'`
  const answer = readAnswer(await ssh(`curl ${curlOptions.join(' ')} ${quoted}`))
  const unmet = unmetRequirements(answer)

  if (unmet.length === 0) {
    log(
      `From the host, ${url} passes: ${describeAnswer(answer, user)}. ` +
        'The check stays red, because the page has to pass from outside.',
    )
  } else {
    log(`From the host, ${url} does not pass: ${explain(answer, unmet, user)}`)
  }

  if (answer.status !== undefined) {
    logPage(answer.body, user, log)
  } else if (answer.output !== undefined) {
    log(`The output of the host is no HTTP answer. ${excerpt(answer.output, user)}`)
  }
}

/** Says in one line which requirements an answer doesn't meet, and what the answer was. */
function explain(answer, unmet, user) {
  const problem = answer.problem === undefined ? '' : ` (${shorten(answer.problem, messageLength, user)})`

  if (answer.status === undefined) {
    return `${unmet.join(', ')}${problem}.`
  }

  const brokeOff = problem === '' ? '' : ` The answer broke off${problem}.`

  return `${unmet.join(', ')}. The answer: ${describeAnswer(answer, user)}.${brokeOff}`
}

/** Logs the title, the length and the start of a page. */
function logPage(body, user, log) {
  const title = /<title\b[^>]*>([^<]*)<\/title>/i.exec(body)?.[1]
  const shown = title === undefined ? 'It has no title.' : `Its title: "${shorten(title, titleLength, user)}".`

  log(`${shown} Its length: ${body.length} characters.`)
  log(excerpt(body, user))
}

/**
 * Reads what a run of curl printed. Returns the status, the headers and the body of the
 * answer, if there is one, and why the run failed, if it did.
 */
function readAnswer({ problem, stdout }) {
  let answer
  let rest = stdout

  // An interim answer, such as 103 Early Hints, comes before the real one.
  while (answer === undefined || answer.status < 200) {
    const status = /^HTTP\/[\d.]+ (\d{3})/.exec(rest)?.[1]

    if (status === undefined) {
      break
    }

    const end = /\r?\n\r?\n/.exec(rest)
    const head = end === null ? rest : rest.slice(0, end.index)
    const header = (name) => new RegExp(`^${name}:[ \\t]*(.*?)[ \\t\\r]*$`, 'im').exec(head)?.[1]

    rest = end === null ? '' : rest.slice(end.index + end[0].length)
    answer = {
      contentType: header('content-type'),
      location: header('location'),
      server: header('server'),
      status: Number(status),
    }
  }

  if (answer !== undefined) {
    return { ...answer, body: rest, problem }
  }

  return { output: stdout === '' ? undefined : stdout, problem }
}

/** Runs a command. Returns what it printed and, if it failed, why. It never throws. */
function run(command, args, { env, timeout = 0 }) {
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

/** Returns text of the host, redacted and cut, as one harmless line. */
function shorten(text, length, user) {
  const clean = redact(text, user)

  return logLine(clean.length > length ? `${clean.slice(0, length)}…` : clean)
}

/** Returns what the page lacks, or an empty list when it passes. */
function unmetRequirements({ body, status }) {
  if (status === undefined) {
    return ['there is no answer']
  }

  return [
    status === 200 ? undefined : 'the status is not 200',
    body.includes(realSource) ? undefined : 'there is no link to https://www.lc.nl',
    body.includes(testSource) ? `the test source ${testSource} is on the page` : undefined,
  ].filter((requirement) => requirement !== undefined)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [url, seconds = String(timing.seconds)] = process.argv.slice(2)

  // Seconds that are no number would make a deadline that never comes.
  if (url === undefined || !Number.isFinite(Number(seconds))) {
    console.error('Usage: node scripts/check-sources.js <address of the page> [seconds to try]')
    process.exit(2)
  }

  if (!(await checkSources(url, { seconds: Number(seconds) }))) {
    process.exit(1)
  }
}
