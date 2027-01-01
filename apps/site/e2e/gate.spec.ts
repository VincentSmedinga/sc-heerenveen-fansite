import { connect } from '@fansite/db/client'
import { readDatabaseEnv } from '@fansite/db/env'
import { adminUsers } from '@fansite/db/schema'
import { expect, type Page, test } from '@playwright/test'
import { eq } from 'drizzle-orm'
import { type ChildProcess, spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import net from 'node:net'
import path from 'node:path'

import { checkPage, watchRequests } from './check-page'
import { fakeMailFolder, fakeMailPort, sentMails } from './fake-mail'

// The gate of acceptance (#302), on a copy of the site of its own: the other checks run with
// ACCESS_GATE off. Its editor is made here and removed afterwards, and each test logs in with
// the mail the site sends, as an editor does.
const app = path.resolve(import.meta.dirname, '..')
const folder = path.resolve(app, process.env['SITE_FOLDER'] ?? '.next/a11y')
// A new address every run: the login allows a few links per address in a quarter of an hour.
const email = `e2e-poort-${randomUUID().slice(0, 8)}@example.test`
const heading = 'Dit is de testomgeving'

let site: ChildProcess
let origin: string

/** A port that is free now. */
async function freePort() {
  const server = net.createServer().listen(0, 'localhost')
  await once(server, 'listening')
  const { port } = server.address() as net.AddressInfo
  server.close()

  return port
}

test.describe.configure({ mode: 'serial' })

test.beforeAll(async () => {
  const database = connect(readDatabaseEnv().DATABASE_URL)
  await database.db
    .insert(adminUsers)
    .values({ createdAt: new Date(), email, firstName: 'Poort', role: 'editor' })
    .onDuplicateKeyUpdate({ set: { disabledAt: null } })
  await database.close()

  const port = await freePort()
  // `localhost` and not 127.0.0.1: Next.js can't show the gate with that (see src/proxy.ts).
  origin = `http://localhost:${port}`
  site = spawn(process.execPath, ['--env-file-if-exists=../../.env', path.join(folder, 'apps/site/server.js')], {
    cwd: app,
    env: {
      ...process.env,
      ACCESS_GATE: '',
      HOSTNAME: 'localhost',
      MAIL_FROM: 'Test <test@example.org>',
      NODE_EXTRA_CA_CERTS: `${fakeMailFolder}/cert.pem`,
      PORT: String(port),
      SITE_ENV: 'acceptance',
      SMTP_HOST: '127.0.0.1',
      SMTP_PASSWORD: 'test',
      SMTP_PORT: fakeMailPort,
      SMTP_USER: 'test@example.org',
    },
    stdio: ['ignore', 'ignore', 'ignore'],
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

  const database = connect(readDatabaseEnv().DATABASE_URL)
  await database.db.delete(adminUsers).where(eq(adminUsers.email, email))
  await database.close()
})

/** Fills in the form of the gate and submits it. */
async function askForLink(page: Page) {
  await page.getByLabel('E-mailadres van je account').fill(email)
  await page.getByRole('button', { name: 'Stuur me een link' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Kijk in je mail' })).toBeVisible()
}

/** The newest mail with a login link for the editor, once it has come. */
async function loginMail(after: number) {
  let mail: string | undefined

  await expect
    .poll(() => {
      mail = sentMails()
        .slice(after)
        .findLast((sent) => sent.includes(email) && sent.includes('/beheer/inloggen/bevestigen'))

      return mail !== undefined
    })
    .toBe(true)

  return mail ?? ''
}

test('shows a visitor the page of the gate at every closed address, in light and dark', async ({ page, request }) => {
  const requested = watchRequests(page)

  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme })

    const response = await page.goto(`${origin}/spelers`)

    expect(response?.status()).toBe(403)
    expect(response?.headers()['x-robots-tag']).toBe('noindex, nofollow')
    expect(response?.headers()['cache-control']).toContain('no-store')
    expect(new URL(page.url()).pathname).toBe('/spelers')
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
    await expect(page.getByRole('navigation')).toHaveCount(0)
    await expect(page.getByRole('contentinfo')).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Naar de Fansite' })).toHaveAttribute(
      'href',
      'https://sc.heerenveen.org',
    )
    await expect(page.getByRole('link', { name: 'Naar het forum' })).toBeVisible()
    expect(await checkPage(page, requested)).toEqual([])
  }

  for (const address of ['/', '/sitemap.xml', '/updates/feed.xml', '/share-image.png', '/beheer']) {
    expect((await request.get(`${origin}${address}`)).status(), address).toBe(403)
  }

  expect((await request.get(`${origin}/robots.txt`)).status()).toBe(200)
  // The test sources of the other checks are in this database, so the answer may be "not well".
  expect([200, 503]).toContain((await request.get(`${origin}/gezondheid`)).status())
})

test('lets an editor in with the link in the mail, back on the page they began on', async ({ context, page }) => {
  await page.goto(`${origin}/over-ons`)

  const before = sentMails().length
  await askForLink(page)

  const link = /https:\/\/acc\.sc\.heerenveen\.org(\/beheer\/inloggen\/bevestigen\?[^\s"<]+)/.exec(
    await loginMail(before),
  )?.[1]

  await page.goto(`${origin}${link?.replaceAll('&amp;', '&')}`)
  await page.getByRole('button', { name: 'Inloggen' }).click()

  await expect(page).toHaveURL(`${origin}/over-ons`)
  await expect(page.getByRole('heading', { level: 1, name: heading })).toHaveCount(0)
  expect((await context.cookies()).find(({ name }) => name === 'toegang')).toMatchObject({
    httpOnly: true,
    path: '/',
    sameSite: 'Lax',
    secure: true,
  })
  expect((await page.goto(`${origin}/`))?.status()).toBe(200)
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('lets an editor in with the code from the mail, and out again by logging out', async ({ page }) => {
    await page.goto(`${origin}/over-ons`)

    const before = sentMails().length
    await askForLink(page)

    const code = /\b(\d{6})\b/.exec((await loginMail(before)).split('\r\n\r\n').slice(1).join('\n'))?.[1]

    await page.getByLabel('Code uit de mail').fill(code ?? '')
    await page.getByRole('button', { name: 'Inloggen met code' }).click()
    await expect(page).toHaveURL(`${origin}/over-ons`)
    await expect(page.getByRole('heading', { level: 1, name: heading })).toHaveCount(0)

    await page.goto(`${origin}/beheer`)
    await page.getByRole('button', { name: 'Uitloggen' }).click()
    await expect(page).toHaveURL(/\/beheer\/inloggen/)
    expect((await page.goto(`${origin}/`))?.status()).toBe(403)
  })
})
