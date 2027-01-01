// Checks acceptance after a deploy, at /gezondheid, the one page about the site that its gate
// leaves open (#302). It must answer 200 and say that the site and the database are in order,
// which means migrated, with the real sources and no test source (src/health.ts). The workflow
// Acceptance runs it. The check of the sources page is here too: check-production.js uses what
// it requires.
//
//   node scripts/check-sources.js <address of /gezondheid> [seconds to try, 60 without it]
//
// Given another address, it checks the sources page at it.
//
// Asks every 5 seconds with curl, which gets 10 seconds for an answer and follows no redirect.
// Each failed attempt logs why, with the status and the headers of the answer. When no attempt
// passes, it also logs the last page, the time and, over SSH with SSH_HOST and SSH_USER, the
// address of this runner.
//
// When the last answer is the wait page of the host against bots, the check asks for the page
// from the host instead, with curl over SSH, with the same requirements and the same seconds
// (from-host.js). If that passes, the check passes, and the run gets a warning. Any other wrong
// answer, or no answer, fails (exit code 1). The log then also shows what the host answers when
// it asks for the page once, and that request never makes the check pass.
//
// The log is public and read by GitHub Actions, so everything the host sent goes through the
// rules of log-line.js first. Dependency-free.
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

import { askFromHost, checkFromHost, readAnswer, whyNoAnswer } from '../../design-system-mcp/scripts/from-host.js'
import { failedAt, logRunnerAddress, run } from '../../design-system-mcp/scripts/host-ssh.js'
import { describeAnswer, errorAnnotation, excerpt, shorten } from '../../design-system-mcp/scripts/log-line.js'
import { isWaitPageAnswer, waitPageReason } from '../../design-system-mcp/scripts/wait-page.js'

// The check looks for the link, not for the name: the icon sits inside the last word of it.
const realSource = 'href="https://www.lc.nl"'
const testSource = 'Testkrant'
// The same text as in src/health.ts, which a test holds to this one.
const healthy = 'De site en de database zijn in orde.'

export const timing = { pause: 5000, seconds: 60 }

// --include puts the status and the headers before the body, so the runner needs no file. It
// doesn't change what curl asks. There is no --location. askFromHost() asks the same way.
const curlOptions = ['--silent', '--show-error', '--max-time', '10', '--include']

// The key of the deploys, as the step "Set up SSH" names it.
const key = 'deploy_key'
const messageLength = 500
const titleLength = 200

// What the check of acceptance requires of /gezondheid, and what it says.
const healthOnAcceptance = {
  failure: 'does not answer 200 that the site and the database are in order',
  guide: 'docs/acceptatieomgeving.md',
  passed: 'says that the site and the database are in order.',
  title: 'Acceptance check failed',
  unmet: unmetHealth,
}

// What a check of /bronnen requires, and what it says.
const sourcesOnAcceptance = {
  failure: 'does not answer 200 with the real sources',
  guide: 'docs/acceptatieomgeving.md',
  passed: 'shows the real sources.',
  title: 'Acceptance check failed',
  unmet: unmetSources,
}

/** The check of /gezondheid on acceptance, which the workflow runs. */
export function checkHealth(url, options) {
  return checkPage(url, healthOnAcceptance, options)
}

/**
 * The same for any page: `requirement.unmet` says what an answer lacks, or gives an empty list.
 * check-production.js uses it too.
 */
