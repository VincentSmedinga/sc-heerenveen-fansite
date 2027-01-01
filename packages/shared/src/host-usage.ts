// How much memory and storage the account on the host uses. The watch of the host mails about
// it when it gets full (apps/site/src/host-watch.ts, issue 172), and the daily report of the
// importer names it (issue 3031).
import { execFile } from 'node:child_process'
import { readdir, readFile, stat } from 'node:fs/promises'
import path from 'node:path'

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

const runProgram: Run = (command, args) =>
  new Promise((resolve) => {
    // `quota` ends with an error when the account is over its quota, and `du` when it can't
    // read a folder. Both still print what they found.
    execFile(command, args, { maxBuffer: 1024 * 1024, timeout: 5 * 60 * 1000 }, (_error, stdout) => resolve(stdout))
  })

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
