// The title rule has one exception, for the titles of Dependabot (commitlint.config.js). These
// tests run commitlint with that configuration, as the check on pull request titles does.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { test } from 'node:test'

const root = join(import.meta.dirname, '..')

const passes = (title) => spawnSync('pnpm', ['exec', 'commitlint'], { cwd: root, input: `${title}\n` }).status === 0

test('accepts the titles of Dependabot, with a capital B', () => {
  assert.ok(passes('fix(deps): Bump the production group with 16 updates'))
  assert.ok(passes('chore(deps-dev): Bump the development group with 20 updates'))
  assert.ok(passes('chore(deps): Bump the actions group with 2 updates'))
})

test('still rejects other titles that break the rule', () => {
  assert.ok(!passes('fix(site): Bump the font size'))
  assert.ok(!passes('feat(deps): Bump the production group'))
  assert.ok(!passes('fix(deps): Update the production group'))
  assert.ok(!passes('Bump the production group'))
})
