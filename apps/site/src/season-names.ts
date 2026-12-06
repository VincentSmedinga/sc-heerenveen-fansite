import type { Database } from '@fansite/db/client'

import { type ClubWithNames, listClubsWithNames, nameOnDay } from '@fansite/db/club-name-periods'
import { normaliseClubName } from '@fansite/db/clubs'

import { cacheFor } from './cache'
import { clubKeysOf } from './club-keys'
import { getDatabase } from './database'

/**
 * The names of the clubs that have an own list, for the tables of a season (the Stand, the
 * Eindstand and Speelronde). A table writes a club as the page of Wikipedia for that season
 * does, so one club can have two spellings in one season. The book finds the club of a spelling
 * and gives the name the club had on the day of the row.
 */
export type NameBook = {
  /**
   * The club a name belongs to, the same for every name of the club, so two rows of one club
   * match even when the book gave them different names. A name that belongs to no club is its
   * own club.
   */
  identityOf: (name: string) => string
  /** The names the club with that number has in its list, in order. */
  listNamesOf: (clubId: number) => string[]
  /**
   * The name to show for a row of a table: the name the club had on `day` when the name is one
   * of a club that has a list with a name for that day, and otherwise the name as it is. sc
   * Heerenveen always keeps its own spelling.
   */
  nameOn: (name: string, day: string) => string
}

const oursKey = normaliseClubName('sc Heerenveen')

/** A book without a list: every name stays as it is. */
export const emptyNameBook = nameBookOf([])

/**
 * The names of the clubs of the tables of a season, kept for five minutes like the other clubs
 * of the site. The names of the rows of a season are read fresh (`readNameBook`) when the
 * season loads. This cached book only says which club a name is of (`identityOf`) and which
 * names a list has (`listNamesOf`), so it can be up to five minutes behind a change of a list.
 */
export const getNameBook = cacheFor(5 * 60 * 1000, () => readNameBook(getDatabase().db))

/**
 * A book of these clubs. A name that two clubs both have belongs to the first, as in the
 * importer. The names of a club are those of `clubKeysOf`: its name, its other spellings, the
 * names of its list and its opponent in every match against it, with no difference in
 * capitals, accents and punctuation.
 */
export function nameBookOf(clubs: readonly ClubWithNames[]): NameBook {
  const owners = new Map<string, ClubWithNames>()

  for (const club of clubs) {
    for (const key of clubKeysOf({
      club,
      matches: club.opponents.map((opponent) => ({ opponent })),
      names: club.lines,
    })) {
      if (key !== oursKey && !owners.has(key)) {
        owners.set(key, club)
      }
    }
  }

  return {
    identityOf: (name) => {
      const owner = owners.get(normaliseClubName(name))

      return owner === undefined ? name : `club:${owner.id}`
    },
    listNamesOf: (clubId) => clubs.find((club) => club.id === clubId)?.lines.map((line) => line.name) ?? [],
    nameOn: (name, day) => {
      const owner = owners.get(normaliseClubName(name))

      return (owner === undefined ? undefined : nameOnDay(owner.lines, day)) ?? name
    },
  }
}

/** The book of the clubs that have a list, from the database: one read of the lists. */
export async function readNameBook(db: Pick<Database, 'select' | 'selectDistinct'>): Promise<NameBook> {
  return nameBookOf(await listClubsWithNames(db))
}

/**
 * Gives the clubs of the rows of a season the name they had on the day of their row. `clubs`
 * says which keys of a row hold a club name, and `dayOf` the day of the row. Rows whose clubs
 * keep their name are the same rows.
 */
export function withTableNames<T>(
  book: NameBook,
  rows: readonly T[],
  { clubs, dayOf }: { clubs: readonly (keyof T & string)[]; dayOf: (row: T) => string },
): T[] {
  return rows.map((row) => {
    const day = dayOf(row)
    const named = { ...row }

    for (const key of clubs) {
      named[key] = book.nameOn(row[key] as string, day) as T[typeof key]
    }

    return named
  })
}
