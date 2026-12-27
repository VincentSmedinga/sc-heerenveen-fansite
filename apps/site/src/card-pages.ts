import { clubSeasonPageTitle } from '@fansite/db/season'

import { wikipediaUrl } from './match-format'

/**
 * The pages of the seasons on Wikipedia where the cards of matches without a report come from
 * (#2729), for the credit of a page that counts them (#2730). One for each season, in order.
 */
export const cardPagesOf = (seasons: Iterable<string>) =>
  [...new Set(seasons)].sort().map((season) => {
    const title = clubSeasonPageTitle(season)

    return { href: wikipediaUrl(title, 'nl'), name: title, title }
  })
