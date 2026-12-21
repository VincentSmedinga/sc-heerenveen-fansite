/*
 * The addresses of the chapter Fans. This module imports nothing, so the main menu (a client
 * component) can use it.
 */

export const fansPath = '/fans'

/** The page with the rules of each game, and what may be written in Van de tribune (#2268). */
export const predictionRulesPath = `${fansPath}/prognose/spelregels`
export const ratingRulesPath = `${fansPath}/uitblinker/spelregels`
export const fjouwerRulesPath = `${fansPath}/fjouwer/spelregels`
export const storyRulesPath = `${fansPath}/tribune/spelregels`

/** The page with the earlier matches of Fjouwer (#2274). */
export const fjouwerEarlierPath = `${fansPath}/fjouwer/eerdere-wedstrijden`

/** The page with the Uitblinker of each season (issue 1474). */
export const yearWinnersPath = `${fansPath}/uitblinker/van-het-jaar`

/** The games, in the order of the bar under the menu. `part` is the key of a game. */
export const fansGames = [
  { href: `${fansPath}/prognose`, label: 'Prognose', part: 'prognose' },
  { href: `${fansPath}/uitblinker`, label: 'Uitblinker', part: 'uitblinker' },
  { href: `${fansPath}/fjouwer`, label: 'Fjouwer', part: 'vier' },
  { href: `${fansPath}/fantest`, label: 'Fantest', part: 'fantest' },
] as const

/**
 * Whether the path is a page without the bar of games under the menu, like the login of the
 * admin: a page of the account (signing up, logging in, Mijn account and its pages, or the page
 * of the link in a reminder) or the form of a story (#2230).
 */
export const isAccountPath = (pathname: string) =>
  ['aanmelden', 'herinnering', 'inloggen', 'mijn-account', 'tribune'].some(
    (page) => pathname === `${fansPath}/${page}` || pathname.startsWith(`${fansPath}/${page}/`),
  )
