import { normaliseClubName } from '@fansite/db/clubs'

/**
 * The names a club goes by, normalised (see `normaliseClubName`): its name, the other spellings
 * in `club_names`, the names of its own list with their periods, and the name of every match
 * against it. The table of a season writes the club as Wikipedia did that season, so a club
 * that changed its name is found under each of them.
 */
export function clubKeysOf(page: {
  club: { name: string; otherNames: readonly string[] }
  matches: readonly { opponent: string }[]
  names: readonly { name: string }[]
}): Set<string> {
  return new Set(
    [
      page.club.name,
      ...page.club.otherNames,
      ...page.names.map((line) => line.name),
      ...page.matches.map((match) => match.opponent),
    ].map(normaliseClubName),
  )
}
