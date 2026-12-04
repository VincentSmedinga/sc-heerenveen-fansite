import type { CupSeason } from './cup-europe-seasons'

/** A club that put us out of the cup, with the number of seasons it did. */
export type EliminatedBy = { name: string; seasons: number; slug: string }

/**
 * The clubs that put us out of the KNVB Beker, for the card Uitgeschakeld door of Beker
 * (#1944): per season the club of the match that put us out (see `CupSeason.outBy`), a lost
 * final too. A season we won, the season still going and a season whose end we don't know
 * count for nothing, so these are the seasons of Hoe ver we kwamen without the cups we won.
 * A club counts by its club, not by the name of that day, and has the name Tegenstanders gives
 * it. The most first, and on an equal number by name.
 */
export function cupEliminatedByOf(seasons: readonly CupSeason[]): EliminatedBy[] {
  const clubs = new Map<string, EliminatedBy>()

  for (const { outBy } of seasons) {
    // Every match has a club; the join with the clubs only allows none.
    if (outBy === undefined || outBy.clubSlug === null || outBy.clubName === null) {
      continue
    }

    const counted = clubs.get(outBy.clubSlug)

    clubs.set(outBy.clubSlug, { name: outBy.clubName, seasons: (counted?.seasons ?? 0) + 1, slug: outBy.clubSlug })
  }

  return [...clubs.values()].toSorted((a, b) => b.seasons - a.seasons || a.name.localeCompare(b.name, 'nl'))
}
