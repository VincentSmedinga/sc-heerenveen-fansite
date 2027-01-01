// Runs the check of production against a server on this computer, with the real curl and with
// an ssh that runs its command here, as if this computer were the host.
import assert from 'node:assert/strict'
import { chmodSync, existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, it } from 'node:test'

import { checkProduction } from './check-production.js'

const sources = '<a href="https://www.lc.nl">Leeuwarder Courant</a>'
const hidden = { 'x-robots-tag': 'noindex, nofollow' }
const closed = 'User-Agent: *\nDisallow: /\nDisallow: /beheer\n'
const hiddenRobots = 'User-Agent: *\nDisallow: /beheer\n'
const open =
  'User-Agent: *\nAllow: /\nDisallow: /beheer\nDisallow: /fans/\n\nSitemap: https://sc.heerenveen.org/sitemap.xml\n'
const waitPage = {
  body: '<!DOCTYPE html><title>One moment, please...</title>',
  headers: { 'content-type': 'text/html' },
}

/** The answers of production before the launch, and after it. */
const site = (launched, changes = {}) => {
  const headers = launched ? {} : hidden

  return {
    '/': { body: 'Home', headers },
    '/bronnen': { body: sources, headers },
    '/robots.txt': { body: launched ? open : hiddenRobots, headers },
    ...changes,
  }
}

describe('the check of production', () => {
  let env
  let folder
  let server

  beforeEach(() => {
    folder = mkdtempSync(path.join(os.tmpdir(), 'check-production-'))
    env = {
      HOME: folder,
      PATH: `${folder}${path.delimiter}${process.env.PATH}`,
      SSH_CALLS: path.join(folder, 'ssh-calls'),
      SSH_HOST: 'host.example',
      SSH_USER: 'acct1234',
    }

    const ssh = path.join(folder, 'ssh')

    writeFileSync(
      ssh,
      `#!/bin/sh\necho "$@" >> "$SSH_CALLS"\nfor command; do :; done\nexport SSH_CONNECTION='203.0.113.7 51000 198.51.100.1 26'\nexec sh -c "$command"\n`,
    )
    chmodSync(ssh, 0o755)
  })

  afterEach(async () => {
    rmSync(folder, { force: true, recursive: true })
    server.closeAllConnections()
    await new Promise((resolve) => server.close(resolve))
  })

  /** Checks a host that answers `outside`, and `inside` once ssh was used. */
  async function check(outside, { inside = outside, lancering } = {}) {
    server = createServer((request, response) => {
      const answers = existsSync(env.SSH_CALLS) ? inside : outside
      const { body = '', headers = {}, status = 200 } = answers[request.url] ?? { status: 404 }

      response.writeHead(status, headers)
      response.end(body)
    })
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))

    const lines = []
    const passed = await checkProduction(`http://127.0.0.1:${server.address().port}`, {
      env: { ...env, LANCERING: lancering },
      log: (line) => lines.push(line),
      pause: 0,
      seconds: 0,
    })

    return { output: lines.join('\n'), passed }
  }

  for (const lancering of [undefined, '', 'false', 'TRUE']) {
    it(`requires a hidden site while LANCERING is ${JSON.stringify(lancering)}`, async () => {
      assert.equal((await check(site(false), { lancering })).passed, true)
    })
  }

  it('requires an open site once LANCERING is true', async () => {
    assert.equal((await check(site(true), { lancering: 'true' })).passed, true)
  })

  for (const [what, answers, lancering, reason] of [
    ['an open site before the launch', site(true), undefined, 'it has no header X-Robots-Tag: noindex, nofollow'],
    [
      'a robots.txt that names a sitemap before the launch',
      site(false, { '/robots.txt': { body: open, headers: hidden } }),
      undefined,
      'it names a sitemap',
    ],
    [
      'a robots.txt that refuses everything before the launch',
      site(false, { '/robots.txt': { body: closed, headers: hidden } }),
      undefined,
      'it refuses everything',
    ],
    ['a hidden site after the launch', site(false), 'true', 'it has the header X-Robots-Tag'],
    [
      'a robots.txt that refuses everything after the launch',
      site(true, { '/robots.txt': { body: closed } }),
      'true',
      'it refuses everything',
    ],
    ['a homepage that is not there', site(false, { '/': { status: 500 } }), undefined, 'the status is not 200'],
    [
      'a sources page with a test source',
      site(false, { '/bronnen': { body: `${sources} Testkrant`, headers: hidden } }),
      undefined,
      'the test source Testkrant is on the page',
    ],
    [
      'a sources page without the real sources',
      site(false, { '/bronnen': { body: 'leeg', headers: hidden } }),
      undefined,
      'there is no link to https://www.lc.nl',
    ],
  ]) {
    it(`fails on ${what}`, async () => {
      const { output, passed } = await check(answers, { lancering })

      assert.equal(passed, false)
      assert.ok(output.includes(reason), output)
    })
  }

  it('asks from the host behind the wait page, which never passes for the site itself', async () => {
    const outside = { '/': waitPage, '/bronnen': waitPage, '/robots.txt': waitPage }
    const { output, passed } = await check(outside, { inside: site(true), lancering: 'true' })

    assert.equal(passed, true)
    assert.match(output, /it is the wait page of the host/u)
    assert.ok(existsSync(env.SSH_CALLS))
  })

  it('stays red behind the wait page when the host does not pass either', async () => {
    const outside = { '/': waitPage, '/bronnen': waitPage, '/robots.txt': waitPage }

    assert.equal((await check(outside, { inside: site(true) })).passed, false)
  })
})
