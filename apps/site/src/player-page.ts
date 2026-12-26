import type { Database } from '@fansite/db/client'
import type { Person, PlayerPosition } from '@fansite/db/schema'

import {
  findPlayerBySlug,
  playerAssistSlugs,
  playerCardSlugs,
  playerCleanSheetSlugs,
  playerGoalSlugs,
  playerRatingSlugs,
  playerSlugs,
} from '@fansite/db/person-slugs'
import { players, wikidataItems } from '@fansite/db/schema'
import { seasonOf } from '@fansite/db/season'
import { tookPart } from '@fansite/db/took-part'
import { capitaliseName } from '@fansite/shared/player-name'
import { and, asc, desc, eq } from 'drizzle-orm'
import { cache } from 'react'

import { getDatabase } from './database'
import { reasonOf } from './errors'
import { playerCache } from './player-cache'
import { entryOfPerson } from './player-entries'
import { type PlayerFixedFacts, playerFixedFacts } from './player-fixed-facts'
import { introductionOfPerson, type PlayerIntroduction } from './player-introductions'
import { type NameParts, personNameParts, splitPersonName } from './player-name'
import { lastMatchesShown, minimumMatches, minimumRatings } from './player-ratings'

/**
 * What the page of a player (`/spelers/<naam>`, #1079) shows. The later blocks of the page
 * (#1082 to #1086) add their own data next to this; the head and the credit read only this.
 */
export type PlayerPage = {
  /**
   * His age in whole years, worked out from the full date of birth, which never leaves this
   * module. `undefined` when we do not have the full date (only the year or the month).
   */
  age: number | undefined
  /** The place of birth, as Wikidata names it. */
  birthPlace: string | undefined
  /** The year of birth. The full date is a personal datum and never leaves this module. */
  birthYear: string | undefined
  /**
   * Whether he was born more than a hundred years ago and has no date of death: the line then
   * says only "geboren in 1920", with no place and no age (#1147).
   */
  bornLongAgo: boolean
  /** The country as a code of two letters (`NL`). */
  country: string | undefined
  /**
   * The year of death, from Wikidata or the editors (#1147). Never the full date. With it the
   * line shows "Herten, 1950–2020" and no age, and without a year of birth "overleden in 2020",
   * with a place of birth "geboren in Herten, overleden in 2020".
   */
  deathYear: string | undefined
  /** Whether the editors set his name, line, country or year of death themselves. */
  edited: boolean
  /** The fixed football facts about him (#2444), of his slug of now or of an older one. */
  fixedFacts?: PlayerFixedFacts
  /** Whether he is in the squad of the current season (#2444). */
  inSquadNow?: boolean
  /** His introduction (#2434), of his slug of now or of an older one. */
  introduction?: PlayerIntroduction
  /** The line, as `playerPositions` names it. */
  line: PlayerPosition | undefined
  /** The whole name, for the title and the description. */
  name: string
  /** The name in the two parts `PlayerName` shows. */
  nameParts: NameParts
  /** The id of the person, for the blocks that read more about him. */
  personId: number
  /** When the importer last read his article and Wikidata, or undefined when it has not. */
  readAt: Date | undefined
  /** His seasons with us, the oldest first, such as `2004/05`. */
  seasons: string[]
  /** His slug of now: the page is `/spelers/<slug>`. */
  slug: string
  /** His article on Wikipedia, or undefined for a player of the editors without one. */
  wikipedia: undefined | { language: 'en' | 'nl'; title: string }
}

/** What `loadPlayerPage` found for an address. */
export type PlayerPageLoad =
  | { kind: 'error'; reason: string }
  | { kind: 'found'; page: PlayerPage }
  | { kind: 'moved'; slug: string }
  | { kind: 'unknown' }

/** The last season of the archive of the old fansite: older data comes from there. */
export const lastArchiveSeason = '2006/07'

/**
 * Reads the page of a player at the slug of an address: `moved` for an old slug, which leads to
 * the slug of now, and `unknown` for a slug of no person with a row in `players`. It throws
 * when the database fails. `db` is for the commands of the introductions, which have their own
 * connection.
 */
