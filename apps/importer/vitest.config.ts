import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

// The tests that use the database read DATABASE_URL like the scripts do, from the .env in the
// root. A variable that is already set, as in CI, wins over the file.
const envFile = fileURLToPath(new URL('../../.env', import.meta.url))

if (existsSync(envFile)) {
  process.loadEnvFile(envFile)
}

// A test never mails the owner, whatever the .env of the developer says (see alerts.ts in the
// database package): the tests that are about alerts give their own settings and a fake mailer.
process.env['ALERT_MAIL_TO'] = ''
process.env['REPORT_MAIL_TO'] = ''

// Every run of the import cleans up the accounts of supporters, which needs the environment of
// the site for the links in its mail. CI has no .env that names it.
process.env['SITE_ENV'] ??= 'local'

// Útblinker counts only matches from 1 January 2027 (`rating-start.ts` in the db package).
// The tests that are not about that start get an earlier day, so their matches of 2026 can be
// rated; a test of the start mocks the file back to the real date.
const ratingStartForTests = fileURLToPath(new URL('../../packages/db/src/rating-start.testing.ts', import.meta.url))

export default defineConfig({
  resolve: { alias: [{ find: /^.*\/rating-start\.ts$/, replacement: ratingStartForTests }] },
  test: {
    // The tests that make a database and run the migrations take several seconds on a busy
    // computer. The default of 5 seconds made them fail there and pass alone.
    hookTimeout: 30_000,
    testTimeout: 30_000,
    // Two test files at a time while sessions share the computer. CI keeps the default, because
    // a runner has the computer to itself (see docs/beslissingen/werkwijze/).
    ...(process.env['CI'] === undefined ? { maxWorkers: 2 } : {}),
  },
})
