import { expect, test } from '@playwright/test'
import { type ChildProcess, spawn } from 'node:child_process'
import { once } from 'node:events'
import { createServer, type Server } from 'node:http'
import net from 'node:net'
import path from 'node:path'

import { checkPage, watchRequests } from './check-page'

// The counting of page views (#2371), on a copy of the site of its own that has the settings of
// GoatCounter and a fake GoatCounter that keeps what it gets. SITE_ENV is local, which is the
// only environment that takes an address without https.
const app = path.resolve(import.meta.dirname, '..')
const folder = path.resolve(app, process.env['SITE_FOLDER'] ?? '.next/a11y')

type View = { hits: Record<string, unknown>[] }

const arrived: { authorization: string | undefined; view: View }[] = []
let goatCounter: Server
let site: ChildProcess
let origin: string

/** A port that is free now. */
async function freePort() {
  const server = net.createServer().listen(0, '127.0.0.1')
  await once(server, 'listening')
  const { port } = server.address() as net.AddressInfo
  server.close()

  return port
}

test.describe.configure({ mode: 'serial' })

test.describe('with the settings of GoatCounter', () => {
  // The host adds the address of the visitor; here the browser does.
  test.use({ extraHTTPHeaders: { 'x-forwarded-for': '8.8.4.4' } })

  test.beforeAll(async () => {
    goatCounter = createServer((request, response) => {
      let body = ''
      request.on('data', (chunk) => (body += chunk))
      request.on('end', () => {
        arrived.push({ authorization: request.headers.authorization, view: JSON.parse(body) as View })
        response.writeHead(202).end()
      })
    }).listen(0, '127.0.0.1')
    await once(goatCounter, 'listening')

    const port = await freePort()
    origin = `http://127.0.0.1:${port}`
    site = spawn(process.execPath, ['--env-file-if-exists=../../.env', path.join(folder, 'apps/site/server.js')], {
      cwd: app,
      env: {
        ...process.env,
        GOATCOUNTER_TOKEN: 'made-up-key',
        GOATCOUNTER_URL: `http://127.0.0.1:${(goatCounter.address() as net.AddressInfo).port}`,
        HOSTNAME: '127.0.0.1',
        PORT: String(port),
        SITE_ENV: 'local',
      },
      stdio: ['ignore', 'ignore', 'inherit'],
    })
    await expect
      .poll(
        () =>
          fetch(`${origin}/robots.txt`).then(
            (response) => response.status,
            () => 0,
          ),
        { timeout: 60_000 },
      )
      .toBe(200)
  })

  test.afterAll(async () => {
    site.kill()
    goatCounter.close()
  })

  test('counts a page view through our own site, and asks nothing of another domain', async ({ page }) => {
    const requested = watchRequests(page)

    await page.goto(`${origin}/privacy?van=de-footer#tellen`, { referer: `${origin}/over-ons` })

    await expect.poll(() => arrived.length).toBe(1)
    expect(arrived[0]?.authorization).toBe('Bearer made-up-key')
    expect(arrived[0]?.view.hits).toEqual([
      expect.objectContaining({
        ip: '8.8.4.4',
        path: '/privacy',
        ref: `${origin}/over-ons`,
        title: 'Privacy – sc Heerenveen Fansite',
        user_agent: expect.stringContaining('Mozilla'),
      }),
    ])
    expect(requested).toContain(`${origin}/stats`)
    expect(await checkPage(page, requested)).toEqual([])
  })

  test('sends nothing from the page "niet gevonden" or from the admin', async ({ page }) => {
    const requested = watchRequests(page)

    for (const address of ['/bestaat-niet', '/beheer/inloggen']) {
      await page.goto(`${origin}${address}`, { waitUntil: 'load' })
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    }

    expect(requested).not.toContain(`${origin}/stats`)
  })
})

test('a site without the settings does not load the script and sends nothing', async ({ page }) => {
  const requested = watchRequests(page)

  await page.goto('/privacy', { waitUntil: 'load' })

  await expect(page.locator('script[src="/stats.js"]')).toHaveCount(0)
  expect(requested.filter((url) => /\/stats(\.js)?$/.test(url))).toEqual([])
})
