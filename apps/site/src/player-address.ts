/**
 * The address of the page of a player, from the `slug` of his person (`persons.slug`). Every
 * link to a page of a player is made here, so none can point to an old address.
 */
export const playerAddress = (slug: string) => `/spelers/${slug}`

/** The address of a player's page, or nothing for a person who has none (`slug` is null). */
export const playerHref = (slug: null | string | undefined) =>
  slug === null || slug === undefined ? undefined : playerAddress(slug)

/** The page with every goal he scored for us (#2525), from the slug of his person. */
export const playerGoalsListAddress = (slug: string) => `${playerAddress(slug)}/doelpunten`

/** The pages with his assists, his cards and his clean sheets (#2526). */
export const playerAssistsListAddress = (slug: string) => `${playerAddress(slug)}/assists`
export const playerCardsListAddress = (slug: string) => `${playerAddress(slug)}/kaarten`
export const playerCleanSheetsListAddress = (slug: string) => `${playerAddress(slug)}/de-nul`

/** The page with every rating the fans gave a player (#2647). */
export const playerRatingsListAddress = (slug: string) => `${playerAddress(slug)}/cijfers`
