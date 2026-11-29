import { execFile } from 'node:child_process'
import { createServer } from 'node:http'
import path from 'node:path'
import { promisify } from 'node:util'
import { afterEach, describe, expect, it } from 'vitest'

import { createMcpServer } from '../src/server.ts'
import { listen } from '../src/test-client.ts'
import { check } from './check.js'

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
