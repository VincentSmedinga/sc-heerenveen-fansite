import { nightlyDumps, readConnection } from '@fansite/db/backup'
import path from 'node:path'

import type { StatusReader } from './reader.ts'

/** The newest nightly dumps in `BACKUP_FOLDER`. It throws when that setting is no folder. */
export function nightlyDumpsOf(env: Record<string, string | undefined>, count: number) {
  const folder = env['BACKUP_FOLDER']

  if (folder === undefined || !path.isAbsolute(folder)) {
    throw new Error('BACKUP_FOLDER is missing or wrong')
  }

  return nightlyDumps(folder, readConnection(env['DATABASE_URL'] ?? '').database, count)
}

export const backupReader: StatusReader = {
  read: async ({ env }) => ({
    dumps: (await nightlyDumpsOf(env, 2)).map(({ bytes, takenAt }) => ({ bytes, takenAt: takenAt.toISOString() })),
  }),
  subject: 'backup',
}