export async function findPlayerPage(
  slug: string,
  db: Database = getDatabase().db,
): Promise<Exclude<PlayerPageLoad, { kind: 'error' }>> {
  const found = await findPlayerBySlug(db, slug)

  if (found === undefined) {
    return { kind: 'unknown' }
  }
  if (found.slug !== slug) {
    return { kind: 'moved', slug: found.slug }
  }

  const { person } = found
  const rows = await db
    .select({ inSquad: players.inSquad, season: players.season, sourceName: players.sourceName })
    .from(players)
    .where(and(eq(players.personId, person.id), tookPart()))
    .orderBy(desc(players.season), asc(players.id))
  const [place] =
    person.birthPlaceId === null
      ? []
      : await db
          .select({ label: wikidataItems.label })
          .from(wikidataItems)
          .where(eq(wikidataItems.id, person.birthPlaceId))

  const page = playerPageOf(person, rows, place?.label)
  const introduction = await introductionOfPerson(db, person.id, page.slug)
  const fixedFacts = await entryOfPerson(db, person.id, page.slug, playerFixedFacts)

  return {
    kind: 'found',
    page: {
      ...page,
      ...(fixedFacts === undefined ? {} : { fixedFacts }),
      ...(introduction === undefined ? {} : { introduction }),
    },
  }
}

/** Only a player who exists is kept: a visitor can make up any address. */
const keptPlayerPage = playerCache(
  (slug) => findPlayerPage(slug),
  (loaded) => loaded.kind === 'found',
)

/** A failed reading as `error`, for the two loaders below. */
async function loadOrError(load: () => Promise<PlayerPageLoad>): Promise<PlayerPageLoad> {
  try {
    return await load()
  } catch (error) {
    return { kind: 'error', reason: reasonOf(error) }
  }
}

/**
 * The page of a player for the pages of `/spelers`: a player who was found is kept in memory
 * for a while (`player-cache.ts`). `cache` makes the page and its metadata share one reading
 * per request.
 */
export const loadPlayerPage = cache((slug: string) => loadOrError(() => keptPlayerPage(slug)))

/** The same, read from the database every time, for Fans. */
export const readPlayerPage = cache((slug: string) => loadOrError(() => findPlayerPage(slug)))

/** The same for the pages of assists, cards and clean sheets (#2526). */
export async function getPlayerAssistSlugs(): Promise<string[]> {
  return playerAssistSlugs(getDatabase().db)
}

export async function getPlayerCardSlugs(): Promise<string[]> {
  return playerCardSlugs(getDatabase().db)
}

export async function getPlayerCleanSheetSlugs(): Promise<string[]> {
  return playerCleanSheetSlugs(getDatabase().db)
}

/** The slugs of now of every player with a page of goals (#2525), for the sitemap. */
export async function getPlayerGoalSlugs(): Promise<string[]> {
  return playerGoalSlugs(getDatabase().db)
}

export async function getPlayerRatingSlugs(): Promise<string[]> {
  return playerRatingSlugs(getDatabase().db, { lastMatchesShown, minimumMatches, minimumRatings })
}

/** The slugs of now of every player with a page, for the sitemap. */
export async function getPlayerSlugs(): Promise<string[]> {
  return playerSlugs(getDatabase().db)
}

export { playerAddress } from './player-address'

/** The season after a season: `2003/04` after `2002/03`, `2000/01` after `1999/00`. */
export function nextSeason(season: string): string {
  const start = Number(season.slice(0, 4)) + 1

  return `${start}/${String((start + 1) % 100).padStart(2, '0')}`
}

/**
 * The seasons as periods of seasons that follow each other: `2002/03` and `2003/04` are one
 * period, and a season without a row between two is a gap.
 */
export function periodsOf(seasons: readonly string[]): { first: string; last: string }[] {
  const periods: { first: string; last: string }[] = []

  for (const season of [...new Set(seasons)].sort()) {
    const period = periods.at(-1)

    if (period !== undefined && nextSeason(period.last) === season) {
      period.last = season
    } else {
      periods.push({ first: season, last: season })
    }
  }

  return periods
}

/**
 * What the page shows of a person, from his row and his rows in `players` (the newest first).
 * The name is that of the person, or without one that of his newest row.
 */
