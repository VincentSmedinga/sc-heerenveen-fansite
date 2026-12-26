import { type CompetitionChoice, competitionQuery } from './competition'
import { seasonAddress } from './seasons'

/** A link from a season to the page about the subject of the card it is named on (#2649). */
export type SubjectSeasonLink = {
  /**
   * The address for a season, or undefined when the season has no page: it stays plain text.
   */
  href: (season: string) => string | undefined
  /** What the page is about, which a screen reader hears before the season. */
  prefix: 'Doelpunten van' | 'Speeltijd van' | 'Spelers van'
}

/**
 * The addresses of the seasons on the theme page at `path`, such as Doelpunten of Spelers, with
 * the choice of competition. A season has a page when it is one of `seasons`, those with
 * matches.
 */
export function subjectSeasonHref({
  competition = 'all',
  current,
  path,
  seasons,
}: {
  competition?: CompetitionChoice
  current: string
  path: string
  seasons: readonly string[]
}) {
  const known = new Set(seasons)

  return (season: string) =>
    known.has(season) ? `${seasonAddress(path, season, current)}${competitionQuery(competition)}` : undefined
}
