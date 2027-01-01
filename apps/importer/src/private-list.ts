/**
 * What the lists of the commands `import:squad-list` and `import:staff-list` share. Such a
 * file is never in the repository: it is in a folder of its own, on the host outside
 * `public_html`. The log of the host may be public, so a message about the file gives no name
 * unless it is asked for.
 */
import { parseEnv } from '@fansite/shared/env'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import * as z from 'zod'

import { describeError } from './text.ts'

/** What stops a command before it reads the database. `details` may name a person. */
export class PrivateListError extends Error {
  readonly details: readonly string[]

  constructor(message: string, details: readonly string[] = []) {
    super(message)
    this.details = details
  }
}

/** A season, such as `1995/96`. */
export const seasonName = z
  .string()
  .regex(/^\d{4}\/\d{2}$/u, 'is no season')
  .refine(
    (value) => (Number(value.slice(0, 4)) + 1) % 100 === Number(value.slice(5)),
    'is no season: the second year does not follow the first',
  )

/** The folder of a list, from the variable. A wrong value stops the command. */
export function listFolderOf(variable: string, env: Record<string, string | undefined>): string {
  const schema = z.object({
    [variable]: z
      .string()
      .refine((folder) => path.isAbsolute(folder), 'must be an absolute path')
      .refine((folder) => !folder.split(path.sep).includes('public_html'), 'must be outside public_html')
      .optional(),
  })
  let folder: string | undefined

  try {
    folder = parseEnv(schema, env)[variable]
  } catch (error) {
    // The message names the variable and never its value.
    throw new PrivateListError(describeError(error))
  }

  if (folder === undefined) {
    throw new PrivateListError(`${variable} is not set`)
  }

  return folder
}

/** Reads the file with this name in the folder and checks its shape. */
export async function readListFile<Schema extends z.ZodType>(
  folder: string,
  fileName: string,
  variable: string,
  schema: Schema,
): Promise<z.infer<Schema>> {
  let text: string

  try {
    text = await readFile(path.join(folder, fileName), 'utf8')
  } catch {
    throw new PrivateListError(`${fileName} could not be read in the folder of ${variable}`)
  }

  let json: unknown

  try {
    json = JSON.parse(text)
  } catch (error) {
    // The message of `JSON.parse` quotes the file.
    throw new PrivateListError(`${fileName} is not valid JSON`, [describeError(error)])
  }

  const result = schema.safeParse(json)

  if (!result.success) {
    const { issues } = result.error

    throw new PrivateListError(
      `${fileName} has ${issues.length} ${issues.length === 1 ? 'fault' : 'faults'} in its shape`,
      issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`),
    )
  }

  return result.data
}
