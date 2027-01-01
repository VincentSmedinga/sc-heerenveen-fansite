/**
 * The list of the command `import:squad-list` (`squad-list.ts`): per season who goes into the
 * squad and who goes out of it. The file is never in the repository: it is `squad-list.json` in
 * the folder of `SQUAD_LIST_FOLDER`, on the host outside `public_html`. The log of the host
 * may be public, so a message about the file gives no name unless it is asked for.
 * Every schema is strict, so a field that isn't listed here makes the file unreadable.
 */
import { playerNameMaxLength, playerPositions } from '@fansite/db/schema'
import { isCountryCode } from '@fansite/shared/countries'
import { parseEnv } from '@fansite/shared/env'
import { nameKey } from '@fansite/shared/player-name'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import * as z from 'zod'

import { describeError } from './text.ts'

/** The name of the file in the folder. */
export const squadListFileName = 'squad-list.json'

/** The version of the file format. A change to the shape of a file raises it. */
export const squadListFileVersion = 1

/** What stops the command before it reads the database. `details` may name a player. */
export class SquadListError extends Error {
  readonly details: readonly string[]

  constructor(message: string, details: readonly string[] = []) {
    super(message)
    this.details = details
  }
}

const envSchema = z.object({
  SQUAD_LIST_FOLDER: z
    .string()
    .refine((folder) => path.isAbsolute(folder), 'must be an absolute path')
    .refine((folder) => !folder.split(path.sep).includes('public_html'), 'must be outside public_html')
    .optional(),
})

const playerName = z
  .string()
  .min(1)
  .max(playerNameMaxLength)
  .refine((value) => value.trim() === value && nameKey(value) !== '', 'is no name')

const season = z
  .string()
  .regex(/^\d{4}\/\d{2}$/u, 'is no season')
  .refine(
    (value) => (Number(value.slice(0, 4)) + 1) % 100 === Number(value.slice(5)),
    'is no season: the second year does not follow the first',
  )

/** Who goes in. Only `new` makes a person we don't know; its line and country are optional. */
const addition = z
  .strictObject({
    country: z.string().refine(isCountryCode, 'is no country code').optional(),
    name: playerName,
    new: z.boolean().optional(),
    position: z.enum(playerPositions).optional(),
  })
  .refine((entry) => entry.new === true || (entry.country === undefined && entry.position === undefined), {
    message: 'has a country or a position, which only a new player has',
  })

export const squadListSchema = z
  .strictObject({
    seasons: z.array(
      z.strictObject({
        add: z.array(addition).default([]),
        remove: z.array(playerName).default([]),
        season,
      }),
    ),
    version: z.literal(squadListFileVersion),
  })
  .refine(({ seasons }) => new Set(seasons.map((one) => one.season)).size === seasons.length, {
    message: 'has a season twice',
    path: ['seasons'],
  })

export type SquadList = z.infer<typeof squadListSchema>

export type SquadListSeason = SquadList['seasons'][number]

/** Reads and checks the list in the folder. */
export async function readSquadList(folder: string): Promise<SquadList> {
  let text: string

  try {
    text = await readFile(path.join(folder, squadListFileName), 'utf8')
  } catch {
    throw new SquadListError(`${squadListFileName} could not be read in the folder of SQUAD_LIST_FOLDER`)
  }

  let json: unknown

  try {
    json = JSON.parse(text)
  } catch (error) {
    // The message of `JSON.parse` quotes the file.
    throw new SquadListError(`${squadListFileName} is not valid JSON`, [describeError(error)])
  }

  const result = squadListSchema.safeParse(json)

  if (!result.success) {
    const { issues } = result.error

    throw new SquadListError(
      `${squadListFileName} has ${issues.length} ${issues.length === 1 ? 'fault' : 'faults'} in its shape`,
      issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`),
    )
  }

  return result.data
}

/** The folder of the list, from `SQUAD_LIST_FOLDER`. A wrong value stops the command. */
export function squadListFolderOf(env: Record<string, string | undefined>): string {
  let folder: string | undefined

  try {
    folder = parseEnv(envSchema, env).SQUAD_LIST_FOLDER
  } catch (error) {
    // The message names the variable and never its value.
    throw new SquadListError(describeError(error))
  }

  if (folder === undefined) {
    throw new SquadListError('SQUAD_LIST_FOLDER is not set')
  }

  return folder
}
