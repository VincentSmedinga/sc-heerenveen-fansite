// The watch of the memory and the storage of the account is another command that
// `bundleCommand` bundles (see apps/site/src/watch-host.ts). Cron starts it on the host with
// Node and the file with the settings of the importer.
import { execFile } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { afterAll, beforeAll, expect, it } from 'vitest'

import { bundleCommand } from './bundle.ts'

let folder: string
let file: string

beforeAll(async () => {
  folder = mkdtempSync(path.join(tmpdir(), 'fansite-watch-bundle-'))
  file = path.join(folder, 'watch-host.mjs')
  await bundleCommand(path.resolve(import.meta.dirname, '../../site/src/watch-host.ts'), file)
})

afterAll(() => {
  rmSync(folder, { force: true, recursive: true })
})

// A folder in the system's temporary folder has no node_modules above it, so the file must hold
// everything. Without settings it stops before it measures or mails.
const run = (...args: string[]) =>
  promisify(execFile)(process.execPath, [file, ...args], {
    cwd: folder,
    env: { HOME: folder, PATH: process.env['PATH'], SITE_ENV: 'production' },
  }).then(
    ({ stderr, stdout }) => ({ code: 0, output: stdout + stderr }),
    (error: { code: number; stderr: string; stdout: string }) => ({
      code: error.code,
      output: error.stdout + error.stderr,
    }),
  )

it('runs on its own and names what is missing', async () => {
  const { code, output } = await run()

  expect(code).toBe(1)
  expect(output).toContain('Host watch: ')
  expect(output).toContain('SMTP_HOST')
}, 30_000)

it('exits with 2 and shows the usage for another argument', async () => {
  expect(await run('--help')).toMatchObject({ code: 2, output: expect.stringContaining('Usage:') })
}, 30_000)
