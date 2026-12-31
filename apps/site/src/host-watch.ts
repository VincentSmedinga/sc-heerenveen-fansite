// Watches the memory and the storage of the account on the host, and mails the editors when
// one of them is above 80% (issue 172). Cron starts it through watch-host.ts. A check from
// outside sees whether the site answers; only the host knows how full the account is (see
// docs/productie.md). A mail holds figures only: no name of a user, a path or a host.
import { sendMail } from '@fansite/shared/mail'
import { readAlertEnv, readMailEnv } from '@fansite/shared/mail-env'
import { frameMail } from '@fansite/shared/mail-frame'
import { environmentNames } from '@fansite/shared/site-env'
import { execFile } from 'node:child_process'
import { readdir, readFile, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'

/** Above this share of a limit the editors get a mail. */
export const threshold = 0.8

/** How long the next mail about the same subject waits, while it lasts. */
export const remindAfterMs = 24 * 60 * 60 * 1000

const gigabyte = 1024 ** 3

/**
 * What the account can use, shared with the forum. The memory is the limit that DirectAdmin
 * shows under Resource Usage, and that the host enforces.
 */
export const memoryLimit = 3 * gigabyte
export const storageLimit = 10 * gigabyte

/** Runs a program and gives what it printed, also when it ends with an error. */
export type Run = (command: string, args: string[]) => Promise<string>

/** Bytes used of a limit, and where the figure comes from. */
export type Usage = { limit: number; source: string; used: number }

export type WatchOptions = {
  clock?: () => Date
  env?: Record<string, string | undefined>
  /** The home folder of the account, which also holds the state file. */
  home: string
  /** The folder of the processes. A test gives its own. */
  proc?: string
  run?: Run
  send?: typeof sendMail
  /** Sends the figures as a test mail, also below the threshold. */
  testMail?: boolean
  /** The user id whose processes count. */
  uid: number
  write?: (line: string) => void
}

type Subject = 'memory' | 'storage'

const names: Record<Subject, { dutch: string; heading: string }> = {
  memory: { dutch: 'het geheugen', heading: 'Geheugen' },
  storage: { dutch: 'de opslag', heading: 'Opslag' },
}

const runProgram: Run = (command, args) =>
  new Promise((resolve) => {
    // `quota` ends with an error when the account is over its quota, and `du` when it can't
    // read a folder. Both still print what they found.
    execFile(command, args, { maxBuffer: 1024 * 1024, timeout: 5 * 60 * 1000 }, (_error, stdout) => resolve(stdout))
  })

/** "2,5 GB van 3 GB (83%)", as the editors read it. */
export function describeUsage({ limit, used }: Usage) {
  const gigabytes = (bytes: number) =>
    new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 1 }).format(bytes / gigabyte)

  return `${gigabytes(used)} GB van ${gigabytes(limit)} GB (${Math.round((used / limit) * 100)}%)`
}

/**
 * The fullest filesystem in the output of `quota -w` that has a limit, or undefined when none
 * has one. The blocks are KiB; `*` marks a quota that is exceeded. The soft limit counts, and
 * the hard one without it.
 */
export function parseQuota(output: string): undefined | Usage {
  let fullest: undefined | Usage

  for (const line of output.split('\n')) {
    const match = /^\s*\S+\s+(\d+)\*?\s+(\d+)\s+(\d+)(?:\s|$)/.exec(line)

    if (match === null) continue

    const [, blocks, soft, hard] = match
    const limit = (Number(soft) || Number(hard)) * 1024

    if (limit === 0) continue

    const found = { limit, source: 'quota', used: Number(blocks) * 1024 }

    if (fullest === undefined || found.used / found.limit > fullest.used / fullest.limit) {
      fullest = found
    }
  }

  return fullest
}

/**
 * The memory the processes of the account use: the sum of their proportional set sizes, which
 * counts shared memory once. A kernel that doesn't give that falls back to the resident size.
 */
export async function readMemory(uid: number, proc = '/proc'): Promise<Usage> {
  let used = 0
  let found = 0

  for (const name of await readdir(proc)) {
    if (!/^\d+$/.test(name)) continue

    try {
      const folder = path.join(proc, name)

      if ((await stat(folder)).uid !== uid) continue

      const kilobytes = await readSize(folder)

      if (kilobytes === undefined) continue

      used += kilobytes * 1024
      found += 1
    } catch {
      // A process that ended while we read it.
    }
  }

  if (found === 0) {
    throw new Error('No process of the account could be read')
  }

  return { limit: memoryLimit, source: `${found} processes`, used }
}

/**
 * The storage the account uses: the quota of the filesystem where the host gives one, or else
 * the size of the home folder against the limit of the package. The second figure leaves out
 * the databases.
 */
export async function readStorage(home: string, run: Run = runProgram): Promise<Usage> {
  const quota = parseQuota(await run('quota', ['-w']))

  if (quota !== undefined) {
    return quota
  }

  const kilobytes = /^(\d+)\s/.exec(await run('du', ['-sk', home]))?.[1]

  if (kilobytes === undefined) {
    throw new Error('Neither quota nor du gave a figure')
  }

  return { limit: storageLimit, source: 'du', used: Number(kilobytes) * 1024 }
}

