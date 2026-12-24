// The check from the host, for a runner that gets the wait page of the host against bots
// (wait-page.js). mijn.host can't turn that page off, so the check then asks for the same
// address with curl on the host, over SSH, and requires the same of the answer. It does
// nothing to get past the page: the request says that it is curl. The checks of
// ds.heerenveen.org and of the sources page on acceptance use this. Dependency-free.
//
// The log is public and read by GitHub Actions, so everything the host sent goes through the
// rules of log-line.js before it is printed.
import { setTimeout as sleep } from 'node:timers/promises'

import { runOnHost } from './host-ssh.js'
import { excerpt, redact, shorten, warningAnnotation } from './log-line.js'

const messageLength = 500

/**
 * Asks the host over SSH to ask for `url` with curl, which gets `seconds` for an answer,
 * checks the certificate and follows no redirect. With a `body`, it is a POST. `env` holds
 * SSH_HOST and SSH_USER, and `key` is the name of the key file in ~/.ssh. Returns what
 * readAnswer() does, and never throws.
 */
export async function askFromHost(url, { body, env, headers = {}, key, seconds = 10 }) {
  const command = [
    'curl',
    // Leaves out a settings file of curl on the host, which could skip the check of the
    // certificate or follow a redirect. curl only takes this as its first option.
    '--disable',
    ...['--silent', '--show-error', '--max-time', String(seconds), '--include'],
    ...Object.entries(headers).flatMap(([name, value]) => ['--header', quote(`${name}: ${value}`)]),
    // As it is: with --data, a body that starts with @ would name a file on the host.
    ...(body === undefined ? [] : ['--data-raw', quote(body)]),
    quote(url),
  ]

  const { output, problem, ...answer } = readAnswer(await runOnHost(command.join(' '), { env, key }))
  // What isn't an answer is for the log only. Redacted here, so no caller can cut the name of
  // the account in half.
  const clean = (text) => (text === undefined ? undefined : redact(text, env['SSH_USER'] ?? ''))

  return { ...answer, output: clean(output), problem: clean(problem) }
}

/**
 * Calls `attempt`, which asks for `url` from the host, until it returns nothing, for at most
 * `seconds`, with `pause` milliseconds in between. It returns why it didn't pass otherwise, as
 * text that is safe to log. A pass marks the run with a warning that points to `guide`,
 * because nobody checked the site from outside. Returns true when it passed.
 */
export async function checkFromHost(url, attempt, { env, guide, log, pause, seconds }) {
  if ((env['SSH_HOST'] ?? '') === '' || (env['SSH_USER'] ?? '') === '') {
    log('No check from the host: SSH_HOST or SSH_USER is not set.')

    return false
  }

  log(`The runner gets the wait page of the host, so the check asks ${url} from the host, for ${seconds} seconds.`)

  const deadline = Date.now() + seconds * 1000

  for (;;) {
    const reason = await attempt()

    if (reason === undefined) {
      break
    }

    log(`From the host, ${url} does not pass yet: ${reason}`)

    if (Date.now() >= deadline) {
      return false
    }

    await sleep(pause)
  }

  log(`From the host, ${url} passes.`)

  if (env['GITHUB_ACTIONS'] === 'true') {
    log(
      warningAnnotation(
        'Checked from the host only',
        `The runner got the wait page of the host, so ${url} was not checked from outside. ` +
          `It passed when asked from the host. See ${guide}.`,
      ),
    )
  }

  return true
}

/** The status of a response of fetch and the headers that say who answered. */
export function headOf(response) {
  const header = (name) => response.headers.get(name) ?? undefined

  return {
    contentType: header('content-type'),
    location: header('location'),
    server: header('server'),
    status: response.status,
  }
}

/**
 * Reads what a run of `curl --include` printed. Returns the status, the headers and the body of
 * the answer, if there is one, and why the run failed, if it did. Without an answer, `output`
 * holds what was printed, if anything was.
 */
export function readAnswer({ problem, stdout }) {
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

    // Only when it was sent. Several headers count as one list.
    const robots = [...head.matchAll(/^x-robots-tag:[ \t]*(.*?)[ \t\r]*$/gim)].map((match) => match[1])

    if (robots.length > 0) {
      answer.robotsTag = robots.join(', ')
    }
  }

  if (answer !== undefined) {
    return { ...answer, body: rest, problem }
  }

  return { output: stdout === '' ? undefined : stdout, problem }
}

/**
 * Says why there is no whole answer, without the name in `user`: there is none, or it broke
 * off. Shows how the output starts when the host printed something that is no HTTP answer.
 */
export function whyNoAnswer({ output, problem, status }, user) {
  const what = status === undefined ? 'there is no answer' : 'the answer broke off'
  const why = problem === undefined ? '' : ` (${shorten(problem, messageLength, user)})`
  const shown = output === undefined ? '' : `. The output of the host is no HTTP answer. ${excerpt(output, user)}`

  return `${what}${why}${shown}`
}

/** Returns `text` between quotes that a shell reads as it is. */
function quote(text) {
  return `'${String(text).replaceAll("'", String.raw`'\''`)}'`
}
