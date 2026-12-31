import {
  competitions,
  matchCardKinds,
  matchGoalPlayerMaxLength,
  matchLimits,
  playerNameMaxLength,
  playerPositions,
} from '@fansite/db/schema'
import { isCountryCode } from '@fansite/shared/countries'
import { parseEnv } from '@fansite/shared/env'
import { formationProblem } from '@fansite/shared/match-record'
import { existsSync } from 'node:fs'
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import * as z from 'zod'

import { chosenName } from './old-site-names.ts'
import { describeError } from './text.ts'

/**
 * The files of the centenary book "100 jaar vv & sc Heerenveen" (2020), one for each season,
 * and the function that reads and checks them. The step `jubileumboek` of `import:old-site`
 * writes them (`centenary-book.ts`). The files are never in the repository: they are in the
 * folder of `CENTENARY_BOOK_FOLDER`, so no check of CI sees them, and the import checks them
 * itself. The log of the import on the host is public, so by default a message gives counts
 * only, and names a match or a player only with `--book-details`.
 *
 * A file holds facts only, in a form of our own, and no text of the book: for each match the
 * competition, the round outside the two leagues, the opponent, home or away, the day, the
 * result, the referee and the spectators, our line-up by line in the order of the book (from
 * right to left), the substitutions, the cards and the goals of both teams. A player of ours
 * has the name he has in `players` of that season, which is the spelling of Wikipedia, or the
 * name of one person we know (`centenary-book-players.ts`). A player we don't know at all is in
 * `newPlayers`. Every schema is strict, so a field that isn't listed here makes a file
 * unreadable.
 */

/** The version of the file format. A change to the shape of a file raises it. */
export const centenaryBookFileVersion = 1

/** Where the files are. Empty switches the step off. */
const envSchema = z.object({
  CENTENARY_BOOK_FOLDER: z
    .string()
    .refine((folder) => path.isAbsolute(folder), 'must be an absolute path')
    .refine((folder) => !folder.split(path.sep).includes('public_html'), 'must be outside public_html')
    .optional(),
})

/** What a message without names ends with. */
const detailsHint = 'Run it with --book-details on your own computer or over SSH to see which.'

/** The two leagues. A match of another competition has a round and may have extra time. */
const leagues: ReadonlySet<string> = new Set(['Eerste divisie', 'Eredivisie'])

/** The number of players a team starts with, the goalkeeper included. */
export const startersOfATeam = 11

const count = z.number().int().min(0)

/** A minute on the clock, without added time: the book gives none. */
const minute = z.number().int().min(1).max(120)

/** A text without spaces at the start or the end. */
const text = (max: number) =>
  z
    .string()
    .min(1)
    .max(max)
    .refine((value) => value.trim() === value, 'has spaces at the start or the end')

/** A player of ours, as he is called in `players` of the season or, when not there, by us. */
const ourPlayer = text(playerNameMaxLength)

const score = z.strictObject({ against: count, for: count })

/** A player of ours we don't know yet. Only a name in this list makes a new person. */
const newPlayer = z.strictObject({
  country: z.string().refine(isCountryCode, 'is no country code').optional(),
  name: ourPlayer,
  position: z.enum(playerPositions).optional(),
})

