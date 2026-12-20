import { defineConfig } from 'vitest/config'

import { rulesTests } from './rules-tests.ts'
import config from './vitest.config.ts'

// The config of `pnpm --filter site test:rules`: the same as that of all tests, with only the
// tests that read files. Vitest reads an entry of include as a pattern, so the brackets of a
// folder such as [id] are escaped.
export default defineConfig({
  ...config,
  test: { ...config.test, include: rulesTests.map((file) => file.replace(/[()[\]]/gu, '\\$&')) },
})
