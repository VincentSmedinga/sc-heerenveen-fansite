import type { AddressInfo } from 'node:net'

import { existsSync, readdirSync } from 'node:fs'
import { createServer, get } from 'node:http'
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { firstPartOf, knownFirstParts, startSlowWatch } from './slow-watch'

const lines: string[] = []

/** The messages without the time and process number, which each line is checked to have. */
const messages = () =>
  lines.map((line) => {
    const match = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z \[pid \d+\] slow: (.*)\n$/.exec(line)

    expect(match).not.toBeNull()

    return match?.[1] ?? ''
  })

const server = createServer((request, response) => {
  setTimeout(() => response.end('ok'), request.url?.includes('traag') ? 1200 : 0)
})
let origin: string

function visit(address: string) {
  return new Promise<void>((resolve, reject) => {
    get(`${origin}${address}`, { agent: false, headers: { cookie: 'sessie=geheim-koekje' } }, (response) => {
      response.resume()
      response.on('end', resolve)
    }).on('error', reject)
  })
}

beforeAll(async () => {
  vi.spyOn(process.stderr, 'write').mockImplementation((line) => {
    lines.push(String(line))

    return true
  })
  startSlowWatch()
  startSlowWatch()
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

afterAll(() => {
  server.close()
  vi.restoreAllMocks()
})

describe('startSlowWatch', () => {
  it('says once that it is on, and the duration of the first answered request', async () => {
    await visit('/nieuws')
    await visit('/nieuws')
    await sleep(50)

    expect(messages()).toEqual([
      'measuring is on, lines for what takes more than 1000 ms',
      expect.stringMatching(/^first answered request \d+ ms$/),
    ])
  })

  it('names the first part of a slow path and how many ran at once, and nothing else', async () => {
    lines.length = 0

    await Promise.all([visit('/spelers/geheim-naam-traag?zoek=geheim-zoekterm'), visit('/geheim@example.org-traag')])
    await sleep(50)

    expect(messages().toSorted()).toEqual([
      expect.stringMatching(/^request \d{4} ms, \/spelers, 2 requests at once$/),
      expect.stringMatching(/^request \d{4} ms, other, 2 requests at once$/),
    ])
    expect(lines.join()).not.toMatch(/geheim|example|127\.0\.0\.1/)
  })

  it('says when the app fell behind, with the processor time it used', async () => {
    lines.length = 0
    await sleep(150)

    const until = performance.now() + 1300

    while (performance.now() < until) {
      // Keep the process busy, so the timer goes off late.
    }

    await sleep(150)

    expect(messages()).toEqual([expect.stringMatching(/^delay 1\d{3} ms, \d+ ms processor time$/)])
  })
})

describe('firstPartOf', () => {
  it.each([
    ['/', '/'],
    ['/?zoek=geheim', '/'],
    ['/fans/mijn-account?code=geheim', '/fans'],
    ['/onbekend', 'other'],
    ['http://elders.example/', 'other'],
    [undefined, 'other'],
  ])('%s', (url, part) => {
    expect(firstPartOf(url)).toBe(part)
  })

  it('knows every folder and metadata file at the top of app, and every file in public', () => {
    const app = path.join(import.meta.dirname, 'app')
    const metadata = { 'manifest.ts': 'manifest.webmanifest', 'robots.ts': 'robots.txt', 'sitemap.ts': 'sitemap.xml' }
    const folders = readdirSync(app, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !/^[@([_]/.test(entry.name))
      .map((entry) => entry.name)

    const files = readdirSync(path.join(import.meta.dirname, '../public')).filter((name) => !name.startsWith('.'))

    expect(existsSync(path.join(app, 'spelers'))).toBe(true)
    expect(files).toContain('sw.js')
    expect([...folders, ...files, ...Object.values(metadata)].filter((name) => !knownFirstParts.has(name))).toEqual([])
  })
})
