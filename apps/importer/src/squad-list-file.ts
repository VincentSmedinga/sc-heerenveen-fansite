/**
 * The list of the command `import:squad-list` (`squad-list.ts`): per season who goes into the
 * squad and who goes out of it. The file is never in the repository: it is `squad-list.json` in
 * the folder of `SQUAD_LIST_FOLDER` (see `private-list.ts`).
 * Every schema is strict, so a field that isn't listed here makes the file unreadable.
 */
import { playerNameMaxLength, playerPositions } from '@fansite/db/schema'
import { isCountryCode } from '@fansite/shared/countries'
import { nameKey } from '@fansite/shared/player-name'
import * as z from 'zod'

import { listFolderOf, readListFile, seasonName } from './private-list.ts'

/** The name of the file in the folder. */
export const squadListFileName = 'squad-list.json'

/** The version of the file format. A change to the shape of a file raises it. */
export const squadListFileVersion = 1

const playerName = z
  .string()
  .min(1)
  .max(playerNameMaxLength)
  .refine((value) => value.trim() === value && nameKey(value) !== '', 'is no name')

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
        season: seasonName,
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
export const readSquadList = (folder: string): Promise<SquadList> =>
  readListFile(folder, squadListFileName, 'SQUAD_LIST_FOLDER', squadListSchema)

/** The folder of the list, from `SQUAD_LIST_FOLDER`. A wrong value stops the command. */
export const squadListFolderOf = (env: Record<string, string | undefined>): string =>
  listFolderOf('SQUAD_LIST_FOLDER', env)
