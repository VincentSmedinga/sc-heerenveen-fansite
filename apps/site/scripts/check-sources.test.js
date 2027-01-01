// Runs the check of the sources page against a server on this computer, with the real curl and
// with an ssh that runs its command here, as if this computer were the host.
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, it } from 'node:test'

import { checkHealth, checkSources, timing, unmetHealth } from './check-sources.js'

const script = path.join(import.meta.dirname, 'check-sources.js')
const workflow = readFileSync(path.resolve(import.meta.dirname, '../../../.github/actions/deploy/action.yml'), 'utf8')

const account = 'acct1234'
const link = '<a href="https://www.lc.nl">Leeuwarder Courant</a>'
const page = (title, body) => `<!DOCTYPE html><title>${title}</title>${body}`

const good = { body: page('Onze bronnen', link), headers: { 'content-type': 'text/html', server: 'LiteSpeed' } }
const other = { body: page('Even geduld', 'Een moment'), headers: good.headers }
// What the host sent a runner on 29 November 2026, cut down to what the check looks at.
const waitPage = {
  body: page('One moment, please...', ''),
  headers: { 'content-type': 'text/html', server: 'openresty/1.31.1.1' },
}

// An ssh that writes down its arguments and runs the command, its last argument, on this
// computer.
const fakeSsh = `printf '%s\\n' "$@" >> "$SSH_CALLS"
for command; do :; done
export SSH_CONNECTION='203.0.113.7 51000 198.51.100.1 26'
exec sh -c "$command"
`

