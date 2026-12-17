// Where a match was played, from the side of sc Heerenveen (#1855). `home` is only the order of
// the clubs in the source, so the score reads as the page does and the predictions keep their
// order; a match on neutral ground (`neutral`) is neither at home nor away. Every place that
// counts, groups or names matches by venue asks here, so the rule lives in one place.

/** The two columns that tell where a match was played. */
export type MatchPlace = { home: boolean; neutral: boolean }

/** The three places a match can be played: at home, away or on neutral ground. */
export type MatchVenue = 'away' | 'home' | 'neutral'

/** Whether the match was played at the home ground of sc Heerenveen. */
export function isAtHome(match: MatchPlace): boolean {
  return match.home && !match.neutral
}

/** Whether the match was played at the ground of the opponent. */
export function isAway(match: MatchPlace): boolean {
  return !match.home && !match.neutral
}

/** Where the match was played: neutral ground wins over the order of the clubs. */
export function venueOf(match: MatchPlace): MatchVenue {
  return match.neutral ? 'neutral' : match.home ? 'home' : 'away'
}
