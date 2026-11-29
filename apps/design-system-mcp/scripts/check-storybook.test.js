import { execFile } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { checkStorybook } from './check-storybook.js'
import { fakeSsh, runnerAddress } from './fake-ssh.js'
import { designSystemKey } from './host-ssh.js'

const script = path.join(import.meta.dirname, 'check-storybook.js')
const workflow = readFileSync(path.resolve(import.meta.dirname, '../../../.github/workflows/storybook.yml'), 'utf8')

const index = { entries: { 'a--b': { id: 'a--b', title: 'A' } }, v: 5 }
const components = { components: { a: { name: 'A' } }, v: 0 }

const html = '<!DOCTYPE html>\n<title>Even geduld</title>'
const htmlAnswer = { body: html, headers: { 'content-type': 'text/html', server: 'LiteSpeed' } }
const right = (value) => ({ body: JSON.stringify(value), headers: { 'content-type': 'application/json' } })
// What the host sent a runner on 29 November 2026, cut down to what the check looks at.
const waitAnswer = {
  body: '<!DOCTYPE html><html><head><title>One moment, please...</title></head><body></body></html>',
  headers: { 'content-type': 'text/html', server: 'openresty/1.31.1.1' },
}
const blocked = 'the host sent its wait page against bots, "One moment, please..."'

