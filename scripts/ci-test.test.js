// Tests the parts of the tests in CI (scripts/ci-test.js): every package and the tests in
// the root are in exactly one part, a part that runs no test fails, and the workflow runs
// each part.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

import { commandsOf, partNames, passedTests, rootTests, testedPackages } from './ci-test.js'

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')

test('every package with a script test is in exactly one part', () => {
  const packages = testedPackages()
  const inParts = partNames
    .flatMap((part) => commandsOf(part, packages))
    .filter(([, command]) => command === 'pnpm')
    .map(([name]) => name)

  assert.ok(packages.length >= 6, packages.join(', '))
  assert.deepEqual([...inParts].sort(), [...packages].sort())
})

test('a new package is tested in the part "rest"', () => {
  const names = commandsOf('rest', ['@fansite/site', '@fansite/db', '@fansite/importer', '@fansite/new'])

  assert.deepEqual(
    names.map(([name]) => name),
    ['@fansite/new', 'de tests in de hoofdmap'],
  )
})

test('the tests in the root are those of the script test, and only "rest" runs them', () => {
  const script = JSON.parse(read('../package.json')).scripts.test
  const globs = [...script.slice(script.indexOf('node --test')).matchAll(/'([^']+)'/g)].map(([, glob]) => glob)
  const packages = testedPackages()

  assert.deepEqual(rootTests, globs)

  for (const part of partNames) {
    const root = commandsOf(part, packages).filter(([, command]) => command === 'node')

    assert.deepEqual(root, part === 'rest' ? [['de tests in de hoofdmap', 'node', '--test', ...globs]] : [], part)
  }
})

test('a part whose package is gone fails, and so does an unknown part', () => {
  assert.throws(() => commandsOf('db', ['@fansite/site']), /heeft geen script "test"/)
  assert.throws(() => commandsOf('other', []), /Onbekend deel/)
})

test('the passed tests are those of the summaries of Vitest and node --test', () => {
  assert.equal(passedTests('      Tests  12 passed (12)\n'), 12)
  assert.equal(passedTests('\u001b[2m      Tests \u001b[22m \u001b[32m1 failed | 8 passed\u001b[39m (9)\n'), 8)
  assert.equal(passedTests('      Tests  3 passed (3)\nℹ tests 5\nℹ pass 4\n'), 7)
  assert.equal(passedTests('ℹ tests 0\nℹ pass 0\n'), 0)
  assert.equal(passedTests(' Test Files  2 passed (2)\n      Tests  2 skipped (2)\n'), 0)
  assert.equal(passedTests('No projects matched the filters in "/repo"\n'), 0)
})

test('the workflow runs every part, each with a database of its own, and migrates in one', () => {
  const workflow = read('../.github/workflows/ci.yml')
  const job = workflow.slice(workflow.indexOf('\n  test:\n'), workflow.indexOf('\n  stories:\n'))

  assert.equal(/^ {8}part: \[(.+)\]$/m.exec(job)?.[1], partNames.join(', '))
  assert.match(job, /^ {6}fail-fast: false$/m)
  assert.match(job, /^ {4}services:\n {6}mariadb:$/m)
  assert.match(job, /run: node scripts\/ci-test\.js "\$PART"/)
  assert.match(job, /PART: \$\{\{ matrix\.part \}\}/)
  assert.match(job, /if: matrix\.part == 'db'\n {8}run: \|\n {10}pnpm db:migrate\n {10}pnpm db:seed/)
})
