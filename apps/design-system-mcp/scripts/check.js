// Asks an MCP server of the design system what an agent asks first, and checks the answers
// against the manifests of the Storybook that it should show. Dependency-free, so the workflow
// runs it right after a deploy, on the real address.
//
//   node scripts/check.js <address of the server> <folder of the Storybook build>
//     [seconds to try]
//
// Fails (exit code 1) if the server doesn't answer, answers with a redirect, offers other tools
// than the three for the documentation, or leaves a component of the build out of the overview.
// With a number of seconds it tries again until the server answers, because the host starts the
// app on the first request after a restart. It says so when the answer is the wait page of the
// host against bots. A failure also logs the time, what the runner got on its last POST and,
// over SSH with SSH_HOST and SSH_USER, the address of this runner.
//
// When the last answer is the wait page, or is not a 200 while a GET on /index.json gets that
// page, the check asks from the host instead: the same calls with curl over SSH, with the same
// requirements and the same seconds (from-host.js). If that passes, the check passes, and the
// run gets a warning. Any other wrong answer, or no answer, fails without asking the host.
//
// The log is public and read by GitHub Actions, so everything the server sent goes through the
// rules of log-line.js before it is printed.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

import { askFromHost, checkFromHost, headOf, whyNoAnswer } from './from-host.js'
import { designSystemKey, failedAt, logRunnerAddress } from './host-ssh.js'
import { describeAnswer as describeHead, errorAnnotation, logLine, redact } from './log-line.js'
import { isWaitPageAnswer, waitPageReason } from './wait-page.js'

const guideFile = 'docs/designsysteem-publiceren.md'
const guide = `${guideFile}, under "Als het niet werkt"`

// How long one POST may take, from the runner and from the host.
const postSeconds = 20

let nextId = 1

export async function callTool(url, name, args, ask) {
  const result = await rpc(url, 'tools/call', { arguments: args, name }, ask)

  assert.notEqual(result.isError, true, `${name} answered an error: ${result.content?.[0]?.text}`)

  return result.content[0].text
}

/**
 * Throws if the server at `url` doesn't show the components of the build in `storybookDir`.
 * `ask` sends one request and returns the answer: from this computer, unless it asks the host.
 */
export async function check(url, storybookDir, { ask } = {}) {
  const { components } = JSON.parse(readFileSync(path.join(storybookDir, 'manifests/components.json'), 'utf8'))
  const ids = Object.keys(components)

  assert.ok(ids.length > 0, 'The build has no components to look for')

  const initialized = await rpc(
    url,
    'initialize',
    {
      capabilities: {},
      clientInfo: { name: 'design-system-check', version: '1' },
      protocolVersion: '2025-06-18',
    },
    ask,
  )

  assert.ok(initialized.serverInfo, 'initialize answered without serverInfo')

  const { tools } = await rpc(url, 'tools/list', {}, ask)

  assert.deepEqual(tools.map((tool) => tool.name).sort(), ['docs-list', 'docs-show', 'docs-show-story'])

  const overview = await callTool(url, 'docs-list', {}, ask)
  const missing = ids.filter((id) => !overview.includes(`(${id})`))

  assert.deepEqual(missing, [], `docs-list leaves out ${missing.length} of ${ids.length} components of the build`)

  // One component with props, to show that docs-show reads the manifest and not only the
  // overview.
  const withProps = ids.find((id) => Object.keys(components[id].reactComponentMeta?.props ?? {}).length > 0)

  if (withProps !== undefined) {
    const shown = await callTool(url, 'docs-show', { id: withProps }, ask)

    assert.ok(shown.includes('## Props'), `docs-show for ${withProps} gives no props`)

    for (const prop of Object.keys(components[withProps].reactComponentMeta.props)) {
      assert.ok(shown.includes(prop), `docs-show for ${withProps} leaves out the prop ${prop}`)
    }
  }

  return { components: ids.length }
}