describe('the check of Storybook on the host', () => {
  const servers = []
  let build
  let ssh

  beforeEach(() => {
    build = mkdtempSync(path.join(os.tmpdir(), 'storybook-build-'))
    mkdirSync(path.join(build, 'manifests'))
    writeFileSync(path.join(build, 'index.json'), JSON.stringify(index, null, 2))
    writeFileSync(path.join(build, 'manifests/components.json'), JSON.stringify(components))
    ssh = fakeSsh()
  })

  afterEach(async () => {
    rmSync(build, { force: true, recursive: true })
    ssh.remove()
    await Promise.all(servers.splice(0).map(close))
  })

  function close(server) {
    server.closeAllConnections()

    return new Promise((resolve) => server.close(resolve))
  }

  async function listen(handler) {
    const server = createServer(handler)

    servers.push(server)
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))

    return `http://127.0.0.1:${server.address().port}`
  }

  /** A host that answers each path with `answers[path]`, and the right file for the rest. */
  function host(answers = {}) {
    const rightFiles = { '/index.json': right(index), '/manifests/components.json': right(components) }

    return listen((request, response) => {
      const { body = '', headers = {}, status = 200 } = answers[request.url] ?? rightFiles[request.url] ?? {}

      response.writeHead(status, headers)
      response.end(body)
    })
  }

  /** Runs the script as the workflow does, with one attempt for each file. */
  function run(site) {
    return new Promise((resolve) => {
      execFile(
        process.execPath,
        [script, site, build, '0'],
        { env: { ...process.env, ...ssh.env, GITHUB_ACTIONS: 'true' } },
        (error, stdout, stderr) => resolve({ code: error?.code ?? 0, output: stdout + stderr }),
      )
    })
  }

  /** Runs the check in this process, and returns its result and the lines it logged. */
  async function check(site, options) {
    const lines = []
    const passed = await checkStorybook(site, build, {
      env: ssh.env,
      log: (line) => lines.push(line),
      pause: 0,
      ...options,
    })

    return { lines, output: lines.join('\n'), passed }
  }

  it('passes when the host serves both files of the build, in any layout', async () => {
    // The build file has indents and the answer doesn't, and here the keys have another order.
    const turned = `{"v":5,"entries":${JSON.stringify(index.entries)}}`
    const site = await host({ '/index.json': { body: turned } })
    const { code, output } = await run(site)

    expect(code).toBe(0)
    expect(output).toContain(`${site}/index.json is the file of this build.`)
    expect(output).toContain(`${site}/manifests/components.json is the file of this build.`)
  })

  it('refuses seconds that are no number, because it would never stop trying', async () => {
    const run = promisify(execFile)(process.execPath, [script, 'http://127.0.0.1:1', build, '60s'], { timeout: 3000 })

    await expect(run).rejects.toMatchObject({ code: 2, stderr: expect.stringContaining('Usage:') })
  })

  it('shows who answered each failed attempt, and how the last answer starts', async () => {
    const site = await host({ '/index.json': htmlAnswer })
    const { code, output } = await run(site)

    expect(code).toBe(1)
    expect(output).toContain(
      `${site}/index.json is not the file of this build yet: the body is not JSON. The answer: status 200, content-type: text/html, server: LiteSpeed.`,
    )
    expect(output).toContain(
      `The last answer of ${site}/index.json: status 200, content-type: text/html, server: LiteSpeed.`,
    )
    expect(output).toContain('Its body (all of it): "<!DOCTYPE html>\\n<title>Even geduld</title>"')
    expect(output).toContain(`::error title=Storybook check failed::${site}/index.json does not answer 200`)
  })

  it('cuts a long body short', async () => {
    const site = await host({ '/index.json': { body: `${'a'.repeat(500)}the-end` } })
    const { output } = await check(site)

    expect(output).toContain(`Its body (the first 500 of 507 characters): "${'a'.repeat(500)}"`)
    expect(output).not.toContain('the-end')
    expect(output).toContain('content-type: none, server: none')
  })

  it('follows no redirect, and shows where it points', async () => {
    const target = await host()
    const site = await host({ '/index.json': { headers: { location: `${target}/index.json` }, status: 301 } })
    const { output, passed } = await check(site)

    expect(passed).toBe(false)
    expect(output).toContain('the status is not 200')
    expect(output).toContain(`status 301, content-type: none, server: none, redirects to: ${target}/index.json`)
  })

  it('fails on another status than 200, even with the right file', async () => {
    const site = await host({ '/index.json': { ...right(index), status: 203 } })

    await expect(check(site)).resolves.toMatchObject({ passed: false })
  })

  it.each([
    ['another file', right({ ...index, v: 4 })],
    ['an empty answer', { body: '' }],
    ['the file with more after it', { body: `${JSON.stringify(index)}<!-- -->` }],
  ])('fails on %s', async (_name, answer) => {
    const site = await host({ '/index.json': answer })

    await expect(check(site)).resolves.toMatchObject({ passed: false })
  })

  it('fails when only the second file is wrong', async () => {
    const site = await host({ '/manifests/components.json': right({ components: {}, v: 0 }) })
    const { output, passed } = await check(site)

    expect(passed).toBe(false)
    expect(output).toContain(`${site}/index.json is the file of this build.`)
    expect(output).toContain('the JSON differs from the file of the build')
  })

  it('tries again until the host serves the file', async () => {
    let requests = 0
    const site = await listen((request, response) => {
      requests += 1

      const answer = requests === 1 ? htmlAnswer : right(request.url === '/index.json' ? index : components)

      response.writeHead(200, answer.headers)
      response.end(answer.body)
    })
    const { output, passed } = await check(site, { seconds: 30 })

    expect(passed).toBe(true)
    expect(output).toContain('status 200, content-type: text/html')
    expect(output).not.toContain('Its body')
  })

  it('keeps the last answer when the attempts after it get none', async () => {
    let requests = 0
    const site = await listen((request, response) => {
      requests += 1

      if (requests === 1) {
        response.writeHead(200, htmlAnswer.headers)
        response.end(htmlAnswer.body)
      } else {
        request.socket.destroy()
      }
    })
    const { output, passed } = await check(site, { seconds: 0.2 })

    expect(passed).toBe(false)
    expect(output).toContain('there is no answer')
    expect(output).toContain('Even geduld')
  })

  it('says so when the host gives no answer at all', async () => {
    const site = await host()

    await close(servers.pop())

    const { output, passed } = await check(site)

    expect(passed).toBe(false)
    expect(output).toContain('there is no answer (ECONNREFUSED)')
    expect(output).toContain(`${site}/index.json gave no answer at all.`)
  })

  it('shows the status and the headers when the body breaks off', async () => {
    const site = await listen((_request, response) => {
      response.writeHead(200, { 'content-length': '100', 'content-type': 'text/html' })
      response.write('<', () => response.destroy())
    })
    const { output } = await check(site)

    expect(output).toContain('the answer broke off')
    expect(output).toContain('status 200, content-type: text/html')
    expect(output).toContain('The body of that answer did not arrive.')
  })

  it('fails on the wait page of the host, and says that the host sent it', async () => {
    const site = await host({ '/index.json': waitAnswer })
    const { code, output } = await run(site)

    expect(code).toBe(1)
    expect(output).toContain(
      `${site}/index.json is not the file of this build yet: ${blocked}. The answer: status 200, content-type: text/html, server: openresty/1.31.1.1.`,
    )
    expect(output).toContain(
      `::error title=Storybook check failed::${site}/index.json does not answer 200 with the file of this build: ${blocked}.`,
    )
    expect(output).not.toContain('manifests/components.json')
  })

  it('names the wait page whatever its status is', async () => {
    const site = await host({ '/index.json': { ...waitAnswer, status: 503 } })

    expect((await check(site)).output).toContain(`yet: ${blocked}.`)
  })

  it('says nothing of a wait page on another HTML page', async () => {
    const site = await host({ '/index.json': htmlAnswer })
    const { output } = await run(site)

    expect(output).not.toContain('wait page')
  })

  it('logs the time and the address of this runner after it failed', async () => {
    const site = await host({ '/index.json': htmlAnswer })
    const { output } = await run(site)

    expect(output).toMatch(/^The check failed at \S+Z \(UTC\)\.$/m)
    expect(output).toContain(`The runner reaches the host over SSH from the address ${runnerAddress}.`)
    expect(ssh.calls()).toContain(`${ssh.env.HOME}/.ssh/designsystem_key\n`)
    // It asks the host for the address only, never for the file.
    expect(ssh.calls()).not.toContain('curl')
  })

  it('says why the address of this runner is unknown', async () => {
    const site = await host({ '/index.json': htmlAnswer })

    ssh.remove()
    ssh = fakeSsh({ lines: "echo 'ssh: connect to host: Network is unreachable' >&2\nexit 255\n" })

    const { output, passed } = await check(site)

    expect(passed).toBe(false)
    expect(output).toContain(
      'The address of the runner is unknown: ssh: exit code 255, ssh: connect to host: Network is unreachable.',
    )
  })

  it('asks the host nothing when it passes', async () => {
    const { output, passed } = await check(await host())

    expect(passed).toBe(true)
    expect(output).not.toContain('UTC')
    expect(ssh.calls()).toBe('')
  })

  it('logs no account name and no cookie of what the host sent', async () => {
    const site = await host({
      '/index.json': {
        body: '<p>user acct1234</p><script>document.cookie="id=secret-value"</script>',
        headers: {
          'content-type': 'text/html',
          location: '/acct1234/x',
          server: 'acct1234',
          'set-cookie': 'session=secret-value',
        },
        status: 302,
      },
    })
    const { output } = await run(site)

    expect(output).toContain('user …')
    expect(output).toContain('redirects to: /…/x')
    expect(output).not.toContain('acct1234')
    expect(output).not.toContain('secret-value')
  })

  it('lets nothing the host sends become a command to GitHub Actions', async () => {
    const hostile = '::error::a\n::add-mask::b\r\n  ::stop-commands::c ##[error]d \u001b[31m /home/jan/public_html'
    const site = await host({
      '/index.json': {
        body: hostile,
        headers: { 'content-type': '##[warning]e', location: '::warning::f', server: '##[debug]g' },
        status: 302,
      },
    })
    const { output } = await run(site)
    const commands = output.split(/[\r\n]/).filter((line) => line.trimStart().startsWith('::'))

    expect(commands).toEqual([expect.stringMatching(/^::error title=Storybook check failed::/)])
    expect(output).not.toContain('##[')
    expect(output).not.toContain('\u001b')
    expect(output).not.toContain('jan')
    // It still shows what the host sent.
    expect(output).toContain('add-mask')
    expect(output).toContain('/home/…/public_html')
  })
})

