import type { Mail } from '@fansite/shared/mail'

import { parseQuota, readMemory, readStorage } from '@fansite/shared/host-usage'
import { MailError } from '@fansite/shared/mail'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { watchHost } from './host-watch'

const gigabyteInKilobytes = 1024 * 1024
const uid = process.getuid?.() ?? 0
const env = {
  ALERT_MAIL_TO: 'redactie@example.org',
  MAIL_FROM: 'fansite@example.org',
  SITE_ENV: 'production',
  SMTP_HOST: 'mail.example.org',
  SMTP_PASSWORD: 'geheim-wachtwoord',
  SMTP_PORT: '465',
  SMTP_USER: 'fansite@example.org',
}

let home: string
let proc: string
let mails: Mail[]
let lines: string[]

beforeEach(() => {
  home = mkdtempSync(path.join(tmpdir(), 'fansite-watch-'))
  proc = path.join(home, 'proc')
  mkdirSync(proc)
  mails = []
  lines = []
})

afterEach(() => {
  rmSync(home, { force: true, recursive: true })
})

/** A process in the fake /proc, with its files. */
function addProcess(id: number, files: Record<string, string>) {
  mkdirSync(path.join(proc, String(id)), { recursive: true })

  for (const [name, text] of Object.entries(files)) {
    writeFileSync(path.join(proc, String(id), name), text)
  }
}

const quota = (usedGigabytes: number) =>
  [
    'Disk quotas for user iemand (uid 1000):',
    '     Filesystem  blocks   quota   limit   grace   files   quota   limit   grace',
    `       /dev/sda1 ${usedGigabytes * gigabyteInKilobytes} ${10 * gigabyteInKilobytes} ${11 * gigabyteInKilobytes} 0 100 0 0`,
  ].join('\n')

/** Runs the watch with a memory and a storage use in GB, on a fake host. */
function watch(
  { memory = 1, storage = 1 }: { memory?: number; storage?: number } = {},
  options: Partial<Parameters<typeof watchHost>[0]> = {},
) {
  addProcess(1, { smaps_rollup: `Pss:  ${Math.floor(memory * gigabyteInKilobytes)} kB\n` })

  return watchHost({
    clock: () => new Date('2027-01-01T12:00:00Z'),
    env,
    home,
    proc,
    run: async () => quota(storage),
    send: async (mail) => {
      mails.push(mail)
    },
    uid,
    write: (line) => lines.push(line),
    ...options,
  })
}

describe('the memory of the account', () => {
  it('adds the proportional set sizes, and the resident size where there is none', async () => {
    addProcess(10, { smaps_rollup: 'Rss: 900 kB\nPss: 300 kB\n' })
    addProcess(11, { status: 'Name:\tphp\nVmRSS:\t  200 kB\n' })
    // A kernel thread has neither, and `self` is no process of its own.
    addProcess(12, { status: 'Name:\tkworker\n' })
    mkdirSync(path.join(proc, 'self'))

    await expect(readMemory(uid, proc)).resolves.toMatchObject({ source: '2 processes', used: 500 * 1024 })
  })

  it('counts no process of another user, and fails without any', async () => {
    addProcess(10, { smaps_rollup: 'Pss: 300 kB\n' })

    await expect(readMemory(uid + 1, proc)).rejects.toThrow('No process')
  })
})

describe('the storage of the account', () => {
  it('reads the soft limit of quota, also when it is exceeded', () => {
    expect(parseQuota('  /dev/sda1 2000* 1000 3000 6days 5 0 0')).toEqual({
      limit: 1000 * 1024,
      source: 'quota',
      used: 2000 * 1024,
    })
  })

  it('takes the hard limit without a soft one, and the fullest filesystem', () => {
    expect(parseQuota('  /dev/a 100 0 1000 0\n  /dev/b 900 0 1000 0\n  /dev/c 999 0 0 0')).toMatchObject({
      used: 900 * 1024,
    })
  })

  it('measures the home folder where quota gives no limit', async () => {
    const usage = await readStorage('/home/iemand', async (command) =>
      command === 'quota' ? '' : '5242880\t/home/iemand\n',
    )

    expect(usage).toMatchObject({ limit: 10 * 1024 ** 3, source: 'du', used: 5 * 1024 ** 3 })
  })

  it('fails when neither gives a figure', async () => {
    await expect(readStorage('/home/iemand', async () => '')).rejects.toThrow('Neither')
  })
})

