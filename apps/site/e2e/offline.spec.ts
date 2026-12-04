import { expect, type Page, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'

import { checkPage } from './check-page'

// The service worker of the site (public/sw.js, #1928), which the other checks keep out.
test.use({ serviceWorkers: 'allow' })

/** Opens a page, so the browser installs the worker, and waits until it is active. */
async function firstVisit(page: Page) {
  await page.goto('/over-ons')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
}

/**
 * A host of its own that serves the worker and the page it keeps from public, and a page that
 * registers the worker as the layout of the site does. Stopping it is a host that is down while
 * the browser has a network: Playwright can't let the request of the navigation preload fail.
 */
async function hostThatGoesDown() {
  const files: Record<string, [string, string]> = {
    '/': ['text/html', "<!doctype html><title>Host</title><script>navigator.serviceWorker.register('/sw.js')</script>"],
    '/offline.html': ['text/html', readFileSync(new URL('../public/offline.html', import.meta.url), 'utf8')],
    '/sw.js': ['text/javascript', readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8')],
  }
  const server = createServer((request, response) => {
    const [type, body] = files[request.url ?? ''] ?? ['text/plain', 'niet gevonden']

    response.writeHead(type === 'text/plain' ? 404 : 200, { 'content-type': type }).end(body)
  })

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as { port: number }

  return {
    origin: `http://127.0.0.1:${port}`,
    stop: () => {
      server.closeAllConnections()

      return new Promise((resolve) => server.close(resolve))
    },
  }
}

test('without a network, opening a page shows "Je bent offline" and loads the page when the network is back', async ({
  baseURL,
  context,
  page,
}) => {
  await firstVisit(page)
  await context.setOffline(true)

  await page.goto('/privacy')

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Je bent offline')
  await expect(page.getByText('Je apparaat heeft nu geen verbinding met internet.')).toBeVisible()
  await expect(page.getByText('Misschien ligt het aan je verbinding')).toBeHidden()
  await expect(page).toHaveTitle('Je bent offline – sc Heerenveen Fansite')
  // The address is the page the visitor opened, so loading it again opens that page.
  expect(page.url()).toBe(`${baseURL}/privacy`)
  await expect(page.getByRole('link', { name: 'Probeer het opnieuw' })).toHaveAttribute('href', '')

  await context.setOffline(false)

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Privacy')
  expect(page.url()).toBe(`${baseURL}/privacy`)
})

test('with a network but no answer, the page says the site can not be reached', async ({ page }) => {
  const host = await hostThatGoesDown()

  await page.goto(host.origin)
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await host.stop()

  await page.goto(`${host.origin}/privacy`)

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('De site is nu niet bereikbaar')
  await expect(page.getByText('Misschien ligt het aan je verbinding, bijvoorbeeld wifi zonder internet.')).toBeVisible()
  await expect(page.getByText('Je apparaat heeft nu geen verbinding')).toBeHidden()
  await expect(page).toHaveTitle('De site is nu niet bereikbaar – sc Heerenveen Fansite')
  expect(page.url()).toBe(`${host.origin}/privacy`)
  expect(await checkPage(page)).toEqual([])
})

test('an answer of the server passes on as it is, an error too', async ({ page }) => {
  await firstVisit(page)

  const response = await page.goto('/bestaat-niet')

  expect(response?.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(/offline|niet bereikbaar/)
})
