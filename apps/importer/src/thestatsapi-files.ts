// Reads the files of TheStatsAPI from a folder outside the repository (#2174, #2338): a list of
// the matches of each season and three files per match. The schemas name only the fields the
// step uses, since the API gives many more. The files are never in the repository: the terms of
// TheStatsAPI forbid republishing its data in bulk.
import { readdir, readFile } from 'node:fs/promises'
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
      score: z.object({
        after_extra_time: z.object({ away: z.int().min(0), home: z.int().min(0) }).nullish(),
        away: z.int().min(0),
        home: z.int().min(0),
      }),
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

const sidesOfFigure = z.object({ all: z.object({ away: z.unknown(), home: z.unknown() }).nullish() })

const matchStatistics = z.object({
  data: z.object({
    attack: z.object({ offsides: sidesOfFigure.nullish() }).nullish(),
    overview: z
      .object({
        ball_possession: sidesOfFigure.nullish(),
        big_chances: sidesOfFigure.nullish(),
        corner_kicks: sidesOfFigure.nullish(),
        expected_goals: sidesOfFigure.nullish(),
        fouls: sidesOfFigure.nullish(),
        shots_on_target: sidesOfFigure.nullish(),
        total_shots: sidesOfFigure.nullish(),
      })
      .nullish(),
  }),
})

/**
 * The lists of a folder: `matches-<season>.json` and `cup-matches-<season>.json`, with the
 * season as `2020-21`. A season has the league and its play-offs in the first and the cup in
 * the second.
 */
const listFile = /^(?:cup-)?matches-(\d{4})-(\d{2})\.json$/u

/** The season of a list, as `matches.season` has it: `2020/21`. */
function seasonOfList(file: string): string {
  const [, from, to] = listFile.exec(file)!

  return `${from}/${to}`
}

/**
 * The season from which the step creates a player of ours that the squad does not have, and
 * from which it orders the starters by the reports of the editors. Before it the squads of
 * Wikipedia are not complete and the editors made no reports (#2338).
 */
export const statsApiEditorsSeason = '2025/26'

export type StatsApiData = {
  /** The files of each match that has all three, by the id of the match. */
  files: ReadonlyMap<string, StatsApiMatchFiles>
  matches: StatsApiListMatch[]
}
export type StatsApiEvent = z.output<typeof timeline>['data']['events'][number]
/** A match of a list, with the season of the list it is in. */
export type StatsApiListMatch = z.output<typeof matchList>['data'][number] & { season: string }
/** The three files of a match. */
export type StatsApiMatchFiles = {
  events: StatsApiEvent[]
  lineups: z.output<typeof lineups>['data']
  stats: StatsApiPlayerStats[]
}

/** The statistics of a match; the numbers of `all` are not checked yet. */
export type StatsApiMatchStatistics = z.output<typeof matchStatistics>['data']

export type StatsApiPlayerStats = z.output<typeof playerStats>['data'][number]

export type StatsApiTeamSheet = z.output<typeof teamSheet>

/**
 * Reads the lists of every season in the folder and the files of every match in them. A file
 * that does not fit its schema is an error that names the file, and so is a folder without a
 * list.
 */
export async function readStatsApiData(folder: string): Promise<StatsApiData> {
  const matches = await readStatsApiLists(folder)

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

/** The matches of every list in the folder. A folder without a list is an error. */
export async function readStatsApiLists(folder: string): Promise<StatsApiListMatch[]> {
  const matches: StatsApiListMatch[] = []

  let names: string[]

  try {
    names = (await readdir(folder)).filter((file) => listFile.test(file)).toSorted()
  } catch (error) {
    throw new Error(`The folder can't be read: ${(error as Error).message}`, { cause: error })
  }

  if (names.length === 0) {
    throw new Error('There is no list of matches in the folder')
  }

  for (const file of names) {
    const list = await readJson(folder, file, matchList)

    if (list === undefined) {
      throw new Error(`${file} is not in the folder`)
    }

    matches.push(...list.data.map((match) => ({ ...match, season: seasonOfList(file) })))
  }

  return matches
}

/**
 * The statistics of a match: the file `<id>-stats.json`, or undefined when the service has
 * none. A number is left as it is, so the step can tell a number that is missing or `null`
 * from one that is wrong (#2344).
 */
export async function readStatsApiMatchStatistics(
  folder: string,
  id: string,
): Promise<StatsApiMatchStatistics | undefined> {
  return (await readJson(folder, `${id}-stats.json`, matchStatistics))?.data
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
