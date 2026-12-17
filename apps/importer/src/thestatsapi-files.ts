// Reads the files of TheStatsAPI from a folder outside the repository (#2174): two lists of
// the matches of 2025/26 and three files per match. The schemas name only the fields the step
// uses, since the API gives many more. The files are never in the repository: the terms of
// TheStatsAPI forbid republishing its data in bulk.
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import * as z from 'zod'

/** An id of TheStatsAPI. It goes into a file name, so it may not hold a path. */
const matchId = z.string().regex(/^[\w-]+$/u)

const name = z.string().trim().min(1).max(100)

const matchList = z.object({
  data: z.array(
    z.object({
      away_team: z.object({ name }),
      home_team: z.object({ name }),
      id: matchId,
      score: z.object({ away: z.int().min(0), home: z.int().min(0) }),
      utc_date: z.iso.datetime(),
    }),
  ),
})

const timeline = z.object({
  data: z.object({
    events: z.array(
      z.object({
        extra_time: z.int().min(0).nullish(),
        minute: z.int().min(0),
        player: z.object({ id: z.string() }).nullish(),
        team: z.object({ id: z.string() }).nullish(),
        type: z.string(),
      }),
    ),
  }),
})

const playerStats = z.object({
  data: z.array(
    z.object({
      general: z.object({ player_subbed_off: z.string().nullish(), player_subbed_on: z.string().nullish() }).nullish(),
      passing: z.object({ assists: z.int().min(0).nullish() }).nullish(),
      player_id: z.string(),
      position: z.string().nullish(),
    }),
  ),
})

const teamPlayers = z.array(z.object({ id: z.string(), name }))

const teamSheet = z.object({
  formation: z.string().nullish(),
  id: z.string(),
  starting_xi: teamPlayers,
  substitutes: teamPlayers,
})

const lineups = z.object({ data: z.object({ away: teamSheet, home: teamSheet }) })

/** The names of the two lists: the league with its play-offs, and the cup. */
export const matchListFiles = ['matches-2025-26.json', 'cup-matches-2025-26.json'] as const

/** The season the files are of. TheStatsAPI is a source for this one season only. */
export const statsApiSeason = '2025/26'

export type StatsApiData = {
  /** The files of each match that has all three, by the id of the match. */
  files: ReadonlyMap<string, StatsApiMatchFiles>
  matches: StatsApiListMatch[]
}
export type StatsApiEvent = z.output<typeof timeline>['data']['events'][number]
export type StatsApiListMatch = z.output<typeof matchList>['data'][number]
/** The three files of a match. */
export type StatsApiMatchFiles = {
  events: StatsApiEvent[]
  lineups: z.output<typeof lineups>['data']
  stats: StatsApiPlayerStats[]
}

export type StatsApiPlayerStats = z.output<typeof playerStats>['data'][number]

export type StatsApiTeamSheet = z.output<typeof teamSheet>

/**
 * Reads the two lists and the files of every match in them. A file that does not fit its
 * schema, and a list that isn't there, are an error that names the file.
 */
export async function readStatsApiData(folder: string): Promise<StatsApiData> {
  const matches: StatsApiListMatch[] = []

  for (const file of matchListFiles) {
    const list = await readJson(folder, file, matchList)

    if (list === undefined) {
      throw new Error(`${file} is not in the folder`)
    }

    matches.push(...list.data)
  }

  const files = new Map<string, StatsApiMatchFiles>()

  for (const { id } of matches) {
    const events = await readJson(folder, `${id}-timeline.json`, timeline)
    const stats = await readJson(folder, `${id}-player-stats.json`, playerStats)
    const sheets = await readJson(folder, `${id}-lineups.json`, lineups)

    if (events !== undefined && stats !== undefined && sheets !== undefined) {
      files.set(id, { events: events.data.events, lineups: sheets.data, stats: stats.data })
    }
  }

  return { files, matches }
}

/** Reads and checks a file, or gives undefined when it isn't there. Errors name the file. */
async function readJson<Schema extends z.ZodType>(
  folder: string,
  file: string,
  schema: Schema,
): Promise<undefined | z.output<Schema>> {
  let text: string

  try {
    text = await readFile(path.join(folder, file), 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return undefined
    }

    throw new Error(`${file} can't be read: ${(error as Error).message}`, { cause: error })
  }

  let json: unknown

  try {
    json = JSON.parse(text)
  } catch {
    throw new Error(`${file} is not JSON`)
  }

  const result = schema.safeParse(json)

  if (!result.success) {
    const issue = result.error.issues[0]

    throw new Error(`${file} does not fit: ${issue?.path.join('.') ?? ''}: ${issue?.message ?? ''}`)
  }

  return result.data
}