export const centenaryBookMatchSchema = z
  .strictObject({
    attendance: z.number().int().min(1).max(matchLimits.attendance).nullable(),
    /** The cards of our players. The book gives no minute. */
    cards: z.array(z.strictObject({ kind: z.enum(matchCardKinds), player: ourPlayer })),
    competition: z.enum(competitions),
    date: z.iso.date(),
    /**
     * The goals of both teams in the order of the book. `ours` is the team that gets the goal,
     * so an own goal has the team that benefits, and its scorer is a player of the other team.
     */
    goals: z.array(
      z.strictObject({
        minute: minute.nullable(),
        ours: z.boolean(),
        ownGoal: z.boolean(),
        penalty: z.boolean(),
        player: text(matchGoalPlayerMaxLength),
      }),
    ),
    home: z.boolean(),
    /** Our line-up by line, each line in the order of the book: from right to left. */
    lineup: z.strictObject({
      defenders: z.array(ourPlayer),
      forwards: z.array(ourPlayer),
      goalkeeper: ourPlayer,
      midfielders: z.array(ourPlayer),
    }),
    opponent: text(matchLimits.opponent),
    referee: text(matchLimits.referee).nullable(),
    /** The score at the end, ours first, and whether there was extra time and a shoot-out. */
    result: z.strictObject({
      against: count,
      extraTime: z.boolean(),
      for: count,
      penalties: score.nullable(),
    }),
    /**
     * The round outside the two leagues, as `Tweede ronde`; empty in a league, where the date
     * decides.
     */
    round: text(matchLimits.round).nullable(),
    /** Our substitutions; the book may not know the minute. */
    substitutions: z.array(z.strictObject({ in: ourPlayer, minute: minute.nullable(), out: ourPlayer })),
  })
  .superRefine((match, context) => {
    const league = leagues.has(match.competition)

    if (league !== (match.round === null)) {
      context.addIssue({
        code: 'custom',
        message: league ? 'a league match has no round' : 'a match outside the leagues needs its round',
        path: ['round'],
      })
    }
    if (match.result.extraTime && league) {
      context.addIssue({ code: 'custom', message: 'a league match has no extra time', path: ['result', 'extraTime'] })
    }
    if (match.result.penalties !== null && (!match.result.extraTime || match.result.for !== match.result.against)) {
      context.addIssue({
        code: 'custom',
        message: 'a shoot-out comes only after extra time with a level score',
        path: ['result', 'penalties'],
      })
    }
    for (const [index, goal] of match.goals.entries()) {
      if (goal.ownGoal && goal.penalty) {
        context.addIssue({ code: 'custom', message: 'an own goal is no penalty', path: ['goals', index] })
      }
    }
  })

export const centenaryBookFileSchema = z.strictObject({
  matches: z.array(centenaryBookMatchSchema),
  newPlayers: z.array(newPlayer).optional(),
  // The book has the seasons 1990/91 to 2019/20: a later one would write over newer sources.
  season: z
    .string()
    .regex(/^\d{4}\/\d{2}$/)
    .refine((season) => season >= '1990/91' && season < '2020/21', 'the book has the seasons 1990/91 to 2019/20'),
  version: z.literal(centenaryBookFileVersion),
})

export type CentenaryBookMatch = z.output<typeof centenaryBookMatchSchema>
export type CentenaryBookSeason = z.output<typeof centenaryBookFileSchema>

/** The name of the file of a season: `1990-91.json` for `1990/91`. */
export const centenaryBookFileName = (season: string) => `${season.replace('/', '-')}.json`

/**
 * A fault in the files of the book or in what they say of the database. The message names the
 * matches and the players; `summary` says the same with counts only, for a public log. Without
 * a summary the message names nothing of the book.
 */
export class CentenaryBookError extends Error {
  readonly summary: string

  constructor(summary: string, details = summary) {
    super(details)
    this.summary = summary
  }
}

/** Our starters in the order of the book: the goalkeeper, then the lines. */
export const startersOf = (match: Pick<CentenaryBookMatch, 'lineup'>) => [
  match.lineup.goalkeeper,
  ...match.lineup.defenders,
  ...match.lineup.midfielders,
  ...match.lineup.forwards,
]

/**
 * The formation from the number of players in each line, such as `4-4-2`, without an empty
 * line.
 */
export const formationOf = (match: Pick<CentenaryBookMatch, 'lineup'>) =>
  [match.lineup.defenders, match.lineup.midfielders, match.lineup.forwards]
    .map((line) => line.length)
    .filter((length) => length > 0)
    .join('-')

/**
 * Whether a goal was scored by one of our players: his own goal for us, or an own goal against
 * us.
 */