/**
 * Checks the server at `url` until it passes, for at most `seconds`, and then from the host if
 * the runner gets the wait page. Returns true when it passed.
 */
export async function checkServer(
  url,
  storybookDir,
  { env = process.env, log = console.log, logError = console.error, pause = 5000, seconds = 0 } = {},
) {
  const user = env['SSH_USER'] ?? ''
  const reasonOf = (error) => redact(error instanceof Error ? error.message : String(error), user)
  const passed = ({ components }) => `${url} answers, and docs-list names all ${components} components of the build.`
  const deadline = Date.now() + seconds * 1000
  // The last request that got an answer. A later one may time out without one.
  let lastAnswer
  const ask = (address, request) =>
    askFromRunner(address, request, (answer) => {
      lastAnswer = answer
    })
  let reason

  for (;;) {
    try {
      log(passed(await check(url, storybookDir, { ask })))

      return true
    } catch (error) {
      reason = reasonOf(error)
    }

    if (Date.now() >= deadline) {
      break
    }

    log(`${url} does not pass yet: ${logLine(reason)}`)
    await sleep(pause)
  }

  logError(`${url} failed the check: ${logLine(reason)}`)
  logError(failedAt())
  logError(
    lastAnswer === undefined
      ? `${url} gave no answer at all.`
      : `The last answer of ${url} to a POST: ${describeHead(lastAnswer, user)}.`,
  )
  await logRunnerAddress({ env, key: designSystemKey, log: logError })

  const blocked = await runnerIsBlocked(url, lastAnswer, { log: logError, user })

  if (blocked) {
    const fromHost = (address, request) =>
      askFromHost(address, { ...request, env, key: designSystemKey, seconds: postSeconds })
    const attempt = async () => {
      try {
        log(`From the host, ${passed(await check(url, storybookDir, { ask: fromHost }))}`)
      } catch (error) {
        return logLine(reasonOf(error))
      }
    }

    if (await checkFromHost(url, attempt, { env, guide: guideFile, log, pause, seconds })) {
      return true
    }
  }

  if (env['GITHUB_ACTIONS'] === 'true') {
    const also = blocked ? ' The runner gets the wait page, and the check from the host failed too.' : ''

    logError(errorAnnotation('Check ds.heerenveen.org/mcp failed', `${url} failed the check: ${reason}${also}`))
  }

  return false
}

/**
 * Says what an answer that is not a 200 means and where to look. The app answers with plain
 * text, so any other kind of answer, such as the HTML page of the web server, came from the
 * host and never reached the app.
 */
export function describeAnswer(method, answer) {
  const status = answer.status
  const contentType = answer.contentType ?? 'none'
  const seen = `${answered(method, answer)}.`
  const fromApp = contentType.startsWith('text/plain')

  if (status >= 300 && status < 400) {
    const location = answer.location ?? 'no address'

    return `${seen} It redirects to ${location}. The check follows no redirect: a client that follows a 301 sends a GET, which the app refuses. See ${guide}, the item about 301.`
  }

  if (fromApp && status >= 500) {
    return `${seen} The app answered with an error. Read stderr.log in domains/ds.heerenveen.org/mcp on the host. See ${guide}, the item about 500 or 503.`
  }

  if (fromApp) {
    return `${seen} The app answered, so the request reached it, but not on a path it serves. Check the address of the app in Setup Node.js App. See ${guide}, the item about 404.`
  }

  if (status === 404) {
    return `${seen} That is the page of the web server, not of the app: the host does not send this address to the Node.js app, or the app does not exist. Check Setup Node.js App on the host (step 7 of "Eenmalig instellen"). See ${guide}, the item about 404.`
  }

  if (status >= 500) {
    return `${seen} The host answered with an error, so the app probably does not start. Read stderr.log in domains/ds.heerenveen.org/mcp. See ${guide}, the item about 500 or 503.`
  }

  return `${seen} See ${guide}.`
}

