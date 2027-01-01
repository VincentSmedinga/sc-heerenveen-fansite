import { defineConfig, devices } from '@playwright/test'

import { fakeMailFolder, fakeMailPort } from './e2e/fake-mail'

// Not the port of smoke.js (3123), so the two can't get in each other's way. The ports are the
// defaults of a normal checkout and CI; in a worktree scripts/worktree-env.js sets others, and
// `pnpm test:a11y` runs through it (see package.json).
const port = process.env['E2E_PORT'] ?? '3124'
const origin = `http://127.0.0.1:${port}`
// A second copy of the site, without a database, for the error page (e2e/error-page.spec.ts).
// Nothing listens on port 1 of this computer, so the connection is refused at once.
const withoutDatabasePort = process.env['E2E_WITHOUT_DATABASE_PORT'] ?? '3125'
// Acceptance doesn't start without the settings of the mail server. The contact form sends
// mail, so they point at a mail server of our own that keeps the mails in a folder
// (scripts/fake-smtp.js), and the sites trust its certificate.
const smtp = {
  MAIL_FROM: 'Test <test@example.org>',
  NODE_EXTRA_CA_CERTS: `${fakeMailFolder}/cert.pem`,
  SMTP_HOST: '127.0.0.1',
  SMTP_PASSWORD: 'test',
  SMTP_PORT: fakeMailPort,
  SMTP_USER: 'test@example.org',
}

// CI passes the folder that `assemble` made and the smoke test checked. Without SITE_FOLDER,
// the last build is assembled into .next/a11y first, so `pnpm build` is all you need before
// `pnpm test:a11y`. The server reads DATABASE_URL from the .env in the root, if there is one;
// the standalone build doesn't load it itself.
const serve = 'node --env-file-if-exists=../../.env'
const folder = process.env['SITE_FOLDER'] ?? '.next/a11y'
const startServer = `${serve} "${folder}/apps/site/server.js"`
// Only the first server assembles the folder. Playwright starts the servers one after another
// and waits until each one answers, so the second finds the folder ready, and it must not
// assemble it again under the first.
const assembleAndStartServer =
  process.env['SITE_FOLDER'] === undefined
    ? `rm -rf "${folder}" && node scripts/assemble.js "${folder}" && ${startServer}`
    : startServer

const browser = {
  ...devices['Desktop Chrome'],
  ...(process.env['CI'] === undefined ? {} : { channel: 'chrome' }),
}
const writingSpec = /writing\.spec\.ts$/

export default defineConfig({
  forbidOnly: process.env['CI'] !== undefined,
  fullyParallel: true,
  // Puts the made-up headlines and discussions in the database for the homepage, once the site
  // is up and before the first test.
  globalSetup: './e2e/global-setup.ts',
  // Chromium only (see docs/beslissingen/werkruimte/). Locally the Chromium of Playwright,
  // installed once with `pnpm --filter site exec playwright install chromium`. In CI the Google
  // Chrome of the runner, which saves the install (see docs/beslissingen/werkruimte/).
  projects: [
    {
      name: 'chromium',
      testIgnore: writingSpec,
      use: browser,
    },
    // Writing an article publishes it, and the card on the homepage shows the newest published
    // article. So this check starts after all the others have finished, and no check that reads
    // the homepage or the sitemap can see the article it writes.
    {
      dependencies: ['chromium'],
      name: 'chromium-writing',
      testMatch: writingSpec,
      use: browser,
    },
  ],
  // Not the default HTML record, which opens a server after a failure.
  reporter: 'list',
  testDir: 'e2e',
  // The service worker of the site (public/sw.js) stays out of the checks, so a check sees each
  // request itself. e2e/offline.spec.ts lets it in, to check what it does.
  use: { baseURL: origin, serviceWorkers: 'block' },
  // Two browsers at a time while sessions share the computer. The default is half the cores,
  // five on the owner's computer. CI keeps it (see docs/beslissingen/werkwijze/).
  ...(process.env['CI'] === undefined ? { workers: 2 } : {}),
  webServer: [
    {
      // First, because it makes the certificate that the sites trust when they start.
      command: `node scripts/fake-smtp.js "${fakeMailFolder}" ${fakeMailPort}`,
      port: Number(fakeMailPort),
      timeout: 60_000,
    },
    {
      command: assembleAndStartServer,
      // HOSTNAME is the name of the machine in many shells, and the server would listen on
      // that.
      env: {
        ...smtp,
        // The gate of acceptance has tests of its own (e2e/gate.spec.ts).
        ACCESS_GATE: 'off',
        // The match of the rating tests is played minutes ago, before the real start.
        E2E_RATING_START_DATE: '2000-01-01',
        HOSTNAME: '127.0.0.1',
        PORT: port,
        SITE_ENV: 'acceptance',
      },
      timeout: 60_000,
      // Not the homepage: it keeps its headlines for five minutes, and a request before
      // global-setup.ts has put the made-up headlines in would keep an empty list for the whole
      // run. robots.txt doesn't read the database.
      url: `${origin}/robots.txt`,
    },
    {
      command: startServer,
      env: {
        ...smtp,
        // The gate of acceptance has tests of its own (e2e/gate.spec.ts).
        ACCESS_GATE: 'off',
        DATABASE_URL: 'mysql://root@127.0.0.1:1/fansite',
        HOSTNAME: '127.0.0.1',
        PORT: withoutDatabasePort,
        SITE_ENV: 'acceptance',
      },
      timeout: 60_000,
      url: `http://127.0.0.1:${withoutDatabasePort}`,
    },
  ],
})