/**
 * Measures both, and mails the editors about each that is above the threshold, at most once a
 * day. A figure that can't be measured is mailed too, so the watch never goes blind in
 * silence. Gives the exit code: 1 when something could not be measured or mailed.
 */
export async function watchHost(options: WatchOptions): Promise<number> {
  const { home, proc, run, send = sendMail, testMail = false, uid } = options
  const env = options.env ?? process.env
  const write = options.write ?? console.log
  const now = (options.clock ?? (() => new Date()))()
  const stateFile = path.join(home, 'fansite-host-watch.json')

  let to: string
  let siteEnv: ReturnType<typeof readMailEnv>['SITE_ENV']

  try {
    const { ALERT_MAIL_TO } = readAlertEnv(env)

    siteEnv = readMailEnv(env).SITE_ENV

    if (ALERT_MAIL_TO === undefined) {
      write('Host watch: ALERT_MAIL_TO is not set, so no mail can go out.')

      return 1
    }

    to = ALERT_MAIL_TO
  } catch (error) {
    // parseEnv names the settings and repeats no value.
    write(`Host watch: ${error instanceof Error ? error.message : 'the settings are wrong.'}`)

    return 1
  }

  const deliver = async (subject: string, paragraphs: string[]) => {
    try {
      await send(
        {
          ...frameMail({
            blocks: paragraphs.map((text) => ({ text, type: 'paragraph' as const })),
            environment: siteEnv,
            subject: `[${environmentNames[siteEnv]}] ${subject}`,
          }),
          to,
        },
        env,
      )

      return true
    } catch (error) {
      // A MailError holds no address and no value of a setting.
      write(`Host watch: the mail could not be sent: ${error instanceof Error ? error.message : 'unknown'}`)

      return false
    }
  }

  const readings: { subject: Subject; usage: undefined | Usage }[] = [
    { subject: 'memory', usage: await readMemory(uid, proc).catch(() => undefined) },
    { subject: 'storage', usage: await readStorage(home, run).catch(() => undefined) },
  ]

  for (const { subject, usage } of readings) {
    write(
      usage === undefined
        ? `Host watch: ${subject} could not be measured.`
        : `Host watch: ${subject} ${describeUsage(usage)}, from ${usage.source}.`,
    )
  }

  let code = readings.some(({ usage }) => usage === undefined) ? 1 : 0

  if (testMail) {
    const sent = await deliver('Proefmelding van de bewaking van de host', [
      'Dit is een proefmelding.\nKomt zij aan, dan komen ook de meldingen over een vol account aan.',
      readings
        .map(({ subject, usage }) => {
          return `${names[subject].heading}: ${usage === undefined ? 'niet te meten' : describeUsage(usage)}`
        })
        .join('\n'),
      'Je hoeft niets te doen.',
    ])

    return sent ? code : 1
  }

  const mailed = await readState(stateFile)
  let changed = false

  for (const { subject, usage } of readings) {
    const full = usage !== undefined && usage.used / usage.limit > threshold

    if (usage !== undefined && !full) continue

    const key = usage === undefined ? `${subject}-unknown` : subject
    const last = Date.parse(mailed[key] ?? '')

    if (now.getTime() - last < remindAfterMs) continue

    const { dutch, heading } = names[subject]
    const sent =
      usage === undefined
        ? await deliver(`${heading} van de host is niet te meten`, [
            `De bewaking van de host kon ${dutch} van het account niet meten.\nZolang dat zo is, merkt niemand of het vol raakt.`,
            'Wat je doet, staat in docs/productie.md, onder "De bewaking".',
          ])
        : await deliver(`${heading} van de host boven ${threshold * 100}%`, [
            `Het account op de host gebruikt ${describeUsage(usage)} van ${dutch}.\nDe site deelt dat met het forum.`,
            'Wat je doet, staat in docs/productie.md, onder "De bewaking".\nZolang het zo blijft, komt er hoogstens één mail per dag.',
          ])

    if (sent) {
      mailed[key] = now.toISOString()
      changed = true
    } else {
      code = 1
    }
  }

  if (changed) {
    try {
      await writeFile(stateFile, `${JSON.stringify(mailed)}\n`, { mode: 0o600 })
    } catch {
      write('Host watch: could not keep the time of the mail, so it can come again in the next run.')
      code = 1
    }
  }

  return code
}

/** The size of one process in KiB, or undefined for a process without memory of its own. */
async function readSize(folder: string): Promise<number | undefined> {
  const rollup = await readFile(path.join(folder, 'smaps_rollup'), 'utf8').catch(() => '')
  const pss = /^Pss:\s+(\d+) kB$/m.exec(rollup)?.[1]

  if (pss !== undefined) {
    return Number(pss)
  }

  const status = await readFile(path.join(folder, 'status'), 'utf8')
  const rss = /^VmRSS:\s+(\d+) kB$/m.exec(status)?.[1]

  return rss === undefined ? undefined : Number(rss)
}

/** When each subject was last mailed. A missing or broken file starts again. */
async function readState(file: string): Promise<Record<string, string | undefined>> {
  try {
    const state: unknown = JSON.parse(await readFile(file, 'utf8'))

    return typeof state === 'object' && state !== null ? (state as Record<string, string>) : {}
  } catch {
    return {}
  }
}
