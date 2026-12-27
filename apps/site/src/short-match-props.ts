import type { ShortMatchProps } from '@fansite/design-system'

import { shootOutOf } from './match-result'

/** What the props need of a match: the fields of `AllMatch` and `CareerMatch` that they use. */
type PlayedMatch = {
  extraTime?: boolean | null | undefined
  goalsAgainst: null | number
  goalsFor: null | number
  home: boolean
  neutral?: boolean | undefined
  opponent: string
  penaltiesAgainst?: null | number | undefined
  penaltiesFor?: null | number | undefined
  /** The stadium on the day, for a match on neutral ground. */
  stadium?: null | string | undefined
}

/**
 * The props of `ShortMatch` for a played match. Some names from Wikipedia end with an asterisk,
 * which would read as a footnote. A score that is not known counts as 0, so a list that can
 * have one checks for it first.
 */
export const shortMatchProps = (match: PlayedMatch): ShortMatchProps => ({
  extraTime: match.extraTime ?? false,
  goalsAgainst: match.goalsAgainst ?? 0,
  goalsFor: match.goalsFor ?? 0,
  home: match.home,
  neutral: match.neutral ?? false,
  opponent: match.opponent.replace(/\s*\*$/u, ''),
  stadium: match.stadium,
  ...shootOutOf(match),
})
