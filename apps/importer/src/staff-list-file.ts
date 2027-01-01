/**
 * The list of the command `import:staff-list` (`staff-list.ts`): the functions of the staff in
 * the order the site shows them, and per season who had which. The file is never in the
 * repository: it is `staff-list.json` in the folder of `STAFF_LIST_FOLDER` (see
 * `private-list.ts`). Every schema is strict, so a field that isn't listed here makes the file
 * unreadable.
 */
import { seasonStaffLimits } from '@fansite/db/schema'
import { nameKey } from '@fansite/shared/player-name'
import * as z from 'zod'

import { listFolderOf, readListFile, seasonName } from './private-list.ts'

/** The name of the file in the folder. */
export const staffListFileName = 'staff-list.json'

/** The version of the file format. A change to the shape of a file raises it. */
export const staffListFileVersion = 1

/** The function the command does not store: a head coach comes from the periods in `staff`. */
export const headCoachFunction = 'hoofdtrainer'

const text = (longest: number, message: string) =>
  z
    .string()
    .min(1)
    .max(longest)
    .refine((value) => value.trim() === value && nameKey(value) !== '', message)

const functionName = text(seasonStaffLimits.function, 'is no function')

const staffFunction = z.strictObject({ plural: functionName, singular: functionName })

const member = z.strictObject({ function: functionName, name: text(seasonStaffLimits.name, 'is no name') })

export const staffListSchema = z
  .strictObject({
    functions: z.array(staffFunction),
    seasons: z.array(z.strictObject({ season: seasonName, staff: z.array(member) })),
    version: z.literal(staffListFileVersion),
  })
  .superRefine(({ functions, seasons }, context) => {
    const fault = (message: string, path: (number | string)[]) => context.addIssue({ code: 'custom', message, path })
    // The head coach needs no line in `functions`, and may have one.
    const known = new Set([headCoachFunction])
    const singulars = new Set<string>()

    functions.forEach(({ singular }, index) => {
      const key = nameKey(singular)

      if (singulars.has(key)) {
        fault('is a function twice', ['functions', index, 'singular'])
      }
      singulars.add(key)
      known.add(key)
    })

    if (new Set(seasons.map((one) => one.season)).size !== seasons.length) {
      fault('has a season twice', ['seasons'])
    }

    seasons.forEach(({ staff }, season) => {
      const seen = new Set<string>()

      staff.forEach((entry, index) => {
        const key = nameKey(entry.function)
        const both = `${key}|${nameKey(entry.name)}`

        if (!known.has(key)) {
          fault('is no function of the list', ['seasons', season, 'staff', index, 'function'])
        }
        if (seen.has(both)) {
          fault('has the same name in the same function twice', ['seasons', season, 'staff', index])
        }
        seen.add(both)
      })
    })
  })

export type StaffList = z.infer<typeof staffListSchema>

/** Reads and checks the list in the folder. */
export const readStaffList = (folder: string): Promise<StaffList> =>
  readListFile(folder, staffListFileName, 'STAFF_LIST_FOLDER', staffListSchema)

/** The folder of the list, from `STAFF_LIST_FOLDER`. A wrong value stops the command. */
export const staffListFolderOf = (env: Record<string, string | undefined>): string =>
  listFolderOf('STAFF_LIST_FOLDER', env)