export const scoredByUs = (goal: Pick<CentenaryBookMatch['goals'][number], 'ours' | 'ownGoal'>) =>
  goal.ours !== goal.ownGoal

/** The folder of `CENTENARY_BOOK_FOLDER`, or undefined when the variable is not set. */
export function centenaryBookFolderOf(env: Record<string, string | undefined>): string | undefined {
  try {
    return parseEnv(envSchema, env).CENTENARY_BOOK_FOLDER
  } catch (error) {
    // The message names the variable and never its value.
    throw new CentenaryBookError(describeError(error))
  }
}

/**
 * What doesn't add up in a season of the book, as lines that name the match: each match has
 * eleven starters, whose lines make a formation of ten field players; no player is twice in a
 * line-up; the goals add up to the result; and a substitution takes off a player who is on the
 * pitch at that moment and brings on one who hasn't played yet. The substitutions count in the
 * order of the file. A name of `newPlayers` is there once and is in a match of the file. An
 * empty list means the season is fine.
 */
export function centenaryBookProblems(season: CentenaryBookSeason): string[] {
  const problems: string[] = []
  const used = new Set(season.matches.flatMap(ourNamesOf))
  const listed = new Set<string>()

  for (const { name } of season.newPlayers ?? []) {
    if (listed.has(name)) {
      problems.push(`${season.season}: ${name} is twice in newPlayers`)
    } else if (!used.has(name)) {
      problems.push(`${season.season}: ${name} is in newPlayers, but in no match of the file`)
    }
    listed.add(name)
  }

  for (const match of season.matches) {
    const label = `${season.season} ${match.date} ${match.competition} ${match.opponent}`
    const starters = startersOf(match)
    const goalsFor = match.goals.filter((goal) => goal.ours).length
    const goalsAgainst = match.goals.length - goalsFor
    const formation = formationOf(match)

    if (starters.length !== startersOfATeam) {
      problems.push(`${label}: ${starters.length} starters, not ${startersOfATeam}`)
    }
    if (formation === '' || formationProblem(formation) !== undefined) {
      problems.push(`${label}: the lines make no formation of ten field players: ${formation}`)
    }
    if (new Set(starters).size !== starters.length) {
      problems.push(`${label}: a player is twice in the line-up`)
    }
    if (goalsFor !== match.result.for || goalsAgainst !== match.result.against) {
      problems.push(
        `${label}: the goals make ${goalsFor}-${goalsAgainst}, the result is ${match.result.for}-${match.result.against}`,
      )
    }

    const onPitch = new Set(starters)
    const played = new Set(starters)

    for (const substitution of match.substitutions) {
      if (!onPitch.has(substitution.out)) {
        problems.push(`${label}: ${substitution.out} goes off, but is not on the pitch then`)
      }
      if (played.has(substitution.in)) {
        problems.push(`${label}: ${substitution.in} comes on, but has played already`)
      }
      onPitch.delete(substitution.out)
      onPitch.add(substitution.in)
      played.add(substitution.in)
    }
  }

  return problems
}

/**
 * The seasons that have a file in the folder, by the name of the file only (`1990/91` for
 * `1990-91.json`), so also when the file can't be used. A folder that isn't there has none.
 */
export async function centenaryBookSeasonsIn(folder: string): Promise<string[]> {
  if (!existsSync(folder)) {
    return []
  }

  return (await readdir(folder))
    .filter((name) => /^\d{4}-\d{2}\.json$/u.test(name))
    .map((name) => name.slice(0, 7).replace('-', '/'))
    .toSorted()
}

/**
 * A failure as the log may say it: in full with `details`, and else with counts only. A fault
 * nobody foresaw could name a match, so without `details` its text stays out of the log.
 */
export function describeCentenaryBookError(error: unknown, details: boolean): string {
  const text = describeError(error)

  if (details) {
    return text
  }
  if (error instanceof CentenaryBookError) {
    return error.summary === error.message ? error.message : `${error.summary} ${detailsHint}`
  }

  return text.startsWith('database error ') ? text : `An unexpected error. ${detailsHint}`
}

