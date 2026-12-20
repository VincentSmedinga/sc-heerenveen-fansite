import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

import { rulesTests } from '../rules-tests.ts'

// A test reads files when it imports the file system of Node, or has the bundler read them.
// `vitest --changed` sees neither, so such a test must be part of `test:rules`.
const readsFiles = /(?:from|import\()\s*['"](?:node:)?fs(?:\/promises)?['"]|import\.meta\.glob|\?raw/u

const site = path.resolve(import.meta.dirname, '..')

const testsThatReadFiles = () =>
  readdirSync(path.join(site, 'src'), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.test\.tsx?$/u.test(entry.name))
    .map((entry) => path.join(entry.parentPath, entry.name))
    .filter((file) => readsFiles.test(readFileSync(file, 'utf8')))
    .map((file) => path.relative(site, file).replaceAll('\\', '/'))

describe('test:rules', () => {
  it('runs every test that reads files of the project', () => {
    const found = testsThatReadFiles()

    // This file reads files itself, so the search finds at least this one.
    expect(found).toContain('src/rules-tests.test.ts')
    expect(found.filter((file) => !rulesTests.includes(file))).toEqual([])
  })

  it('lists no file that is gone', () => {
    expect(rulesTests.filter((file) => !existsSync(path.join(site, file)))).toEqual([])
  })
})
