// Checks that the published Storybook serves the two files that the MCP server and every link
// rely on: each must answer 200 and be the file of this build. Dependency-free, so the workflow
// runs it right after a deploy, on the real address.
//
//   node scripts/check-storybook.js <address of the site> <folder of the Storybook build>
//     [seconds to try each file]
//
// Fails (exit code 1) on the first file that doesn't pass within the seconds. A redirect is not
// followed, so it fails too. Each failed attempt logs the status and the headers of the answer,
// and the failure also logs how the last answer starts. The log is public and read by GitHub
// Actions, so everything the host sent goes through logLine first.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'

import { redact } from './host-report.js'
import { errorAnnotation, logLine } from './log-line.js'

export const files = ['index.json', 'manifests/components.json']

// How much of the last answer the log shows.
const excerptLength = 500

/**
 * Asks `site` for each file until it is the file in `buildDir`, for at most `seconds` per file.
 * Returns true when all of them are.
 */
export async function checkStorybook(site, buildDir, { log = console.log, pause = 5000, seconds = 0 } = {}) {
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
          (answer.response === undefined ? '' : ` The answer: ${describe(answer.response)}.`),
      )

      if (Date.now() >= deadline) {
        if (lastAnswer === undefined) {
          log(`${url} gave no answer at all.`)
        } else {
          log(`The last answer of ${url}: ${describe(lastAnswer.response)}.`)
          log(excerpt(lastAnswer.body))
        }

        if (process.env['GITHUB_ACTIONS'] === 'true') {
          log(
            errorAnnotation(
              'Storybook check failed',
              `${url} does not answer 200 with the file of this build. See docs/designsysteem-publiceren.md.`,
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

/** The status and the headers that say who answered, as one line. */
function describe(response) {
  const header = (name) => response.headers.get(name) ?? 'none'
  const location = response.headers.get('location')

  return logLine(
    `status ${response.status}, content-type: ${header('content-type')}, server: ${header('server')}` +
      (location === null ? '' : `, redirects to: ${location}`),
  )
}

/** The start of the body, short, and without the account name of the host. */
function excerpt(body) {
  if (body === undefined) {
    return 'The body of that answer did not arrive.'
  }

  const text = redact(body)
  const shown = text.length > excerptLength ? `the first ${excerptLength} of ${text.length} characters` : 'all of it'

  return `Its body (${shown}): "${logLine(text.slice(0, excerptLength))}"`
}

/** Says why the answer is not `built`, or returns nothing when it is. */
function whyNot({ body, error, response }, built) {
  if (error !== undefined) {
    return `${response === undefined ? 'there is no answer' : 'the answer broke off'} (${error})`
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
