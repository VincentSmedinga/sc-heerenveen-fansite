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

/** The page of Van de tribune: the stories of fans at a match or a player (#2275). */
export const tribunePath = `${fansPath}/tribune`

/** The page with the earlier matches of Fjouwer (#2274). */
export const fjouwerEarlierPath = `${fansPath}/fjouwer/eerdere-wedstrijden`

/** The page with the Uitblinker of each season (issue 1474). */
export const yearWinnersPath = `${fansPath}/uitblinker/van-het-jaar`

/**
 * The parts of the bar under the menu, in its order: the four games and, last, Van de tribune
 * (#2275), which is no game but has its place in the bar. `part` is the key of a part.
 */
export const fansGames = [
  { href: `${fansPath}/prognose`, label: 'Prognose', part: 'prognose' },
  { href: `${fansPath}/uitblinker`, label: 'Uitblinker', part: 'uitblinker' },
  { href: `${fansPath}/fjouwer`, label: 'Fjouwer', part: 'vier' },
  { href: `${fansPath}/fantest`, label: 'Fantest', part: 'fantest' },
  { href: tribunePath, label: 'Tribune', part: 'tribune' },
] as const

/** The forms of the stories under the page of Van de tribune have no bar (#2230, #2233). */
const storyFormPaths = [`${tribunePath}/wedstrijden`, `${tribunePath}/spelers`]

/**
 * Whether the path is a page without the bar of games under the menu, like the login of the
 * admin: a page of the account (signing up, logging in, Mijn account and its pages, or the page
 * of the link in a reminder) or the form of a story (#2230). The page of Van de tribune itself
 * and its rules have the bar (#2275).
 */
export const isAccountPath = (pathname: string) =>
  ['aanmelden', 'herinnering', 'inloggen', 'mijn-account'].some(
    (page) => pathname === `${fansPath}/${page}` || pathname.startsWith(`${fansPath}/${page}/`),
  ) || storyFormPaths.some((path) => pathname === path || pathname.startsWith(`${path}/`))
