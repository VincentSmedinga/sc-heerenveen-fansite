// Checks that the published Storybook serves the two files that the MCP server and every link
// rely on: each must answer 200 and be the file of this build. Dependency-free, so the workflow
// runs it right after a deploy, on the real address.
//
//   node scripts/check-storybook.js <address of the site> <folder of the Storybook build>
//     [seconds to try each file]
//
// Fails (exit code 1) on the first file that doesn't pass within the seconds. A redirect is not
// followed, so it fails too. Each failed attempt logs the status and the headers of the answer,
// and says so when the answer is the wait page of the host against bots. A file that fails also
// logs how the last answer starts, the time and, over SSH with SSH_HOST and SSH_USER, the
// address of this runner.
//
// When that last answer is the wait page, the check asks for the file from the host instead,
// with curl over SSH, with the same requirements and the same seconds (from-host.js). If that
// passes, the file passes, and the run gets a warning. Any other wrong answer, or no answer,
// fails without asking the host for the file.
//
// The log is public and read by GitHub Actions, so everything the host sent goes through the
// rules of log-line.js first.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'

import { askFromHost, checkFromHost, headOf, whyNoAnswer } from './from-host.js'
import { designSystemKey, failedAt, logRunnerAddress } from './host-ssh.js'
import { describeAnswer, errorAnnotation, excerpt } from './log-line.js'
import { isWaitPageAnswer, waitPageReason } from './wait-page.js'

export const files = ['index.json', 'manifests/components.json']

const guide = 'docs/designsysteem-publiceren.md'
// Asks for the file as it is, without compression.
const headers = { 'accept-encoding': 'identity' }

/**
 * Asks `site` for each file until it is the file in `buildDir`, for at most `seconds` per file,
 * and then from the host if the runner gets the wait page. Returns true when all of them are.
 */
export async function checkStorybook(
  site,
  buildDir,
  { env = process.env, log = console.log, pause = 5000, seconds = 0 } = {},
) {
  for (const file of files) {
    const url = `${site}/${file}`
    const built = JSON.parse(readFileSync(path.join(buildDir, file), 'utf8'))

    if (!(await checkFile(url, built, { env, log, pause, seconds }))) {
      return false
    }
  }

  return true
}

/** Asks for `url` once from the runner. Returns what it answered, or why there is no answer. */
async function ask(url) {
  let response

  try {
    response = await fetch(url, { headers, redirect: 'manual', signal: AbortSignal.timeout(10_000) })

    return { ...headOf(response), body: await response.text() }
  } catch (error) {
    // The status is there when the headers arrived and the body didn't.
    return { ...(response && headOf(response)), problem: error.cause?.code ?? error.name }
  }
}

/** Checks one file, from the runner and, behind the wait page, from the host. */
async function checkFile(url, built, { env, log, pause, seconds }) {
  const user = env['SSH_USER'] ?? ''
  const deadline = Date.now() + seconds * 1000
  // The last attempt that the host answered. A later one may time out without an answer.
  let lastAnswer

  for (;;) {
    const answer = await ask(url)
    const reason = whyNot(answer, built, user)

    if (reason === undefined) {
      log(`${url} is the file of this build.`)

      return true
    }

    lastAnswer = answer.status === undefined ? lastAnswer : answer
    log(
      `${url} is not the file of this build yet: ${reason}.` +
        (answer.status === undefined ? '' : ` The answer: ${describeAnswer(answer, user)}.`),
    )

    if (Date.now() >= deadline) {
      break
    }

    await sleep(pause)
  }

  if (lastAnswer === undefined) {
    log(`${url} gave no answer at all.`)
  } else {
    log(`The last answer of ${url}: ${describeAnswer(lastAnswer, user)}.`)
    log(lastAnswer.body === undefined ? 'The body of that answer did not arrive.' : excerpt(lastAnswer.body, user))
  }

  log(failedAt())
  await logRunnerAddress({ env, key: designSystemKey, log })

  const blocked = isWaitPageAnswer(lastAnswer)

  if (blocked) {
    const attempt = async () => {
      const answer = await askFromHost(url, { env, headers, key: designSystemKey })
      const reason = whyNot(answer, built, user)

      if (reason === undefined) {
        return undefined
      }

      return answer.status === undefined ? `${reason}.` : `${reason}. The answer: ${describeAnswer(answer, user)}.`
    }

    if (await checkFromHost(url, attempt, { env, guide, log, pause, seconds })) {
      return true
    }
  }

  if (env['GITHUB_ACTIONS'] === 'true') {
    log(
      errorAnnotation(
        'Storybook check failed',
        `${url} does not answer 200 with the file of this build` +
          `${blocked ? `: ${waitPageReason}. The check from the host failed too` : ''}. See ${guide}.`,
      ),
    )
  }

  return false
}

/**
 * Says why the answer is not `built`, without the name in `user`, or returns nothing when it
 * is.
 */
function whyNot(answer, built, user) {
  const { body, problem, status } = answer

  if (status === undefined || problem !== undefined) {
    return whyNoAnswer(answer, user)
  }

  // Before the status, so the log names this page whatever the status is.
  if (isWaitPageAnswer(answer)) {
    return waitPageReason
  }

  if (status !== 200) {
    return 'the status is not 200'
  }

  let served

  try {
    served = JSON.parse(body)
  } catch {
    // Not the message of the error: it quotes the body.
    return 'the body is not JSON'
  }

  return isDeepStrictEqual(served, built) ? undefined : 'the JSON differs from the file of the build'
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [site, buildDir, seconds = '0'] = process.argv.slice(2)

  // Seconds that are no number would make a deadline that never comes.
  if (site === undefined || buildDir === undefined || !Number.isFinite(Number(seconds))) {
    console.error(
      'Usage: node scripts/check-storybook.js <address of the site> <folder of the Storybook build> [seconds to try each file]',
    )
    process.exit(2)
  }

  if (!(await checkStorybook(site, buildDir, { seconds: Number(seconds) }))) {
    process.exit(1)
  }
}