export function playerPageOf(
  person: Person,
  rows: readonly { inSquad?: boolean; season: string; sourceName: string }[],
  birthPlace: string | undefined,
  today = new Date(),
): PlayerPage {
  const name = capitaliseName(person.name || rows[0]?.sourceName || '')
  const parts = personNameParts({
    personFamilyName: person.familyName,
    personFamilyNamePrefix: person.familyNamePrefix,
    personGivenName: person.givenName,
  })

  return {
    ...lifeOf(person, { birthPlace, inCurrentSeason: rows.some((row) => row.season === seasonOf(today)), today }),
    ...(rows.some((row) => row.season === seasonOf(today) && row.inSquad === true) ? { inSquadNow: true } : {}),
    country: person.country ?? undefined,
    edited:
      person.nameSource === 'redactie' ||
      person.lineSource === 'manual' ||
      person.countrySource === 'manual' ||
      person.deathDateSource === 'manual',
    line: person.line ?? undefined,
    name,
    nameParts: parts ?? splitPersonName(name),
    personId: person.id,
    readAt: person.wikidataReadAt ?? undefined,
    seasons: [...new Set(rows.map((row) => row.season))].sort(),
    slug: person.slug ?? '',
    wikipedia:
      person.wikipediaPage === null
        ? undefined
        : { language: person.englishTitle ? 'en' : 'nl', title: person.wikipediaPage },
  }
}

/** How many days after a reading of Wikidata we trust that a player without a death lives. */
const trustedDays = 60

/**
 * What the line under the name of a player shows of his life (#1147), the four cases in the
 * order they are tried:
 *
 * 1. A date of death: place, birth year and death year, and no age.
 * 2. Born more than a hundred years ago, without a date of death: only "geboren in …".
 * 3. A full birth date, and he is in a squad of the current season or Wikidata was read in the
 *    last 60 days: place, year and age.
 * 4. Anything else, an old player without a recent reading or a birth date that is only a year:
 *    place and year, no age.
 *
 * `today` and whether he is in the current season come in, so a test needs no clock.
 */
export function lifeOf(
  person: Pick<Person, 'birthDate' | 'birthDatePrecision' | 'deathDate' | 'wikidataReadAt'>,
  { birthPlace, inCurrentSeason, today }: { birthPlace: string | undefined; inCurrentSeason: boolean; today: Date },
): Pick<PlayerPage, 'age' | 'birthPlace' | 'birthYear' | 'bornLongAgo' | 'deathYear'> {
  const birthYear = person.birthDate?.slice(0, 4)
  const deathYear = person.deathDate?.slice(0, 4)

  if (deathYear !== undefined) {
    return { age: undefined, birthPlace, birthYear, bornLongAgo: false, deathYear }
  }
  if (birthYear !== undefined && Number(birthYear) < Number(dayFormat.format(today).slice(0, 4)) - 100) {
    return { age: undefined, birthPlace, birthYear, bornLongAgo: true, deathYear: undefined }
  }

  const recent =
    person.wikidataReadAt !== null && today.getTime() - person.wikidataReadAt.getTime() <= trustedDays * 86_400_000

  return {
    age: inCurrentSeason || recent ? ageOf(person, today) : undefined,
    birthPlace,
    birthYear,
    bornLongAgo: false,
    deathYear: undefined,
  }
}

const dayFormat = new Intl.DateTimeFormat('en-CA', {
  day: '2-digit',
  month: '2-digit',
  timeZone: 'Europe/Amsterdam',
  year: 'numeric',
})

/**
 * His age in whole years on a day in the Netherlands, from his full date of birth. A birth date
 * that Wikidata only knows by month or by year gives no age, and nor does a person without one.
 * It does not know whether he is alive: `lifeOf` decides whether the age is shown (#1099,
 * #1147).
 */
export function ageOf(person: Pick<Person, 'birthDate' | 'birthDatePrecision'>, today: Date): number | undefined {
  const { birthDate, birthDatePrecision } = person

  if (birthDate === null || birthDatePrecision !== 'day') {
    return undefined
  }

  const [year, month, day] = birthDate.split('-').map(Number)
  const [nowYear, nowMonth, nowDay] = dayFormat.format(today).split('-').map(Number)

  if (year === undefined || month === undefined || day === undefined) {
    return undefined
  }
  if (nowYear === undefined || nowMonth === undefined || nowDay === undefined) {
    return undefined
  }

  const age = nowYear - year - (nowMonth < month || (nowMonth === month && nowDay < day) ? 1 : 0)

  return age < 0 ? undefined : age
}