describe('the check of Storybook behind the wait page', () => {
  const servers = []
  let build
  let ssh

  beforeEach(() => {
    build = mkdtempSync(path.join(os.tmpdir(), 'storybook-build-'))
    mkdirSync(path.join(build, 'manifests'))
    writeFileSync(path.join(build, 'index.json'), JSON.stringify(index))
    writeFileSync(path.join(build, 'manifests/components.json'), JSON.stringify(components))
    ssh = fakeSsh()
  })

  afterEach(async () => {
    rmSync(build, { force: true, recursive: true })
    ssh.remove()
    await Promise.all(
      servers.splice(0).map((server) => {
        server.closeAllConnections()

        return new Promise((resolve) => server.close(resolve))
      }),
    )
  })

  const rightFile = (url) => right(url === '/index.json' ? index : components)

  /**
   * A host that gives the runner `outside` and curl, which only the host asks with, `inside`.
   * Both get the request and how many came before it from their side. An answer `null` closes
   * the connection without a word.
   */
  async function twoSides({ inside = rightFile, outside = () => waitAnswer } = {}) {
    const asked = { inside: [], outside: [] }
    const server = createServer((request, response) => {
      const fromHost = request.headers['user-agent'].startsWith('curl/')
      const side = fromHost ? asked.inside : asked.outside
      const answer = (fromHost ? inside : outside)(request.url, side.length)

      side.push(request.url)

      if (answer === null) {
        request.socket.destroy()

        return
      }

      response.writeHead(answer.status ?? 200, answer.headers)
      response.end(answer.body)
    })

    servers.push(server)
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))

    return { asked, site: `http://127.0.0.1:${server.address().port}` }
  }

  async function check(site, options) {
    const lines = []
    const passed = await checkStorybook(site, build, {
      env: { ...ssh.env, GITHUB_ACTIONS: 'true' },
      log: (line) => lines.push(line),
      pause: 0,
      ...options,
    })

    return { lines, output: lines.join('\n'), passed }
  }

  const annotations = (lines) => lines.filter((line) => line.startsWith('::'))

  it('passes when both files pass from the host, with a warning for each', async () => {
    const { asked, site } = await twoSides()
    const { lines, output, passed } = await check(site)

    expect(passed).toBe(true)
    // The runner asks for each file first, also for the second one.
    expect(asked).toEqual({
      inside: ['/index.json', '/manifests/components.json'],
      outside: ['/index.json', '/manifests/components.json'],
    })
    expect(annotations(lines)).toEqual(
      ['index.json', 'manifests/components.json'].map((file) =>
        expect.stringMatching(
          new RegExp(
            `^::warning title=Checked from the host only::The runner got the wait page of the host, so ${site}/${file} was not checked from outside\\..*docs/designsysteem-publiceren\\.md\\.$`,
          ),
        ),
      ),
    )
    expect(output).toContain(
      `The last answer of ${site}/index.json: status 200, content-type: text/html, server: openresty/1.31.1.1.`,
    )
    expect(output).toMatch(/^The check failed at \S+Z \(UTC\)\.$/m)
    expect(output).toContain(`The runner reaches the host over SSH from the address ${runnerAddress}.`)
    expect(output).toContain(`From the host, ${site}/index.json passes.`)
  })

  it('asks the host with curl, for the file as it is', async () => {
    const { site } = await twoSides()

    await check(site)

    expect(ssh.calls()).toContain(
      `curl --disable --silent --show-error --max-time 10 --include --header 'accept-encoding: identity' '${site}/index.json'\n`,
    )
    expect(ssh.calls()).toContain(`${ssh.env.HOME}/.ssh/${designSystemKey}\n`)
  })

  it.each([
    ['another file', right({ ...index, v: 4 }), 'the JSON differs from the file of the build. The answer: status 200'],
    ['another page', htmlAnswer, 'the body is not JSON. The answer: status 200'],
    ['another status', { ...right(index), status: 503 }, 'the status is not 200. The answer: status 503'],
    ['a redirect', { headers: { location: '/x' }, status: 301 }, 'the status is not 200. The answer: status 301'],
    ['the wait page too', waitAnswer, `${blocked}. The answer: status 200`],
    ['no answer', null, 'there is no answer (ssh: exit code'],
  ])('fails when the host gets %s, and says why', async (_name, answer, reason) => {
    const { asked, site } = await twoSides({ inside: () => answer })
    const { lines, output, passed } = await check(site)

    expect(passed).toBe(false)
    expect(output).toContain(`From the host, ${site}/index.json does not pass yet: ${reason}`)
    expect(annotations(lines)).toEqual([
      expect.stringMatching(/^::error title=Storybook check failed::.*wait page.*The check from the host failed too\./),
    ])
    expect(asked.outside).toEqual(['/index.json'])
  })

  it('fails when only the second file fails from the host', async () => {
    const { site } = await twoSides({ inside: (url) => (url === '/index.json' ? right(index) : htmlAnswer) })
    const { lines, passed } = await check(site)

    expect(passed).toBe(false)
    expect(annotations(lines).at(-1)).toContain('::error title=Storybook check failed::')
  })

  it('asks the host again, until the file passes', async () => {
    const { asked, site } = await twoSides({
      inside: (url, before) => (before < 2 ? htmlAnswer : rightFile(url)),
    })
    const { passed } = await check(site, { pause: 100, seconds: 3 })

    expect(passed).toBe(true)
    expect(asked.inside.filter((url) => url === '/index.json')).toHaveLength(3)
  }, 20_000)

  it('goes to the host when the wait page was the last answer, and no answer came after it', async () => {
    const { site } = await twoSides({ outside: (_url, before) => (before === 0 ? waitAnswer : null) })
    // Each file gets its first request answered, or none: only the first file can pass.
    const { output } = await check(site, { pause: 100, seconds: 1 })

    expect(output).toContain(`From the host, ${site}/index.json passes.`)
  })

  it('stays red when another answer came after the wait page', async () => {
    const { asked, site } = await twoSides({ outside: (_url, before) => (before === 0 ? waitAnswer : htmlAnswer) })
    const { passed } = await check(site, { pause: 100, seconds: 1 })

    expect(passed).toBe(false)
    expect(asked.inside).toEqual([])
  })

  it.each([
    ['another page', htmlAnswer],
    ['another status', { ...right(index), status: 503 }],
    ['a redirect', { headers: { location: '/x' }, status: 301 }],
    ['no answer', null],
  ])('does not ask the host after %s, even when the file passes there', async (_name, answer) => {
    const { asked, site } = await twoSides({ outside: () => answer })
    const { lines, passed } = await check(site)

    expect(passed).toBe(false)
    expect(asked.inside).toEqual([])
    expect(annotations(lines)).toEqual([expect.not.stringContaining('host failed')])
  })

  it('fails when SSH fails, and says why', async () => {
    ssh.remove()
    ssh = fakeSsh({ lines: "echo 'ssh: connect to host: Network is unreachable' >&2\nexit 255\n" })

    const { site } = await twoSides()
    const { output, passed } = await check(site)

    expect(passed).toBe(false)
    expect(output).toContain(
      `From the host, ${site}/index.json does not pass yet: there is no answer (ssh: exit code 255, ssh: connect to host: Network is unreachable).`,
    )
  })

  it('fails when curl on the host ends badly, also after the right file', async () => {
    ssh.remove()
    ssh = fakeSsh({ lines: 'for command; do :; done\nsh -c "$command"; exit 1\n' })

    const { site } = await twoSides()
    const { passed } = await check(site)

    expect(passed).toBe(false)
  })

  it('exits with 0 as the workflow runs it', async () => {
    const { site } = await twoSides()
    const { stdout } = await promisify(execFile)(process.execPath, [script, site, build, '0'], {
      env: { ...process.env, ...ssh.env, GITHUB_ACTIONS: 'true' },
    })

    expect(stdout).toContain('::warning title=Checked from the host only::')
  })
})