/**
 * The names of our players a match uses: the line-up, the substitutions, the cards and our
 * scorers.
 */
export function ourNamesOf(match: CentenaryBookMatch): string[] {
  return [
    ...startersOf(match),
    ...match.substitutions.flatMap((one) => [one.in, one.out]),
    ...match.cards.map((card) => card.player),
    ...match.goals.filter((goal) => scoredByUs(goal)).map((goal) => goal.player),
  ]
}

/**
 * Parses the text of one file. It throws when the text isn't JSON, has another version or has a
 * field or value outside the format; the message names the file.
 */
export function parseCentenaryBookFile(content: string, name = 'file'): CentenaryBookSeason {
  let json: unknown

  try {
    json = JSON.parse(content)
  } catch {
    throw new CentenaryBookError(`${name} is not JSON.`)
  }

  const result = centenaryBookFileSchema.safeParse(json)

  if (!result.success) {
    const problems = result.error.issues.slice(0, 5).map((issue) => `${issue.path.join('.')}: ${issue.message}`)

    const what = `${name} does not match the format of the files of the centenary book`

    throw new CentenaryBookError(
      `${what} (${result.error.issues.length} problems).`,
      `${what}:\n- ${problems.join('\n- ')}`,
    )
  }

  return result.data
}

/**
 * Reads and checks every file of the folder, the oldest season first. A folder that isn't there
 * has no files. It refuses a file that doesn't fit the format, whose name is not that of its
 * season (`1990-91.json` for `1990/91`), or that doesn't add up (`centenaryBookProblems`).
 */
export async function readCentenaryBook(folder: string): Promise<CentenaryBookSeason[]> {
  if (!existsSync(folder)) {
    return []
  }

  const names = (await readdir(folder)).filter((name) => name.endsWith('.json')).sort()
  const seasons: CentenaryBookSeason[] = []

  for (const name of names) {
    const season = withRenamedPlayers(parseCentenaryBookFile(await readFile(path.join(folder, name), 'utf8'), name))

    if (centenaryBookFileName(season.season) !== name) {
      throw new CentenaryBookError(
        `${name} holds the season ${season.season}, so its name must be ${centenaryBookFileName(season.season)}.`,
      )
    }

    const problems = centenaryBookProblems(season)

    if (problems.length > 0) {
      throw new CentenaryBookError(
        `${name} does not add up (${problems.length} problems).`,
        `${name} does not add up:\n- ${problems.join('\n- ')}`,
      )
    }
    seasons.push(season)
  }

  return seasons
}

/**
 * The seasons of the files in the folder of `CENTENARY_BOOK_FOLDER`, or undefined when the
 * variable is not set.
 */
export async function readCentenaryBookOf(
  env: Record<string, string | undefined>,
): Promise<CentenaryBookSeason[] | undefined> {
  const folder = centenaryBookFolderOf(env)

  return folder === undefined ? undefined : readCentenaryBook(folder)
}

/** A season with every player the owner renamed in his new spelling (`renamedPlayers`). */
function withRenamedPlayers(season: CentenaryBookSeason): CentenaryBookSeason {
  return {
    ...season,
    matches: season.matches.map((match) => ({
      ...match,
      cards: match.cards.map((card) => ({ ...card, player: chosenName(card.player) })),
      goals: match.goals.map((goal) => ({ ...goal, player: chosenName(goal.player) })),
      lineup: {
        defenders: match.lineup.defenders.map(chosenName),
        forwards: match.lineup.forwards.map(chosenName),
        goalkeeper: chosenName(match.lineup.goalkeeper),
        midfielders: match.lineup.midfielders.map(chosenName),
      },
      substitutions: match.substitutions.map((one) => ({ ...one, in: chosenName(one.in), out: chosenName(one.out) })),
    })),
    ...(season.newPlayers === undefined
      ? {}
      : { newPlayers: season.newPlayers.map((one) => ({ ...one, name: chosenName(one.name) })) }),
  }
}
