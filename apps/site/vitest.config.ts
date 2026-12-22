import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseEnv } from 'node:util'
import { defineConfig } from 'vitest/config'

import { headerColourEnv } from './src/header-colour-env.ts'

// The tests of the admin use the database, and read DATABASE_URL like the scripts do, from the
// .env in the root. A variable that is already set, as in CI, wins over the file. Only that
// one: the other tests set SITE_ENV themselves.
const envFile = fileURLToPath(new URL('../../.env', import.meta.url))

if (process.env['DATABASE_URL'] === undefined && existsSync(envFile)) {
  const { DATABASE_URL } = parseEnv(readFileSync(envFile, 'utf8'))

  if (DATABASE_URL !== undefined) {
    process.env['DATABASE_URL'] = DATABASE_URL
  }
}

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
    // a runner has the computer to itself (see docs/beslissingen/werkwijze.md).
    ...(process.env['CI'] === undefined ? { maxWorkers: 2 } : {}),
    // The same colour of the header that next.config.ts puts into the code (see
    // src/colours.ts).
    env: headerColourEnv(),
    // The files in e2e are tests for Playwright, which Vitest can't run. The assembled build
    // for the accessibility checks (.next/a11y) holds test files of packages too.
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/test-setup.ts'],
  },
})