describe('the check of the sources page on acceptance', () => {
  const servers = []
  let env
  let folder

  beforeEach(() => {
    folder = mkdtempSync(path.join(os.tmpdir(), 'check-sources-'))
    env = {
      HOME: folder,
      PATH: `${folder}${path.delimiter}${process.env.PATH}`,
      SSH_CALLS: path.join(folder, 'ssh-calls'),
      SSH_HOST: 'host.example',
      SSH_USER: account,
    }
    command('ssh', fakeSsh)
  })

  afterEach(async () => {
    rmSync(folder, { force: true, recursive: true })
    await Promise.all(
      servers.splice(0).map((server) => {
        server.closeAllConnections()

        return new Promise((resolve) => server.close(resolve))
      }),
    )
  })

  /** Puts a shell script with this name first on the PATH. */
  function command(name, lines) {
    const file = path.join(folder, name)

    writeFileSync(file, `#!/bin/sh\n${lines}`)
    chmodSync(file, 0o755)
  }

  /**
   * A host that gives `answers` in turn, and the last one from then on. An answer `null` closes
   * the connection without a word.
   */
  async function host(...answers) {
    const asked = []
    const server = createServer((request, response) => {
      const answer = answers[Math.min(asked.length, answers.length - 1)]

      asked.push(request.url)

      if (answer === null) {
        request.socket.destroy()

        return
      }

      const { body = '', headers = {}, status = 200 } = answer

      response.writeHead(status, headers)
      response.end(body)
    })

    servers.push(server)
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))

    return { asked, url: `http://127.0.0.1:${server.address().port}/bronnen` }
  }

  /** Runs the check and returns its result and the lines it logged. One attempt by default. */
  async function check(url, options) {
    const lines = []
    const passed = await checkSources(url, {
      env,
      log: (line) => lines.push(line),
      pause: 0,
      seconds: 0,
      ...options,
    })

    return { lines, output: lines.join('\n'), passed }
  }

  const sshCalls = () => (existsSync(env.SSH_CALLS) ? readFileSync(env.SSH_CALLS, 'utf8') : '')
  const askedTheHost = () => sshCalls().includes('curl ')

  /**
   * A host that gives the runner `outside` in turn, and the host `inside` in turn, and the last
   * one of each from then on. Both ask with curl here, so a request is the host's once ssh got
   * a command with curl. An answer `null` closes the connection without a word.
   */
  async function twoSides(outside, inside) {
    const asked = { inside: 0, outside: 0 }
    const server = createServer((request, response) => {
      const side = askedTheHost() ? 'inside' : 'outside'
      const answers = side === 'inside' ? inside : outside
      const answer = answers[Math.min(asked[side]++, answers.length - 1)]

      if (answer === null) {
        request.socket.destroy()

        return
      }

      const { body = '', headers = {}, status = 200 } = answer

      response.writeHead(status, headers)
      response.end(body)
    })

    servers.push(server)
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))

    return { asked, url: `http://127.0.0.1:${server.address().port}/bronnen` }
  }

  /** Runs the script as the workflow does, with one attempt on each side. */
  const runScript = (url) =>
    new Promise((resolve) => {
      execFile(process.execPath, [script, url, '0'], { env: { ...env, GITHUB_ACTIONS: 'true' } }, (error, stdout) =>
        resolve({ code: error?.code ?? 0, stdout }),
      )
    })

  describe('what it requires', () => {
    it('passes on a 200 with the real source, and asks the host nothing', async () => {
      const { url } = await host(good)
      const { output, passed } = await check(url)

      assert.equal(passed, true)
      assert.equal(output, `${url} shows the real sources.`)
      assert.equal(sshCalls(), '')
    })

    for (const [name, answer, reason] of [
      ['another status', { ...good, status: 203 }, 'the status is not 200.'],
      ['no link to the real source', other, 'there is no link to https://www.lc.nl.'],
      [
        'the name of the source without its link',
        { body: 'Leeuwarder Courant https://www.lc.nl' },
        'there is no link to https://www.lc.nl.',
      ],
      ['a test source', { body: `${link} Testkrant` }, 'the test source Testkrant is on the page.'],
    ]) {
      it(`fails on ${name}, and says which requirement it was`, async () => {
        const { url } = await host(answer)
        const { lines, passed } = await check(url)

        assert.equal(passed, false)
        assert.ok(lines[0].startsWith(`${url} does not pass yet: ${reason} The answer: status `), lines[0])
      })
    }

    it('says that there is no answer, and why', async () => {
      const { url } = await host(null)
      const { lines, output } = await check(url)

      assert.match(lines[0], /does not pass yet: there is no answer \(curl: exit code (52|56), curl: \((52|56)\) /)
      assert.ok(output.includes(`${url} gave no answer at all.`))
    })

    it('follows no redirect, and shows where it points', async () => {
      const target = await host(good)
      const { url } = await host({ headers: { location: target.url }, status: 301 })
      const { lines, passed } = await check(url)

      assert.equal(passed, false)
      assert.ok(lines[0].includes(`redirects to: ${target.url}`), lines[0])
      // Neither the runner nor the host followed it.
      assert.deepEqual(target.asked, [])
    })

    it('asks again after a failed attempt, until the page passes', async () => {
      const { asked, url } = await host(other, other, good)
      const { passed } = await check(url, { seconds: 30 })

      assert.equal(passed, true)
      assert.equal(asked.length, 3)
    })

    it('asks every 5 seconds, for a minute', () => {
      assert.deepEqual(timing, { pause: 5000, seconds: 60 })
    })

    it('asks with curl, which gets 10 seconds and no leave to follow a redirect', async () => {
      const calls = path.join(folder, 'curl-calls')

      command('curl', `printf '%s\\n' "$*" >> '${calls}'\nprintf 'HTTP/2 200 \\r\\n\\r\\n%s' '${link}'\n`)

      const { passed } = await check('https://acc.example/bronnen')

      assert.equal(passed, true)
      assert.equal(
        readFileSync(calls, 'utf8'),
        '--silent --show-error --max-time 10 --include https://acc.example/bronnen\n',
      )
    })

    it('reads the answer after an interim one', async () => {
      command(
        'curl',
        `printf 'HTTP/2 103 \\r\\nlink: x\\r\\n\\r\\nHTTP/2 200 \\r\\nserver: s\\r\\n\\r\\n%s' '${link}'\n`,
      )

      assert.equal((await check('https://acc.example/bronnen')).passed, true)
    })
  })

  describe('what a red check logs', () => {
    it('shows who answered each failed attempt', async () => {
      const { url } = await host(
        { ...other, status: 503 },
        { headers: { location: '/elders', server: 'nginx' }, status: 302 },
        good,
      )
      const { lines } = await check(url, { seconds: 30 })

      assert.ok(lines[0].endsWith('The answer: status 503, content-type: text/html, server: LiteSpeed.'), lines[0])
      assert.ok(
        lines[1].endsWith('The answer: status 302, content-type: none, server: nginx, redirects to: /elders.'),
        lines[1],
      )
    })

    it('shows the title, the length and the start of the last page, cut short', async () => {
      const body = page('Even geduld', `${'a'.repeat(600)}the-end`)
      const { url } = await host({ ...other, body })
      const { lines } = await check(url)

      assert.ok(lines.includes(`The last answer of ${url}: status 200, content-type: text/html, server: LiteSpeed.`))
      assert.ok(lines.includes(`Its title: "Even geduld". Its length: ${body.length} characters.`))
      assert.ok(
        lines.includes(`Its body (the first 500 of ${body.length} characters): "${body.slice(0, 500)}"`),
        lines.join('\n'),
      )
      assert.ok(!lines.join('\n').includes('the-end'))
    })

    it('keeps the last answer when a later attempt gets none', async () => {
      const { asked, url } = await host(other, null)
      // Long enough for a second attempt on a busy computer too.
      const { output } = await check(url, { pause: 100, seconds: 2 })

      assert.ok(asked.length >= 3, `${asked.length}`)
      assert.ok(output.includes(`The last answer of ${url}: status 200`))
      assert.ok(output.includes('Its title: "Even geduld".'))
    })

    it('shows the time in UTC and the address of the runner', async () => {
      const { url } = await host(other)
      const before = Date.now()
      const { output } = await check(url)
      const time = /The check failed at (\S+Z) \(UTC\)\./.exec(output)?.[1]

      assert.ok(Date.parse(time) >= before && Date.parse(time) <= Date.now(), time)
      assert.ok(output.includes('The runner reaches the host over SSH from the address 203.0.113.7.'))
    })

    it('keeps an IPv6 address of the runner as it is', async () => {
      command('ssh', `echo 'Welcome'; echo '2001:db8::7 51000 2001:db8::1 26'\n`)

      const { url } = await host(other)
      const { output } = await check(url)

      assert.ok(output.includes('from the address 2001:db8::7.'), output)
    })

    it('connects to the host as the other steps do', async () => {
      const { url } = await host(other)

      await check(url)

      const calls = sshCalls()
      const options = [
        ...['-p', '26', '-i', `${folder}/.ssh/deploy_key`, '-o', 'IdentitiesOnly=yes'],
        ...['-o', 'StrictHostKeyChecking=yes', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=10'],
        `${account}@host.example`,
      ].join('\n')

      assert.equal(calls.split(options).length - 1, 2, calls)
      assert.ok(calls.includes(`curl --disable --silent --show-error --max-time 10 --include '${url}'\n`), calls)
      assert.ok(workflow.includes('~/.ssh/deploy_key'))
    })
  })

  describe('the request from the host', () => {
    it('shows what the host answers, with the same requirements and data', async () => {
      const hosted = { body: page('Op de host', 'Testkrant'), headers: { server: 'Apache' }, status: 500 }
      const { url } = await host(other, hosted)
      const { output, passed } = await check(url)

      assert.equal(passed, false)
      assert.ok(
        output.includes(
          `From the host, ${url} does not pass: the status is not 200, there is no link to https://www.lc.nl, ` +
            'the test source Testkrant is on the page. The answer: status 500, content-type: none, server: Apache.',
        ),
        output,
      )
      assert.ok(output.includes(`Its title: "Op de host". Its length: ${hosted.body.length} characters.`))
      assert.ok(output.includes(`Its body (all of it): "${hosted.body}"`))
    })

    it('does not make the check pass when it passes itself', async () => {
      const { asked, url } = await host(other, good)
      const { output, passed } = await check(url)

      assert.equal(passed, false)
      assert.equal(asked.length, 2)
      assert.ok(output.includes(`From the host, ${url} passes: status 200, content-type: text/html`), output)
      assert.ok(output.includes('The check stays red'))
      assert.ok(output.includes('Its title: "Onze bronnen".'))
    })

    it('leaves the run red, with an annotation, when only the host passes', async () => {
      const { url } = await host(other, good)
      const { code, stdout } = await runScript(url)

      assert.equal(code, 1)
      assert.ok(!stdout.includes('::warning'), stdout)
      assert.ok(stdout.includes(`From the host, ${url} passes`), stdout)
      assert.ok(stdout.includes(`::error title=Acceptance check failed::${url} does not answer 200`), stdout)
    })

    it('says why when the host has no curl', async () => {
      command(
        'ssh',
        `for command; do :; done
case "$command" in
  curl*) echo 'bash: curl: command not found' >&2; exit 127 ;;
  *) echo '203.0.113.7 51000 198.51.100.1 26' ;;
esac
`,
      )

      const { url } = await host(other)
      const { output } = await check(url)

      assert.ok(
        output.includes(
          `From the host, ${url} does not pass: there is no answer (ssh: exit code 127, bash: curl: command not found).`,
        ),
        output,
      )
    })

    it('says why when SSH fails, and still reports the check', async () => {
      command('ssh', `echo '${account}@host.example: Permission denied (publickey).' >&2; exit 255\n`)

      const { url } = await host(other)
      const { output, passed } = await check(url)

      assert.equal(passed, false)
      assert.ok(output.includes('The address of the runner is unknown: ssh: exit code 255, …@host.example: Permission'))
      assert.ok(output.includes('there is no answer (ssh: exit code 255, …@host.example: Permission denied'), output)
      assert.ok(!output.includes(account))
    })

    it('shows how output without an HTTP answer starts', async () => {
      command('ssh', `echo 'Your shell is not available'\n`)

      const { url } = await host(other)
      const { output } = await check(url)

      assert.ok(output.includes('The address of the runner is unknown: its answer holds no IP address.'), output)
      assert.ok(output.includes('The output of the host is no HTTP answer. Its body (all of it): "Your shell is not'))
    })

    it('is not made without the name of the host or of the account', async () => {
      delete env.SSH_USER

      const { url } = await host(other)
      const { output } = await check(url)

      assert.ok(output.includes('No request from the host: SSH_HOST or SSH_USER is not set.'))
      assert.equal(sshCalls(), '')
    })
  })

  describe('behind the wait page', () => {
    /** Runs the check as on GitHub, without the pause of the workflow between attempts. */
    const onGitHub = (url) => check(url, { env: { ...env, GITHUB_ACTIONS: 'true' } })

    it('passes when the page passes from the host, with a warning and what the runner got', async () => {
      const { asked, url } = await twoSides([waitPage], [good])
      const before = Date.now()
      const { code, stdout } = await runScript(url)
      const time = /The check failed at (\S+Z) \(UTC\)\./.exec(stdout)?.[1]

      assert.equal(code, 0, stdout)
      assert.deepEqual(asked, { inside: 1, outside: 1 })
      assert.ok(
        stdout.includes(`The last answer of ${url}: status 200, content-type: text/html, server: openresty/1.31.1.1.`),
        stdout,
      )
      assert.ok(Date.parse(time) >= before && Date.parse(time) <= Date.now(), stdout)
      assert.ok(stdout.includes('The runner reaches the host over SSH from the address 203.0.113.7.'), stdout)
      assert.ok(stdout.includes(`From the host, ${url} passes.`), stdout)
      assert.match(
        stdout,
        /^::warning title=Checked from the host only::The runner got the wait page of the host, so \S+ was not checked from outside\..*docs\/acceptatieomgeving\.md\.$/m,
      )
      assert.ok(!stdout.includes('::error'), stdout)
    })

    it('asks the host with the curl of the runner, over SSH', async () => {
      const { url } = await twoSides([waitPage], [good])

      await check(url)

      assert.ok(sshCalls().includes(`curl --disable --silent --show-error --max-time 10 --include '${url}'\n`))
    })

    for (const [name, answer, reason] of [
      ['another page', other, 'there is no link to https://www.lc.nl.'],
      ['a test source', { ...good, body: `${link} Testkrant` }, 'the test source Testkrant is on the page.'],
      ['another status', { ...good, status: 503 }, 'the status is not 200.'],
      ['the wait page too', waitPage, 'there is no link to https://www.lc.nl.'],
      ['no answer', null, 'there is no answer (ssh: exit code '],
    ]) {
      it(`fails when the host gets ${name}, and says why`, async () => {
        const { url } = await twoSides([waitPage], [answer])
        const { output, passed } = await onGitHub(url)

        assert.equal(passed, false, output)
        assert.ok(output.includes(`From the host, ${url} does not pass yet: ${reason}`), output)
        assert.match(
          output,
          /^::error title=Acceptance check failed::.*wait page.*The check from the host failed too\./m,
        )
        assert.ok(!output.includes('::warning'), output)
      })
    }

    it('follows no redirect from the host', async () => {
      const target = await host(good)
      const { url } = await twoSides([waitPage], [{ headers: { location: target.url }, status: 301 }])
      const { passed } = await check(url)

      assert.equal(passed, false)
      assert.deepEqual(target.asked, [])
    })

    it('fails when curl on the host ends badly, also after a page that would pass', async () => {
      command('ssh', `for command; do :; done\nsh -c "$command"; exit 1\n`)

      // This ssh writes down no calls, so this host answers by the order of the requests: the
      // second one is the first from the host.
      const { url } = await host(waitPage, good)
      const { output, passed } = await check(url)

      assert.equal(passed, false)
      assert.ok(output.includes('curl or ssh failed'), output)
    })

    it('shows the page that the host got, when it does not pass', async () => {
      const { url } = await twoSides([waitPage], [{ ...other, body: page('Op de host', '') }])
      const { output } = await check(url)

      assert.ok(output.includes('Its title: "Op de host".'), output)
    })

    it('asks the host again, until the page passes', async () => {
      const { asked, url } = await twoSides([waitPage], [other, other, good])
      const { passed } = await check(url, { pause: 100, seconds: 3 })

      assert.equal(passed, true)
      assert.equal(asked.inside, 3)
    })

    it('gives the host the same time, also when it never passes', async () => {
      const { asked, url } = await twoSides([waitPage], [other])
      const before = Date.now()
      const { passed } = await check(url, { pause: 100, seconds: 1 })

      assert.equal(passed, false)
      assert.ok(Date.now() - before >= 2000)
      assert.ok(asked.inside > 1, `${asked.inside}`)
    })

    it('goes to the host when the wait page was the last answer, and no answer came after it', async () => {
      const { url } = await twoSides([waitPage, null], [good])
      const { passed } = await check(url, { pause: 100, seconds: 1 })

      assert.equal(passed, true)
      assert.ok(askedTheHost())
    })

    it('stays red when another answer came after the wait page', async () => {
      const { url } = await twoSides([waitPage, other], [good])
      const { output, passed } = await check(url, { pause: 100, seconds: 1 })

      assert.equal(passed, false)
      assert.ok(output.includes('The check stays red'), output)
    })

    for (const [name, answer] of [
      ['another status', { ...good, status: 503 }],
      ['a redirect', { headers: { location: '/elders' }, status: 302 }],
      ['no answer', null],
    ]) {
      it(`does not pass on ${name}, even when the page passes from the host`, async () => {
        const { url } = await twoSides([answer], [good])
        const { output, passed } = await onGitHub(url)

        assert.equal(passed, false, output)
        assert.ok(!output.includes('::warning'), output)
      })
    }

    it('fails when SSH fails, and says why', async () => {
      command('ssh', `echo '${account}@host.example: Network is unreachable' >&2; exit 255\n`)

      const { url } = await host(waitPage)
      const { output, passed } = await check(url)

      assert.equal(passed, false)
      assert.ok(
        output.includes(
          `From the host, ${url} does not pass yet: there is no answer (ssh: exit code 255, …@host.example: Network is unreachable).`,
        ),
        output,
      )
      assert.ok(!output.includes(account))
    })

    it('fails without the name of the account, because it can not ask the host', async () => {
      delete env.SSH_USER

      const { url } = await host(waitPage)
      const { output, passed } = await check(url)

      assert.equal(passed, false)
      assert.ok(output.includes('No check from the host: SSH_HOST or SSH_USER is not set.'), output)
      assert.equal(sshCalls(), '')
    })
  })

  it('logs nothing of the host as a command, and no account name or cookie', async () => {
    const nasty = `::error::x ##[group]y /home/${account}/z ${account}`
    const answer = {
      body: `<title>${nasty}</title>\n::warning::${nasty}\r\n<script>document.cookie="id=secret-value"</script>`,
      headers: {
        'content-type': nasty,
        location: nasty,
        server: nasty,
        'set-cookie': 'session=secret-value',
      },
      status: 302,
    }
    const { url } = await host(answer)

    // The host adds its own noise on stderr and on stdout, and fails.
    command(
      'ssh',
      `for command; do :; done
echo '::add-mask::${account}' >&2
echo 'Set-Cookie: id=secret-value' >&2
case "$command" in
  curl*) sh -c "$command"; exit 1 ;;
  *) echo '::stop-commands::${account}' ;;
esac
`,
    )

    const { lines, output } = await check(url)

    assert.ok(output.includes('From the host'))
    assert.ok(output.includes('add-mask'))

    for (const line of lines) {
      assert.ok(!/[\n\r]|::|##\[/.test(line), line)
    }

    assert.ok(!output.includes(account), output)
    assert.ok(!output.includes('secret-value'), output)
  })

  it('refuses seconds that are no number, because it would never stop trying', async () => {
    const { code, stderr } = await new Promise((resolve) => {
      execFile(process.execPath, [script, 'http://127.0.0.1:1', '60s'], { timeout: 10_000 }, (error, _out, stderr) =>
        resolve({ code: error?.code, stderr }),
      )
    })

    assert.equal(code, 2)
    assert.match(stderr, /Usage:/)
  })
})

describe('the check of /gezondheid on acceptance', () => {
  const healthy = 'De site en de database zijn in orde.'

  it('passes only an answer of 200 that says the site and the database are in order', () => {
    assert.deepEqual(unmetHealth({ body: healthy, status: 200 }), [])
    assert.equal(unmetHealth({ body: 'Niet in orde.', status: 503 }).length, 2)
    assert.equal(unmetHealth({ body: '<h1>Dit is de testomgeving</h1>', status: 403 }).length, 2)
    assert.deepEqual(unmetHealth({}), ['there is no answer'])
  })

  it('looks for the text that the site answers with', () => {
    const source = readFileSync(path.join(import.meta.dirname, '../src/health.ts'), 'utf8')

    assert.ok(source.includes(`healthyText = '${healthy}'`))
  })

  it('is what checkHealth asks', async () => {
    const lines = []

    assert.equal(
      await checkHealth('http://127.0.0.1:1/gezondheid', { env: {}, log: (l) => lines.push(l), pause: 0, seconds: 0 }),
      false,
    )
    assert.ok(lines.join('\n').includes('/gezondheid'))
  })
})

describe('the step of the check on acceptance', () => {
  const step = workflow.split('\n    - ').find((block) => block.startsWith('name: Check the health of acceptance'))

  it('runs the check on acceptance for a minute, with what SSH needs', () => {
    assert.ok(
      step.includes('run: node apps/site/scripts/check-sources.js https://acc.sc.heerenveen.org/gezondheid 60\n'),
    )
    assert.ok(step.includes("if: steps.secrets.outputs.ready == 'true' && inputs.environment == 'acceptatie'\n"))
    assert.ok(step.includes('SSH_HOST: ${{ inputs.ssh-host }}'))
    assert.ok(step.includes('SSH_USER: ${{ inputs.ssh-user }}'))
  })

  it('turns the run red when the check fails', () => {
    assert.ok(!workflow.includes('continue-on-error'))
  })
})
