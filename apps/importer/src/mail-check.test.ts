import type { TestCertificate, TestMailServerOptions } from '@fansite/shared/test-mail-server'

import { makeTestCertificate, startTestMailServer, testMailPassword } from '@fansite/shared/test-mail-server'
import { execFile } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'

import { bundleImporter } from './bundle.ts'
import { runCheckMail, runTestMail } from './mail-check.ts'

const recipient = 'eigenaar@example.org'
const stops: (() => Promise<unknown>)[] = []
let certificate: TestCertificate
let folder: string
let bundle: string
let lines: string[]

beforeAll(async () => {
  certificate = makeTestCertificate()
  folder = mkdtempSync(path.join(tmpdir(), 'fansite-mail-check-'))
  bundle = path.join(folder, 'import.mjs')
  await bundleImporter(bundle)
})

afterAll(() => {
  certificate?.remove()
  rmSync(folder, { force: true, recursive: true })
})

afterEach(async () => {
  await Promise.all(stops.splice(0).map((stop) => stop()))
})

/** A fake mail server and the settings for it, with the address of the owner. */
async function start(options: TestMailServerOptions = {}) {
  lines = []

  const server = await startTestMailServer(certificate, options)

  stops.push(server.close)

  return { ...server, env: { ...server.env, ALERT_MAIL_TO: recipient } as Record<string, string> }
}

const write = (line: string) => lines.push(line)

/** The settings without one of them. */
const without = (env: Record<string, string>, name: string) =>
  Object.fromEntries(Object.entries(env).filter(([setting]) => setting !== name))

/** No line holds a value of a setting, also not one the server quoted. */
function expectNoValues(env: Record<string, string>, output = lines.join('\n')) {
  for (const value of [env['SMTP_HOST'], env['SMTP_PORT'], env['SMTP_USER'], env['MAIL_FROM'], recipient]) {
    expect(output).not.toContain(value)
  }

  expect(output).not.toContain(testMailPassword)
}

describe('import.mjs --check-mail', () => {
  it('passes when everything is right, and sends no mail', async () => {
    const { env, received } = await start()

    await expect(runCheckMail({ env, write })).resolves.toBe(0)
    expect(lines).toEqual(['Mail check: the settings are there and the mail server takes the login. No mail is sent.'])
    expect(received).toEqual([])
  })

  it.each(['ALERT_MAIL_TO', 'SITE_ENV', 'MAIL_FROM', 'SMTP_HOST', 'SMTP_PASSWORD', 'SMTP_PORT', 'SMTP_USER'])(
    'names %s when it is missing, also when the others may be missing',
    async (name) => {
      const { env, received } = await start()
      const rest = without(env, name)

      await expect(runCheckMail({ env: rest, write })).resolves.toBe(1)
      expect(lines).toContain(`Mail check: - ${name} is missing`)
      expect(lines.every((line) => line.startsWith('Mail check: '))).toBe(true)
      expectNoValues(env)
      expect(received).toEqual([])
    },
  )

  it.each([
    ['ALERT_MAIL_TO', 'geen-adres'],
    ['SITE_ENV', 'proef'],
    ['SMTP_HOST', 'smtp://mail.example.org'],
    ['SMTP_PORT', 'vijfhonderd'],
  ])('names %s when it is invalid, without the value', async (name, value) => {
    const { env } = await start()

    await expect(runCheckMail({ env: { ...env, [name]: value }, write })).resolves.toBe(1)
    expect(lines.join('\n')).toContain(`- ${name}: `)
    expect(lines.join('\n')).not.toContain(value)
    expectNoValues(env)
  })

  it('says that the login is refused, without what the server or the library said', async () => {
    const { env } = await start()

    await expect(runCheckMail({ env: { ...env, SMTP_PASSWORD: 'fout-wachtwoord' }, write })).resolves.toBe(1)
    expect(lines).toEqual([
      'Mail check: the mail server refused the login (EAUTH, 535). Check SMTP_USER and SMTP_PASSWORD.',
    ])

    const quoting = await start({ loginReply: `535 5.7.8 No ${testMailPassword} for ${recipient} at 127.0.0.1` })

    await expect(runCheckMail({ env: quoting.env, write })).resolves.toBe(1)
    expectNoValues(quoting.env)
  })

  it('says that the server did not answer, apart from a refused login', async () => {
    const { env } = await start({ silent: true })

    await expect(runCheckMail({ env, timeout: 200, write })).resolves.toBe(1)
    expect(lines).toEqual([
      'Mail check: the mail server did not answer in time (ETIMEDOUT). Check SMTP_HOST and SMTP_PORT.',
    ])
  })

  it('runs from the bundle without a database, and ends with 1 on a refused login', async () => {
    const { env, received } = await start()
    const run = (settings: Record<string, string>, mode = '--check-mail') =>
      promisify(execFile)(process.execPath, [bundle, mode], {
        cwd: folder,
        env: { ...settings, NODE_EXTRA_CA_CERTS: certificate.file, PATH: process.env['PATH'] },
      }).then(
        ({ stderr, stdout }) => ({ code: 0, output: stdout + stderr }),
        (error: { code: number; stderr: string; stdout: string }) => ({
          code: error.code,
          output: error.stdout + error.stderr,
        }),
      )

    await expect(run(env)).resolves.toMatchObject({ code: 0 })
    expect(received).toEqual([])
    await expect(run(env, '--test-mail')).resolves.toMatchObject({ code: 0 })
    expect(received).toHaveLength(1)

    const refused = await run({ ...env, SMTP_PASSWORD: 'fout-wachtwoord' })

    expect(refused.code).toBe(1)
    expect(refused.output).toContain('(EAUTH, 535)')
    expectNoValues(env, refused.output)
  })
})

describe('import.mjs --test-mail', () => {
  it('sends one mail to ALERT_MAIL_TO, with the environment first in the subject', async () => {
    const { env, received } = await start()

    await expect(runTestMail({ env, write })).resolves.toBe(0)
    expect(received).toHaveLength(1)
    expect(received[0]?.to).toEqual([recipient])
    expect(received[0]?.data).toContain('Subject: [acceptatie] Proefmelding van de importer')
    expectNoValues(env)
  })

  it('ends with 1 when the server refuses the address, without showing it', async () => {
    const { env } = await start({ recipientReply: '550 5.1.1 <{address}>: Recipient address rejected' })

    await expect(runTestMail({ env, write })).resolves.toBe(1)
    expect(lines).toEqual([
      'Mail check: the mail server or nodemailer refused an address (EENVELOPE, 550). Check ALERT_MAIL_TO and MAIL_FROM.',
    ])
    expectNoValues(env)
  })

  it('sends nothing without ALERT_MAIL_TO', async () => {
    const { env, received } = await start()
    const rest = without(env, 'ALERT_MAIL_TO')

    await expect(runTestMail({ env: rest, write })).resolves.toBe(1)
    expect(lines).toContain('Mail check: - ALERT_MAIL_TO is missing')
    expect(received).toEqual([])
  })
})