export async function rpc(url, method, params, ask = askFromRunner) {
  const answer = await ask(url, {
    body: JSON.stringify({ id: nextId++, jsonrpc: '2.0', method, params }),
    headers: { accept: 'application/json, text/event-stream', 'content-type': 'application/json' },
  })

  // Only an answer from the host can miss: from here, fetch throws instead.
  if (answer.status === undefined || answer.problem !== undefined) {
    throw new Error(`${method}: ${whyNoAnswer(answer, '')}`)
  }

  // Before the status, so the message names this page whatever the status is.
  if (isWaitPageAnswer(answer)) {
    const server = answer.server ?? 'none'

    throw new Error(
      `${method} answered ${answer.status} (server: ${server}), and ${waitPageReason}. ` +
        `The request did not reach the app. See ${guide}, the item about the wait page.`,
    )
  }

  if (answer.status !== 200) {
    throw new Error(describeAnswer(method, answer))
  }

  // The answer is an event stream with one message, or plain JSON.
  const data = answer.contentType?.includes('text/event-stream')
    ? answer.body
        .split('\n')
        .find((line) => line.startsWith('data: '))
        ?.slice('data: '.length)
    : answer.body

  assert.ok(data, `${method} answered without a message`)

  let message

  try {
    message = JSON.parse(data)
  } catch {
    // Not the message of the error: it quotes the body, and a cut can leave half of a name.
    assert.fail(`${answered(method, answer)}, with a message that is not JSON. See ${guide}.`)
  }

  assert.equal(message.error, undefined, `${method} answered an error: ${JSON.stringify(message.error)}`)

  return message.result
}

/** Says who answered `method`: the status and the headers, without the body. */
function answered(method, { contentType, server, status }) {
  return `${method} answered ${status} (content-type: ${contentType ?? 'none'}${server ? `, server: ${server}` : ''})`
}

/**
 * Sends a request from this computer: a POST with a `body`, a GET without one. It follows no
 * redirect: an agent must reach the app on the address as it is. `seen` gets the answer as
 * soon as its status is there, so also when the body doesn't arrive.
 */
async function askFromRunner(url, { body, headers, seconds = postSeconds }, seen = () => {}) {
  const response = await fetch(url, {
    body,
    headers,
    method: body === undefined ? 'GET' : 'POST',
    redirect: 'manual',
    signal: AbortSignal.timeout(seconds * 1000),
  })
  const answer = headOf(response)

  seen(answer)
  answer.body = await response.text()

  return answer
}

/**
 * Says whether the runner gets the wait page: as its last answer, or, when that is not a 200,
 * on a GET of the Storybook next to the server. The protection of the host may answer a refused
 * POST in another way than with the page.
 */
async function runnerIsBlocked(url, lastAnswer, { log, user }) {
  if (isWaitPageAnswer(lastAnswer)) {
    return true
  }

  if (lastAnswer === undefined || lastAnswer.status === 200) {
    return false
  }

  const index = new URL('/index.json', url).href
  let answer

  try {
    answer = await askFromRunner(index, { headers: { 'accept-encoding': 'identity' }, seconds: 10 })
  } catch (error) {
    log(`A GET on ${index} from this runner gets no answer (${logLine(error.cause?.code ?? error.name)}).`)

    return false
  }

  const blocked = isWaitPageAnswer(answer)

  log(
    `A GET on ${index} from this runner: ${describeHead(answer, user)}. ` +
      (blocked ? 'It is the wait page of the host.' : 'It is not the wait page of the host.'),
  )

  return blocked
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [url, storybookDir, seconds = '0'] = process.argv.slice(2)

  // Seconds that are no number would make a deadline that never comes.
  if (url === undefined || storybookDir === undefined || !Number.isFinite(Number(seconds))) {
    console.error(
      'Usage: node scripts/check.js <address of the server> <folder of the Storybook build> [seconds to try]',
    )
    process.exit(2)
  }

  if (!(await checkServer(url, storybookDir, { seconds: Number(seconds) }))) {
    process.exit(1)
  }
}
