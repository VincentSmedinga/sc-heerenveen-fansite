import { execFile } from 'node:child_process'
import { createServer } from 'node:http'
import path from 'node:path'
import { promisify } from 'node:util'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { createMcpServer } from '../src/server.ts'
import { listen } from '../src/test-client.ts'
import { check, checkServer } from './check.js'
import { fakeSsh, runnerAddress } from './fake-ssh.js'

const fixtureDir = path.resolve(import.meta.dirname, '../src/fixtures')

describe('the check of the MCP server on the host', () => {
  const servers = []

  async function start(server) {
    servers.push(server)

    return listen(server)
  }

  afterEach(async () => {
    await Promise.all(servers.splice(0).map((server) => new Promise((resolve) => server.close(resolve))))
  })

  it('passes against the app with the manifests of the build', async () => {
    const url = await start(createMcpServer({ storybookDir: fixtureDir }))

    await expect(check(url, fixtureDir)).resolves.toEqual({ components: 2 })
  })

  it('passes on the address with a slash, which is the public one', async () => {
    const url = await start(createMcpServer({ storybookDir: fixtureDir }))

    await expect(check(`${url}/`, fixtureDir)).resolves.toEqual({ components: 2 })
  })

  // A client that follows a 307 sends the POST again, so a check that follows it passes here.
  it.each([301, 307])('fails on a %s redirect, also when the other address would pass', async (status) => {
    const target = await start(createMcpServer({ storybookDir: fixtureDir }))
    const url = await start(
      createServer((request, response) => {
        response.writeHead(status, { 'content-type': 'text/html', location: `${target}/`, server: 'LiteSpeed' })
        response.end()
      }),
    )

    await expect(check(url, fixtureDir)).rejects.toThrow(
      new RegExp(
        `initialize answered ${status} .*It redirects to ${target}/\\. .*follows no redirect.*docs/designsysteem-publiceren\\.md.*the item about 301`,
      ),
    )
  })

  it('says the host answered, and where to look, when the web server sends an HTML 404 without reaching the app', async () => {
    const url = await start(
      createServer((request, response) => {
        response.writeHead(404, { 'content-type': 'text/html', server: 'LiteSpeed' })
        response.end('<!DOCTYPE html><title>404 Not Found</title>')
      }),
    )

    await expect(check(url, fixtureDir)).rejects.toThrow(
      /initialize answered 404 \(content-type: text\/html, server: LiteSpeed\)\. That is the page of the web server, not of the app.*Setup Node\.js App.*docs\/designsysteem-publiceren\.md/,
    )
  })

  it('says the app answered when the path is not one the app serves', async () => {
    const url = await start(createMcpServer({ storybookDir: fixtureDir }))

    await expect(check(url.replace('/mcp', '/other'), fixtureDir)).rejects.toThrow(
      /initialize answered 404 \(content-type: text\/plain.*The app answered, so the request reached it/,
    )
  })

  it('points to stderr.log when the host answers with an error', async () => {
    const url = await start(
      createServer((request, response) => {
        response.writeHead(503, { 'content-type': 'text/html' })
        response.end('<title>503</title>')
      }),
    )

    await expect(check(url, fixtureDir)).rejects.toThrow(/answered 503.*the app probably does not start.*stderr\.log/)
  })

  it('refuses seconds that are no number, because it would never stop trying', async () => {
    const script = path.join(import.meta.dirname, 'check.js')
    const run = promisify(execFile)(process.execPath, [script, 'http://127.0.0.1:1/mcp/', fixtureDir, '90s'], {
      timeout: 3000,
    })

    await expect(run).rejects.toMatchObject({ code: 2, stderr: expect.stringContaining('Usage:') })
  })

  // One second of trying, so the script also logs an attempt that it tries again.
  it('lets nothing the server sends become a command to GitHub Actions', { timeout: 20_000 }, async () => {
    const hostile = 'no\n::error::a\r\n  ::add-mask::b ##[error]c'
    const url = await start(
      createServer((request, response) => {
        const chunks = []

        request.on('data', (chunk) => chunks.push(chunk))
        request.on('end', () => {
          const { method } = JSON.parse(Buffer.concat(chunks).toString('utf8'))
          const result = {
            initialize: { serverInfo: {} },
            'tools/call': { content: [{ text: hostile }], isError: true },
            'tools/list': { tools: [{ name: 'docs-list' }, { name: 'docs-show' }, { name: 'docs-show-story' }] },
          }[method]

          response.writeHead(200, { 'content-type': 'application/json' })
          response.end(JSON.stringify({ id: 1, jsonrpc: '2.0', result }))
        })
      }),
    )
    const run = promisify(execFile)(
      process.execPath,
      [path.join(import.meta.dirname, 'check.js'), url, fixtureDir, '1'],
      { env: { ...process.env, GITHUB_ACTIONS: 'true' } },
    )
    const { stderr, stdout } = await run.catch((error) => error)
    const lines = `${stdout}${stderr}`.split(/[\r\n]/)
    const commands = lines.filter((line) => line.trimStart().startsWith('::'))

    expect(commands).toEqual([expect.stringMatching(/^::error title=Check ds\.heerenveen\.org\/mcp failed::/)])
    expect(lines.join('\n')).not.toContain('##[')
    expect(stdout).toContain('does not pass yet: docs-list answered an error: no\\n')
    expect(stderr).toContain('failed the check: docs-list answered an error: no\\n')
  })

  /** Runs the script with one attempt, against a host that gives `answer` to every request. */
  async function runAgainst({ body = '', headers = {}, status = 200 }, options) {
    const url = await start(
      createServer((request, response) => {
        response.writeHead(status, headers)
        response.end(body)
      }),
    )
    const ssh = fakeSsh(options)
    const result = await promisify(execFile)(
      process.execPath,
      [path.join(import.meta.dirname, 'check.js'), url, fixtureDir, '0'],
      { env: { ...process.env, ...ssh.env, GITHUB_ACTIONS: 'true' } },
    ).then(
      ({ stderr, stdout }) => ({ code: 0, output: stdout + stderr }),
      (error) => ({ code: error.code, output: error.stdout + error.stderr }),
    )
    const calls = ssh.calls()

    ssh.remove()

    return { ...result, calls, home: ssh.env.HOME }
  }

  const waitPage = {
    body: '<!DOCTYPE html><title>One moment, please...</title>',
    headers: { 'content-type': 'text/html', server: 'openresty/1.31.1.1' },
  }

  it('fails on the wait page of the host, and says that the host sent it', async () => {
    const { code, output } = await runAgainst(waitPage)

    expect(code).toBe(1)
    expect(output).toMatch(
      /^::error title=Check ds\.heerenveen\.org\/mcp failed::.*initialize answered 200 \(server: openresty\/1\.31\.1\.1\), and the host sent its wait page against bots, "One moment, please\.\.\."\. The request did not reach the app\..*the item about the wait page\./m,
    )
  })

  it('names the wait page whatever its status is', async () => {
    const { output } = await runAgainst({ ...waitPage, status: 503 })

    expect(output).toContain('initialize answered 503 (server: openresty/1.31.1.1), and the host sent its wait page')
  })

  it('says who sent another HTML page, without a word of a wait page and without quoting it', async () => {
    const { code, output } = await runAgainst({
      body: '<!DOCTYPE html><title>Even geduld</title>',
      headers: { 'content-type': 'text/html', server: 'LiteSpeed' },
    })

    expect(code).toBe(1)
    expect(output).toContain(
      'initialize answered 200 (content-type: text/html, server: LiteSpeed), with a message that is not JSON.',
    )
    expect(output).not.toContain('wait page')
    expect(output).not.toContain('DOCTYPE')
  })

  it('logs the time and the address of this runner after it failed', async () => {
    const { calls, home, output } = await runAgainst(waitPage)

    expect(output).toMatch(/^The check failed at \S+Z \(UTC\)\.$/m)
    expect(output).toContain(`The runner reaches the host over SSH from the address ${runnerAddress}.`)
    expect(calls).toContain(`${home}/.ssh/designsystem_key\n`)
  })

  it('says why the address of this runner is unknown', async () => {
    const { code, output } = await runAgainst(waitPage, { lines: "echo 'Permission denied' >&2\nexit 255\n" })

    expect(code).toBe(1)
    expect(output).toContain('The address of the runner is unknown: ssh: exit code 255, Permission denied.')
  })

  it('logs no account name and no cookie of what the server sent', async () => {
    const { output } = await runAgainst({
      headers: { location: '/acct1234/x Set-Cookie: id=secret-value', server: 'acct1234' },
      status: 301,
    })

    expect(output).toContain('It redirects to /…/x')
    expect(output).not.toContain('acct1234')
    expect(output).not.toContain('secret-value')
  })

  it('prints the failure as an annotation of the run on GitHub, and exits with 1', async () => {
    const url = await start(
      createServer((request, response) => {
        response.writeHead(404, { 'content-type': 'text/html', server: 'LiteSpeed' })
        response.end('<title>404 Not Found</title>')
      }),
    )
    const run = promisify(execFile)(
      process.execPath,
      [path.join(import.meta.dirname, 'check.js'), url, fixtureDir, '0'],
      {
        env: { ...process.env, GITHUB_ACTIONS: 'true' },
      },
    )

    await expect(run).rejects.toMatchObject({
      code: 1,
      stderr: expect.stringMatching(/^::error title=Check ds\.heerenveen\.org\/mcp failed::.*initialize answered 404/m),
    })
  })
})

describe('the check of the MCP server behind the wait page', () => {
  const servers = []
  let ssh

  beforeEach(() => {
    ssh = fakeSsh()
  })

  afterEach(async () => {
    ssh.remove()
    await Promise.all(
      servers.splice(0).map((server) => {
        server.closeAllConnections()

        return new Promise((resolve) => server.close(resolve))
      }),
    )
  })

  const waitPage = {
    body: '<!DOCTYPE html><title>One moment, please...</title>',
    headers: { 'content-type': 'text/html', server: 'openresty/1.31.1.1' },
  }
  // What the protection of the host may answer a refused POST, instead of the wait page.
  const refused = { headers: { 'content-type': 'text/html', server: 'openresty/1.31.1.1' }, status: 415 }
  const fine = { body: '{}', headers: { 'content-type': 'application/json' } }
  const notAnswering = null

  /**
   * A host with the app behind it. The runner gets `post` for a POST and `index` for a GET on
   * /index.json. curl, which only the host asks with, reaches the app, unless `inside` gives an
   * answer for that request. An answer `null` closes the connection without a word.
   */
  async function twoSides({ index = waitPage, inside = () => undefined, post = () => waitPage } = {}) {
    const app = createMcpServer({ storybookDir: fixtureDir })
    const asked = { inside: [], outside: [] }
    const server = createServer((request, response) => {
      const answer = (given) => {
        if (given === null) {
          request.socket.destroy()

          return
        }

        response.writeHead(given.status ?? 200, given.headers)
        response.end(given.body)
      }

      if (!request.headers['user-agent'].startsWith('curl/')) {
        asked.outside.push(`${request.method} ${request.url}`)
        answer(request.method === 'GET' ? index : post(asked.outside.length - 1))

        return
      }

      asked.inside.push(`${request.method} ${request.url}`)

      const given = inside(asked.inside.length - 1)

      if (given === undefined) {
        app.emit('request', request, response)
      } else {
        answer(given)
      }
    })

    servers.push(server)

    return { asked, url: `${await listen(server)}/` }
  }

  async function run(url, options) {
    const lines = []
    const passed = await checkServer(url, fixtureDir, {
      env: { ...ssh.env, GITHUB_ACTIONS: 'true' },
      log: (line) => lines.push(line),
      logError: (line) => lines.push(line),
      pause: 0,
      ...options,
    })

    return { annotations: lines.filter((line) => line.startsWith('::')), output: lines.join('\n'), passed }
  }

  /** The bodies that went to the host, as the JSON-RPC method and the tool of each call. */
  const calls = () =>
    [...ssh.calls().matchAll(/--data-raw '(.*)' 'http/g)].map(([, body]) => {
      const { method, params } = JSON.parse(body.replaceAll(String.raw`'\''`, "'"))

      return params.name === undefined ? method : `${method} ${params.name}`
    })

  it('passes when the same calls pass from the host, with a warning and what the runner got', async () => {
    const { asked, url } = await twoSides()
    const { annotations, output, passed } = await run(url)

    expect(passed).toBe(true)
    expect(asked.outside).toEqual(['POST /mcp/'])
    expect(calls()).toEqual(['initialize', 'tools/list', 'tools/call docs-list', 'tools/call docs-show'])
    expect(ssh.calls()).toContain(
      "curl --disable --silent --show-error --max-time 20 --include --header 'accept: application/json, text/event-stream' --header 'content-type: application/json' --data-raw ",
    )
    expect(output).toContain(
      `The last answer of ${url} to a POST: status 200, content-type: text/html, server: openresty/1.31.1.1.`,
    )
    expect(output).toMatch(/^The check failed at \S+Z \(UTC\)\.$/m)
    expect(output).toContain(`The runner reaches the host over SSH from the address ${runnerAddress}.`)
    expect(output).toContain(`From the host, ${url} answers, and docs-list names all 2 components of the build.`)
    expect(annotations).toEqual([
      expect.stringMatching(
        /^::warning title=Checked from the host only::The runner got the wait page of the host, so \S+ was not checked from outside\..*docs\/designsysteem-publiceren\.md\.$/,
      ),
    ])
  })

  it('passes on a refused POST while index.json gets the wait page, and logs both answers', async () => {
    const { asked, url } = await twoSides({ post: () => refused })
    const { output, passed } = await run(url)

    expect(passed).toBe(true)
    expect(asked.outside).toEqual(['POST /mcp/', 'GET /index.json'])
    expect(output).toContain(
      `The last answer of ${url} to a POST: status 415, content-type: text/html, server: openresty/1.31.1.1.`,
    )
    expect(output).toContain(
      `A GET on ${new URL('/index.json', url).href} from this runner: status 200, content-type: text/html, server: openresty/1.31.1.1. It is the wait page of the host.`,
    )
  })

  it.each([
    ['a refused POST while index.json is fine', { index: fine, post: () => refused }],
    ['a refused POST while index.json gives no answer', { index: notAnswering, post: () => refused }],
    ['a POST without an answer, even with the wait page on index.json', { post: () => notAnswering }],
    ['a 200 that is not the answer of the app, even with the wait page on index.json', { post: () => fine }],
  ])('does not ask the host after %s', async (_name, sides) => {
    const { asked, url } = await twoSides(sides)
    const { annotations, passed } = await run(url)

    expect(passed).toBe(false)
    expect(asked.inside).toEqual([])
    expect(annotations).toEqual([expect.not.stringContaining('host failed')])
  })

  it('goes to the host when the wait page was the last answer, and no answer came after it', async () => {
    const { url } = await twoSides({ post: (before) => (before === 0 ? waitPage : notAnswering) })
    const { passed } = await run(url, { pause: 100, seconds: 1 })

    expect(passed).toBe(true)
  })

  it('stays red when another answer came after the wait page', async () => {
    const { asked, url } = await twoSides({
      index: fine,
      post: (before) => (before === 0 ? waitPage : refused),
    })
    const { passed } = await run(url, { pause: 100, seconds: 1 })

    expect(passed).toBe(false)
    expect(asked.inside).toEqual([])
  })

  it.each([
    [
      'an error of the app',
      { body: 'broken', headers: { 'content-type': 'text/plain' }, status: 503 },
      'initialize answered 503',
    ],
    ['a redirect', { headers: { location: '/x' }, status: 301 }, 'It redirects to /x'],
    ['the wait page too', waitPage, 'the host sent its wait page'],
    ['no answer', notAnswering, 'initialize: there is no answer (ssh: exit code'],
  ])('fails when the host gets %s, and says why', async (_name, answer, reason) => {
    const { url } = await twoSides({ inside: () => answer })
    const { annotations, output, passed } = await run(url)

    expect(passed).toBe(false)
    expect(output).toContain(`From the host, ${url} does not pass yet: `)
    expect(output.split(`From the host, ${url} does not pass yet: `)[1]).toContain(reason)
    expect(annotations).toEqual([
      expect.stringMatching(
        /^::error title=Check ds\.heerenveen\.org\/mcp failed::.*The runner gets the wait page, and the check from the host failed too\.$/,
      ),
    ])
  })

  it('asks the host again, because the first request there may only start the app', async () => {
    const { asked, url } = await twoSides({ inside: (before) => (before < 2 ? { status: 503 } : undefined) })
    const { passed } = await run(url, { pause: 100, seconds: 3 })

    expect(passed).toBe(true)
    // Two failed attempts of one call each, and one of four calls.
    expect(asked.inside).toHaveLength(6)
  }, 20_000)

  it('fails when curl on the host ends badly, also after an answer that would pass', async () => {
    ssh.remove()
    ssh = fakeSsh({ lines: 'for command; do :; done\nsh -c "$command"; exit 1\n' })

    const { url } = await twoSides()
    const { output, passed } = await run(url)

    expect(passed).toBe(false)
    expect(output).toContain('initialize: the answer broke off (ssh: exit code 1)')
  })

  it('fails when SSH fails, and says why without the account name', async () => {
    ssh.remove()
    ssh = fakeSsh({ lines: "echo 'acct1234@host.example: Network is unreachable' >&2\nexit 255\n" })

    const { url } = await twoSides()
    const { output, passed } = await run(url)

    expect(passed).toBe(false)
    expect(output).toContain('there is no answer (ssh: exit code 255, …@host.example: Network is unreachable)')
    expect(output).not.toContain('acct1234')
  })

  it('exits with 0 as the workflow runs it', async () => {
    const { url } = await twoSides()
    const { stdout } = await promisify(execFile)(
      process.execPath,
      [path.join(import.meta.dirname, 'check.js'), url, fixtureDir, '0'],
      { env: { ...process.env, ...ssh.env, GITHUB_ACTIONS: 'true' } },
    )

    expect(stdout).toContain('::warning title=Checked from the host only::')
  })
})