describe('the watch', () => {
  it('sends nothing at 80% and below', async () => {
    await expect(watch({ memory: 2.4, storage: 8 })).resolves.toBe(0)
    expect(mails).toEqual([])
    expect(lines).toEqual([
      'Host watch: memory 2,4 GB van 3 GB (80%), from 1 processes.',
      'Host watch: storage 8 GB van 10 GB (80%), from quota.',
    ])
  })

  it('mails the editors about each that is above 80%', async () => {
    await expect(watch({ memory: 2.7, storage: 9 })).resolves.toBe(0)
    expect(mails.map(({ subject, to }) => ({ subject, to }))).toEqual([
      { subject: '[productie] Geheugen van de host boven 80%', to: env.ALERT_MAIL_TO },
      { subject: '[productie] Opslag van de host boven 80%', to: env.ALERT_MAIL_TO },
    ])
    expect(mails[0]?.text).toContain('2,7 GB van 3 GB (90%)')
  })

  it('puts no address, password, path or host in a mail or the log', async () => {
    await watch({ memory: 2.7 })

    const shown = [mails[0]?.subject, mails[0]?.text, mails[0]?.html, ...lines].join('\n')

    for (const secret of [env.ALERT_MAIL_TO, env.SMTP_PASSWORD, env.SMTP_HOST, home, '/home/', '/dev/']) {
      expect(shown).not.toContain(secret)
    }
  })

  it('mails at most once a day while it lasts', async () => {
    const at = (time: string) => watch({ storage: 9 }, { clock: () => new Date(time) })

    await at('2027-01-01T12:00:00Z')
    await at('2027-01-02T11:59:00Z')
    expect(mails).toHaveLength(1)

    await at('2027-01-02T12:00:00Z')
    expect(mails).toHaveLength(2)
    expect(JSON.parse(readFileSync(path.join(home, 'fansite-host-watch.json'), 'utf8'))).toEqual({
      storage: '2027-01-02T12:00:00.000Z',
    })
  })

  it('tries again in the next run when the mail fails', async () => {
    const failing = async () => {
      throw new MailError('Could not send the mail', 'ECONNECTION')
    }

    await expect(watch({ storage: 9 }, { send: failing })).resolves.toBe(1)
    await watch({ storage: 9 })

    expect(mails).toHaveLength(1)
    expect(lines).toContain('Host watch: the mail could not be sent: Could not send the mail (ECONNECTION)')
  })

  it('mails that a figure could not be measured', async () => {
    await expect(watch({}, { run: async () => '' })).resolves.toBe(1)
    expect(mails.map(({ subject }) => subject)).toEqual(['[productie] Opslag van de host is niet te meten'])
  })

  it('sends the figures as a test mail, and keeps the alerts free to come', async () => {
    await expect(watch({ memory: 1 }, { testMail: true })).resolves.toBe(0)
    expect(mails[0]?.subject).toBe('[productie] Proefmelding van de bewaking van de host')
    expect(mails[0]?.text).toContain('Geheugen: 1 GB van 3 GB (33%)')

    await watch({ storage: 9 })
    expect(mails).toHaveLength(2)
  })

  it('sends nothing without an address, and names no value of a setting', async () => {
    await expect(watch({ storage: 9 }, { env: { ...env, ALERT_MAIL_TO: undefined } })).resolves.toBe(1)
    await expect(watch({ storage: 9 }, { env: { ...env, SMTP_HOST: undefined } })).resolves.toBe(1)

    expect(mails).toEqual([])
    expect(lines.join('\n')).toContain('SMTP_HOST')
    expect(lines.join('\n')).not.toContain(env.SMTP_PASSWORD)
  })
})