export async function checkPage(
  url,
  requirement,
  { env = process.env, log = console.log, pause = timing.pause, seconds = timing.seconds } = {},
) {
  const { failure, guide, passed, title, unmet: unmetRequirements } = requirement
  const user = env['SSH_USER'] ?? ''
  const deadline = Date.now() + seconds * 1000
  // The last attempt that got an answer. A later one may time out without one.
  let lastAnswer

  do {
    const answer = readAnswer(await run('curl', [...curlOptions, url], { env }))
    const unmet = unmetRequirements(answer)

    if (unmet.length === 0) {
      log(`${url} ${passed}`)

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

  const blocked = isWaitPageAnswer(lastAnswer)

  if (blocked) {
    await logRunnerAddress({ env, key, log })

    if (await checkPageFromHost(url, requirement, { env, log, pause, seconds })) {
      return true
    }
  } else {
    await reportFromHost(url, requirement, { env, log })
  }

  if (env['GITHUB_ACTIONS'] === 'true') {
    const also = blocked ? `: ${waitPageReason}. The check from the host failed too` : ''

    log(errorAnnotation(title, `${url} ${failure}${also}. See ${guide}.`))
  }

  return false
}

/**
 * Asks for the page until it passes, for at most `seconds`, and then from the host if the
 * runner gets the wait page. Returns true when it passed.
 */
export function checkSources(url, options) {
  return checkPage(url, sourcesOnAcceptance, options)
}

/** Returns what the answer of /gezondheid lacks, or an empty list when it passes. */
export function unmetHealth({ body, status }) {
  if (status === undefined) {
    return ['there is no answer']
  }

  return [
    status === 200 ? undefined : 'the status is not 200',
    body.includes(healthy) ? undefined : 'it does not say that the site and the database are in order',
  ].filter((requirement) => requirement !== undefined)
}

/** Returns what the sources page lacks, or an empty list when it passes. */
export function unmetSources({ body, status }) {
  if (status === undefined) {
    return ['there is no answer']
  }

  return [
    status === 200 ? undefined : 'the status is not 200',
    body.includes(realSource) ? undefined : 'there is no link to https://www.lc.nl',
    body.includes(testSource) ? `the test source ${testSource} is on the page` : undefined,
  ].filter((requirement) => requirement !== undefined)
}

/**
 * The check from the host, for a runner that gets the wait page. A failure also logs the last
 * page the host sent. Returns true when it passed.
 */
async function checkPageFromHost(url, { guide, unmet: unmetRequirements }, { env, log, pause, seconds }) {
  const user = env['SSH_USER'] ?? ''
  let lastPage
  const attempt = async () => {
    const answer = await askFromHost(url, { env, key })
    const unmet = unmetRequirements(answer)

    // An answer counts only when curl and ssh ended well.
    if (answer.status !== undefined && answer.problem !== undefined) {
      unmet.push('curl or ssh failed')
    }

    if (unmet.length === 0) {
      return undefined
    }

    lastPage = answer.body ?? lastPage

    return explain(answer, unmet, user)
  }
  const passed = await checkFromHost(url, attempt, { env, guide, log, pause, seconds })

  if (!passed && lastPage !== undefined) {
    logPage(lastPage, user, log)
  }

  return passed
}

/** Says in one line which requirements an answer doesn't meet, and what the answer was. */
function explain(answer, unmet, user) {
  if (answer.status === undefined) {
    return `${whyNoAnswer(answer, user)}.`
  }

  const brokeOff =
    answer.problem === undefined ? '' : ` The answer broke off (${shorten(answer.problem, messageLength, user)}).`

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
 * Logs the address this runner comes from, as the host sees it, and what the host answers when
 * it asks for the page. It only reports: the check has failed already.
 */
async function reportFromHost(url, { unmet: unmetRequirements }, { env, log }) {
  const user = env['SSH_USER'] ?? ''

  if ((env['SSH_HOST'] ?? '') === '' || user === '') {
    log('No request from the host: SSH_HOST or SSH_USER is not set.')

    return
  }

  await logRunnerAddress({ env, key, log })

  const answer = await askFromHost(url, { env, key })
  const unmet = unmetRequirements(answer)

  if (unmet.length === 0) {
    log(
      `From the host, ${url} passes: ${describeAnswer(answer, user)}. ` +
        'The check stays red: an answer from the host counts only behind the wait page.',
    )
  } else {
    log(`From the host, ${url} does not pass: ${explain(answer, unmet, user)}`)
  }

  if (answer.status !== undefined) {
    logPage(answer.body, user, log)
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [url, seconds = String(timing.seconds)] = process.argv.slice(2)

  // Seconds that are no number would make a deadline that never comes.
  if (url === undefined || !Number.isFinite(Number(seconds))) {
    console.error('Usage: node scripts/check-sources.js <address of the page> [seconds to try]')
    process.exit(2)
  }

  const check = url.endsWith('/gezondheid') ? checkHealth : checkSources

  if (!(await check(url, { seconds: Number(seconds) }))) {
    process.exit(1)
  }
}
