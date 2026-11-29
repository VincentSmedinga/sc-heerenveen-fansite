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
// rules of log-line.js first. host-ssh.js makes the connection over SSH. Dependency-free.
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

import { failedAt, logRunnerAddress, run, runOnHost } from '../../design-system-mcp/scripts/host-ssh.js'
import { describeAnswer, errorAnnotation, excerpt, shorten } from '../../design-system-mcp/scripts/log-line.js'

// The check looks for the link, not for the name: the icon sits inside the last word of it.
const realSource = 'href="https://www.lc.nl"'
const testSource = 'Testkrant'

export const timing = { pause: 5000, seconds: 60 }

// --include puts the status and the headers before the body, the same on the runner and on the
// host, so the host needs no file. Neither changes what curl asks. There is no --location.
const curlOptions = ['--silent', '--show-error', '--max-time', '10', '--include']

// The key of the deploys to acceptance, as the step "Set up SSH" names it.
const key = 'acceptance_key'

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

  log(failedAt())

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
  const user = env['SSH_USER'] ?? ''

  if ((env['SSH_HOST'] ?? '') === '' || user === '') {
    log('No request from the host: SSH_HOST or SSH_USER is not set.')

    return
  }

  await logRunnerAddress({ env, key, log })

  const quoted = `'${url.replaceAll("'", String.raw`'\''`)}'`
  const answer = readAnswer(await runOnHost(`curl ${curlOptions.join(' ')} ${quoted}`, { env, key }))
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
