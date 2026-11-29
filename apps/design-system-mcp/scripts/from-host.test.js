// Runs the requests from the host against a server on this computer, with the real curl and
// with an ssh that runs its command here, as if this computer were the host.
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

import { fakeSsh } from './fake-ssh.js'
import { askFromHost, checkFromHost } from './from-host.js'

const fakes = []
const servers = []

function fake(options) {
  const ssh = fakeSsh(options)

  fakes.push(ssh)

  return ssh
}

/** A server that writes down every request, and answers it with `answer`. */
async function server({ body = 'ok', headers = {}, status = 200 } = {}) {
  const requests = []
  const listening = createServer((request, response) => {
    const chunks = []

    request.on('data', (chunk) => chunks.push(chunk))
    request.on('end', () => {
      requests.push({
        body: Buffer.concat(chunks).toString('utf8'),
        headers: request.headers,
        method: request.method,
        url: request.url,
      })
      response.writeHead(status, headers)
      response.end(body)
    })
  })

  servers.push(listening)
  await new Promise((resolve) => listening.listen(0, '127.0.0.1', resolve))

  return { requests, url: `http://127.0.0.1:${listening.address().port}` }
}

afterEach(async () => {
  for (const ssh of fakes.splice(0)) {
    ssh.remove()
  }

  await Promise.all(
    servers.splice(0).map((listening) => {
      listening.closeAllConnections()

      return new Promise((resolve) => listening.close(resolve))
    }),
  )
})

describe('a request from the host', () => {
  // A command that doesn't run, so only what the host would get is left to see.
  const silent = () => fake({ lines: 'exit 255\n' })

  it('is a curl that checks the certificate, follows no redirect and says that it is curl', async () => {
    const ssh = silent()

    await askFromHost('https://ds.example/index.json', { env: ssh.env, key: 'a_key' })

    const command = ssh.calls().trimEnd().split('\n').at(-1)

    expect(command).toBe("curl --disable --silent --show-error --max-time 10 --include 'https://ds.example/index.json'")
    expect(command).not.toMatch(/--insecure|--location|--user-agent| -[kLA] /)
  })

  it('is a POST with the headers and the body, each between quotes', async () => {
    const ssh = silent()

    await askFromHost('https://ds.example/mcp/', {
      body: '{"a":"b\'c"}',
      env: ssh.env,
      headers: { accept: 'application/json, text/event-stream' },
      key: 'a_key',
      seconds: 20,
    })

    expect(ssh.calls()).toContain(
      "curl --disable --silent --show-error --max-time 20 --include --header 'accept: application/json, text/event-stream' " +
        `--data-raw '{"a":"b'\\''c"}' 'https://ds.example/mcp/'\n`,
    )
  })

  it('reaches the address as it is, whatever it holds, and lets the shell run nothing of it', async () => {
    const ssh = fake()
    const marker = path.join(ssh.env.HOME, 'ran')
    const nasty = `@/etc/hostname '; touch '${marker}'; ' "$(touch ${marker})" \`touch ${marker}\` \\ \n & | > < $HOME`
    const { requests, url } = await server()
    const answer = await askFromHost(`${url}/a?b='$(touch$IFS)'&c=1`, {
      body: nasty,
      env: ssh.env,
      headers: { 'x-test': `'; touch '${marker}'; '` },
      key: 'a_key',
    })

    expect(answer).toMatchObject({ body: 'ok', status: 200 })
    expect(requests).toHaveLength(1)
    expect(requests[0]).toMatchObject({ body: nasty, method: 'POST' })
    expect(requests[0].url).toBe(`/a?b='$(touch$IFS)'&c=1`)
    expect(requests[0].headers['x-test']).toBe(`'; touch '${marker}'; '`)
    expect(requests[0].headers['user-agent']).toMatch(/^curl\//)
    expect(existsSync(marker)).toBe(false)
  })

  it('follows no redirect', async () => {
    const target = await server()
    const { url } = await server({ headers: { location: target.url }, status: 301 })

    await expect(askFromHost(url, { env: fake().env, key: 'a_key' })).resolves.toMatchObject({
      location: target.url,
      status: 301,
    })
    expect(target.requests).toEqual([])
  })

  it('keeps the account name out of what ssh says and out of output that is no answer', async () => {
    const ssh = fake({ lines: "echo 'Hello acct1234'\necho 'acct1234@host.example: denied' >&2\nexit 255\n" })
    const { output, problem } = await askFromHost('https://ds.example/', { env: ssh.env, key: 'a_key' })

    expect(output).toBe('Hello …\n')
    expect(problem).toBe('ssh: exit code 255, …@host.example: denied')
  })
})

describe('the check from the host', () => {
  /** Runs the check with an attempt that gives `reasons` in turn: nothing is a pass. */
  async function checked(reasons, { env = fake().env, seconds = 5 } = {}) {
    const lines = []
    let attempts = 0
    const passed = await checkFromHost(
      'https://ds.example/',
      async () => reasons[Math.min(attempts++, reasons.length - 1)],
      {
        env,
        guide: 'docs/x.md',
        log: (line) => lines.push(line),
        pause: 0,
        seconds,
      },
    )

    return { attempts, lines, passed }
  }

  it('asks again until it passes', async () => {
    const { attempts, lines, passed } = await checked(['no', 'not yet', undefined])

    expect(passed).toBe(true)
    expect(attempts).toBe(3)
    expect(lines).toContain('From the host, https://ds.example/ does not pass yet: not yet')
  })

  it('fails when the time is up, without a warning', async () => {
    const { lines, passed } = await checked(['no'], { env: { ...fake().env, GITHUB_ACTIONS: 'true' }, seconds: 0 })

    expect(passed).toBe(false)
    expect(lines.filter((line) => line.startsWith('::'))).toEqual([])
  })

  it('marks a pass with a warning on GitHub only', async () => {
    const onGitHub = await checked([undefined], { env: { ...fake().env, GITHUB_ACTIONS: 'true' } })
    const elsewhere = await checked([undefined])

    expect(onGitHub.lines.at(-1)).toBe(
      '::warning title=Checked from the host only::The runner got the wait page of the host, ' +
        'so https://ds.example/ was not checked from outside. It passed when asked from the host. See docs/x.md.',
    )
    expect(elsewhere.lines.filter((line) => line.startsWith('::'))).toEqual([])
  })

  it.each(['SSH_HOST', 'SSH_USER'])('fails without %s, and asks nothing', async (name) => {
    const { attempts, lines, passed } = await checked([undefined], { env: { ...fake().env, [name]: '' } })

    expect(passed).toBe(false)
    expect(attempts).toBe(0)
    expect(lines).toEqual(['No check from the host: SSH_HOST or SSH_USER is not set.'])
  })
})
