// Checks that the published Storybook serves the two files that the MCP server and every link
// rely on: each must answer 200 and be the file of this build. Dependency-free, so the workflow
// runs it right after a deploy, on the real address.
//
//   node scripts/check-storybook.js <address of the site> <folder of the Storybook build>
//     [seconds to try each file]
//
// Fails (exit code 1) on the first file that doesn't pass within the seconds. A redirect is not
// followed, so it fails too. Each failed attempt logs the status and the headers of the answer,
// and says so when the answer is the wait page of the host against bots. The failure also logs
// how the last answer starts, the time and, over SSH with SSH_HOST and SSH_USER, the address of
// this runner. The log is public and read by GitHub Actions, so everything the host sent goes
// through the rules of log-line.js first.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'

import { designSystemKey, failedAt, logRunnerAddress } from './host-ssh.js'
import { describeAnswer, errorAnnotation, excerpt, logLine } from './log-line.js'
import { isWaitPage, waitPageReason } from './wait-page.js'

export const files = ['index.json', 'manifests/components.json']

/**
 * Asks `site` for each file until it is the file in `buildDir`, for at most `seconds` per file.
 * Returns true when all of them are.
 */
export async function checkStorybook(
  site,
  buildDir,
  { env = process.env, log = console.log, pause = 5000, seconds = 0 } = {},
) {
  const user = env['SSH_USER'] ?? ''

  for (const file of files) {
    const url = `${site}/${file}`
    const built = JSON.parse(readFileSync(path.join(buildDir, file), 'utf8'))
    const deadline = Date.now() + seconds * 1000
    // The last attempt that the host answered. A later one may time out without an answer.
    let lastAnswer

    for (;;) {
      const answer = await ask(url)
      const reason = whyNot(answer, built)

      if (reason === undefined) {
        log(`${url} is the file of this build.`)
        break
      }

      lastAnswer = answer.response === undefined ? lastAnswer : answer
      log(
        `${url} is not the file of this build yet: ${logLine(reason)}.` +
          (answer.response === undefined ? '' : ` The answer: ${describe(answer.response, user)}.`),
      )

      if (Date.now() >= deadline) {
        if (lastAnswer === undefined) {
          log(`${url} gave no answer at all.`)
        } else {
          log(`The last answer of ${url}: ${describe(lastAnswer.response, user)}.`)
          log(
            lastAnswer.body === undefined ? 'The body of that answer did not arrive.' : excerpt(lastAnswer.body, user),
          )
        }

        log(failedAt())
        await logRunnerAddress({ env, key: designSystemKey, log })

        if (process.env['GITHUB_ACTIONS'] === 'true') {
          const blocked = lastAnswer !== undefined && whyNot(lastAnswer, built) === waitPageReason

          log(
            errorAnnotation(
              'Storybook check failed',
              `${url} does not answer 200 with the file of this build` +
                `${blocked ? `: ${waitPageReason}` : ''}. See docs/designsysteem-publiceren.md.`,
            ),
          )
        }

        return false
      }

      await sleep(pause)
    }
  }

  return true
}

/** Asks the host for `url` once. Returns what it answered, or why there is no answer. */
async function ask(url) {
  let response

  try {
    response = await fetch(url, {
      // The file as it is, without compression.
      headers: { 'accept-encoding': 'identity' },
      redirect: 'manual',
      signal: AbortSignal.timeout(10_000),
    })

    return { body: await response.text(), response }
  } catch (error) {
    // `response` is there when the headers arrived and the body didn't.
    return { error: error.cause?.code ?? error.name, response }
  }
}

/** The status and the headers that say who answered, as one line without the name in `user`. */
function describe(response, user) {
  const header = (name) => response.headers.get(name)

  return describeAnswer(
    {
      contentType: header('content-type'),
      location: header('location'),
      server: header('server'),
      status: response.status,
    },
    user,
  )
}

/** Says why the answer is not `built`, or returns nothing when it is. */
function whyNot({ body, error, response }, built) {
  if (error !== undefined) {
    return `${response === undefined ? 'there is no answer' : 'the answer broke off'} (${error})`
  }

  // Before the status, so the log names this page whatever the status is.
  if (body !== undefined && isWaitPage(response.headers.get('content-type'), body)) {
    return waitPageReason
  }

  if (response.status !== 200) {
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