describe('the steps in the workflow', () => {
  const steps = workflow.split('\n      - ')
  const step = (name) => steps.findIndex((block) => block.includes(`name: ${name}\n`))
  const copies = ['Copy the Storybook build to the host', 'Copy the MCP server to the host']
  const checks = ['Check ds.heerenveen.org', 'Check ds.heerenveen.org/mcp']

  it.each([
    ['Check ds.heerenveen.org', 'check-storybook.js https://ds.heerenveen.org "$BUILD" 60'],
    ['Check ds.heerenveen.org/mcp', 'check.js https://ds.heerenveen.org/mcp/ "$BUILD" 90'],
  ])('%s runs its script, with its time, and can make the run red', (name, command) => {
    const block = steps[step(name)]

    expect(block).toContain(`run: node apps/design-system-mcp/scripts/${command}\n`)
    expect(block).not.toContain('continue-on-error')
  })

  it.each(checks)('%s gets what SSH needs for the address of the runner', (name) => {
    expect(steps[step(name)]).toContain('SSH_HOST: ${{ secrets.SSH_HOST }}\n')
    expect(steps[step(name)]).toContain('SSH_USER: ${{ secrets.SSH_USER }}\n')
    expect(workflow).toContain(`> ~/.ssh/${designSystemKey}\n`)
  })

  it('copies both before it checks either', () => {
    const order = [...copies, ...checks].map(step)

    expect(order.every((index) => index > -1)).toBe(true)
    expect(order).toEqual([...order].sort((a, b) => a - b))
  })

  // Without a function such as !cancelled() or always(), a step runs only after success.
  it.each(copies)('%s runs only when everything before it worked, and stops the run when it fails', (name) => {
    const block = steps[step(name)]

    expect(block).toContain("if: steps.secrets.outputs.ready == 'true'\n")
    expect(block).not.toContain('continue-on-error')
  })

  it('checks Storybook only when everything before it worked', () => {
    expect(steps[step('Check ds.heerenveen.org')]).toContain("if: steps.secrets.outputs.ready == 'true'\n")
  })

  it('checks /mcp after both copies worked, also when the check of Storybook failed', () => {
    expect(steps[step('Copy the MCP server to the host')]).toMatch(/^id: mcp-copy\n/)
    expect(steps[step('Check ds.heerenveen.org/mcp')]).toContain(
      "if: ${{ !cancelled() && steps.mcp-copy.outcome == 'success' }}\n",
    )
  })

  it('gets the checks before it copies anything to the host', () => {
    expect(step('Get the checks')).toBeGreaterThan(-1)
    expect(step('Get the checks')).toBeLessThan(step('Copy the Storybook build to the host'))
  })
})
