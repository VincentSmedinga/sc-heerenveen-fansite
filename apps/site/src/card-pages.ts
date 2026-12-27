import { cardPageOfSeason, clubSeasonPageTitle } from '@fansite/db/season'

import { creditName, wikipediaUrl } from './match-format'

/**
 * The pages of the seasons on Wikipedia where the cards of matches without a report come from
 * (#2729, #2731), for the credit of a page that counts them (#2730). One for each season, in
 * order: the club's page on the Dutch Wikipedia, except where `cardPageOfSeason` says another.
 */
export const cardPagesOf = (seasons: Iterable<string>) =>
  [...new Set(seasons)].sort().map((season) => {
    const { language, title } = cardPageOfSeason(season) ?? {
      language: 'nl' as const,
      title: clubSeasonPageTitle(season),
    }
    const name = creditName({ kind: 'matches', language, title }, season)

    return { href: wikipediaUrl(title, language), language, name, season, title }
  })
