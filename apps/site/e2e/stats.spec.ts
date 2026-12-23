import { expect, test } from '@playwright/test'
import { type ChildProcess, spawn } from 'node:child_process'
import { once } from 'node:events'
import { createServer, type Server } from 'node:http'
import net from 'node:net'
import path from 'node:path'

import { goatCounterRefuses } from '../src/goatcounter-refusal'
import { checkPage, watchRequests } from './check-page'

// The counting of page views (#2371), on a copy of the site of its own that has the settings of
// GoatCounter and a fake GoatCounter that keeps what it gets. SITE_ENV is local, which is the
// only environment that takes an address without https.
const app = path.resolve(import.meta.dirname, '..')
const folder = path.resolve(app, process.env['SITE_FOLDER'] ?? '.next/a11y')

type View = { hits: Record<string, unknown>[] }

const arrived: { authorization: string | undefined; refused: boolean; view: View }[] = []
let goatCounter: Server
let site: ChildProcess
let origin: string
let brokenSite: ChildProcess
let brokenOrigin: string

/** A port that is free now. */
async function freePort() {
  const server = net.createServer().listen(0, '127.0.0.1')
  await once(server, 'listening')
  const { port } = server.address() as net.AddressInfo
  server.close()

  return port
}

/** Starts a copy of the site with these variables, and gives it and its address. */
async function startSite(variables: Record<string, string>): Promise<[ChildProcess, string]> {
  const port = await freePort()
  const address = `http://127.0.0.1:${port}`
  const server = spawn(
    process.execPath,
    ['--env-file-if-exists=../../.env', path.join(folder, 'apps/site/server.js')],
    {
      cwd: app,
      env: { ...process.env, ...variables, HOSTNAME: '127.0.0.1', PORT: String(port), SITE_ENV: 'local' },
      stdio: ['ignore', 'ignore', 'ignore'],
    },
  )
  await expect
    .poll(
      () =>
        fetch(`${address}/robots.txt`).then(
          (response) => response.status,
          () => 0,
        ),
      { timeout: 60_000 },
    )
    .toBe(200)

  return [server, address]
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
        const view = JSON.parse(body) as View
        const refused = goatCounterRefuses(view)
        arrived.push({ authorization: request.headers.authorization, refused, view })
        response.writeHead(refused ? 400 : 202).end()
      })
    }).listen(0, '127.0.0.1')
    await once(goatCounter, 'listening')

    const settings = {
      GOATCOUNTER_TOKEN: 'made-up-key',
      GOATCOUNTER_URL: `http://127.0.0.1:${(goatCounter.address() as net.AddressInfo).port}`,
    }
    ;[site, origin] = await startSite(settings)
    // A second copy that reaches no database, for the error page. Nothing listens on port 1.
    ;[brokenSite, brokenOrigin] = await startSite({ ...settings, DATABASE_URL: 'mysql://root@127.0.0.1:1/fansite' })
  })

  test.afterAll(async () => {
    site.kill()
    brokenSite.kill()
    goatCounter.close()
  })

  test('counts a page view through our own site, and asks nothing of another domain', async ({ page }) => {
    const requested = watchRequests(page)

    await page.goto(`${origin}/privacy?van=de-footer#tellen`, { referer: `${origin}/over-ons` })

    await expect.poll(() => arrived.length).toBe(1)
    expect(arrived[0]?.authorization).toBe('Bearer made-up-key')
    expect(arrived[0]?.refused).toBe(false)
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

  // Next.js sends an empty page with a 500 and builds it in the browser, where the script that
  // React adds to the head doesn't run.
  test('loads no script and sends nothing on the error page of an error that nothing caught', async ({ page }) => {
    const requested = watchRequests(page)

    const response = await page.goto(`${brokenOrigin}/fans/foarsizzing`, { waitUntil: 'load' })

    expect(response?.status()).toBe(500)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Er ging iets mis')
    await expect(page.locator('script[src="/stats.js"]')).toHaveCount(1)
    expect(requested.filter((url) => /\/stats(\.js)?$/.test(url))).toEqual([])
  })
})

test('a site without the settings does not load the script and sends nothing', async ({ page }) => {
  const requested = watchRequests(page)

  await page.goto('/privacy', { waitUntil: 'load' })

  await expect(page.locator('script[src="/stats.js"]')).toHaveCount(0)
  expect(requested.filter((url) => /\/stats(\.js)?$/.test(url))).toEqual([])
})
