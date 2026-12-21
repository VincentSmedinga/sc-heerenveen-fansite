/*
 * The addresses of the chapter Fans. This module imports nothing, so the main menu (a client
 * component) can use it.
 */

export const fansPath = '/fans'

/** The page with the rules of each game, and what may be written in Fan ’e tribune (#2268). */
export const predictionRulesPath = `${fansPath}/foarsizzing/spelregels`
export const ratingRulesPath = `${fansPath}/utblinker/spelregels`
export const fjouwerRulesPath = `${fansPath}/fjouwer/spelregels`
export const storyRulesPath = `${fansPath}/fan-e-tribune/spelregels`

/** The page of Fan ’e tribune: the stories of fans at a match or a player (#2275). */
export const tribunePath = `${fansPath}/fan-e-tribune`

/** The page with the earlier matches of Fjouwer (#2274). */
export const fjouwerEarlierPath = `${fansPath}/fjouwer/eerdere-wedstrijden`

/** The page with the Uitblinker of each season (issue 1474). */
export const yearWinnersPath = `${fansPath}/utblinker/van-het-jaar`

/**
 * The parts of the bar under the menu, in its order: the four games and, last, Fan ’e tribune
 * (#2275), which is no game but has its place in the bar. `part` is the key of a part.
 */
export const fansGames = [
  { href: `${fansPath}/foarsizzing`, label: 'Foarsizzing', part: 'prognose' },
  { href: `${fansPath}/utblinker`, label: 'Útblinker', part: 'uitblinker' },
  { href: `${fansPath}/fjouwer`, label: 'Fjouwer', part: 'vier' },
  { href: `${fansPath}/fankwis`, label: 'Fankwis', part: 'fantest' },
  { href: tribunePath, label: 'Fan ’e tribune', part: 'tribune' },
] as const

/** The forms of the stories under the page of Fan ’e tribune have no bar (#2230, #2233). */
const storyFormPaths = [`${tribunePath}/wedstrijden`, `${tribunePath}/spelers`]

/**
 * Whether the path is a page without the bar of games under the menu, like the login of the
 * admin: a page of the account (signing up, logging in, Mijn account and its pages, or the page
 * of the link in a reminder) or the form of a story (#2230). The page of Fan ’e tribune itself
 * and its rules have the bar (#2275).
 */
export const isAccountPath = (pathname: string) =>
  ['aanmelden', 'herinnering', 'inloggen', 'mijn-account'].some(
    (page) => pathname === `${fansPath}/${page}` || pathname.startsWith(`${fansPath}/${page}/`),
  ) || storyFormPaths.some((path) => pathname === path || pathname.startsWith(`${path}/`))
