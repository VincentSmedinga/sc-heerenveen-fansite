import { seasonOf } from '@fansite/db/season'
import { notFound, redirect } from 'next/navigation'
import { cache } from 'react'

import { competitionParam, competitionQuery, parseCompetition } from './competition'
import { reasonOf } from './errors'
import { getMatchData, getMatchSeasons } from './matches'
import { pickedAddress, seasonFromSlug, seasonSlug } from './seasons'

/**
 * What the pages of a season share: Wedstrijden, the theme pages below it and Spelers all show
 * the data of one season, with a picker for the season, an address for each season
 * (`/wedstrijden/2025-26`, `/wedstrijden/resultaten/2025-26`, `/spelers/2025-26`) and the route
 * behind the picker (`/wedstrijden/kies`). Each page gives its base address and gets the same
 * answers, so the pages never differ.
 */

export type SearchParams = Record<string, string | string[] | undefined>

/** The base address of the matches page, which is the address of its current season. */
export const matchesPath = '/wedstrijden'

/**
 * The base address of the theme page Resultaten, which is the address of its current season.
 * Another season and all seasons have an address below it (see ThemePage).
 */
export const resultsPath = '/wedstrijden/resultaten'

/** The page with every score of all seasons, where the long card Uitslagen geteld leads. */
export const allScoresPath = `${resultsPath}/alle/uitslagen`

/** The same for the theme page Doelpunten. */
export const goalsPath = '/wedstrijden/doelpunten'

/** The same for the theme page Rondom: the crowds and the referees. */
export const aroundPath = '/wedstrijden/rondom'

/** The addresses of the list pages of the referees of all seasons, under Rondom. */
export const dutchRefereesPath = `${aroundPath}/scheidsrechters/nederland`
export const europeRefereesPath = `${aroundPath}/scheidsrechters/europa`
/** The address of the list page of the stadiums of all seasons, under Rondom. */
export const stadiumsPath = `${aroundPath}/stadions`

/**
 * The base address of the theme page Verloop, one season from start to end, which is the
 * address of its current season. Another season has an address below it. It counts no "all
 * seasons".
 */
export const seasonThemePath = '/wedstrijden/verloop'

/**
 * The address of the theme page Records: the biggest, the longest and the milestones of all
 * seasons. It is a page of all seasons, so it has no season below it.
 */
export const recordsPath = '/wedstrijden/records'

/**
 * The address of the theme page Historie: every season side by side. It is the page of all
 * seasons, so it has no season below it.
 */
export const historyPath = '/wedstrijden/historie'

/** The address of the list page of every season, a page below Historie. */
export const seasonListPath = `${historyPath}/seizoenen`

/**
 * The address of the theme page Beker: every season of the KNVB Beker. It is a page of all
 * seasons; each season has a page below it (see `competitionSeasonAddress`).
 */
export const cupPath = '/wedstrijden/beker'

/**
 * The address of the page of one season of a competition under its theme page, such as
 * `/wedstrijden/beker/2025-26`. The theme page is the page of all seasons, so the current
 * season has an address of its own too.
 */
export const competitionSeasonAddress = (path: string, season: string) => `${path}/${seasonSlug(season)}`

/**
 * The address of the theme page Europa: every European season and every country of our
 * opponents there. It is a page of all seasons too; each season has a page below it (see
 * `competitionSeasonAddress`).
 */
export const europePath = '/wedstrijden/europa'

/**
 * The base address of the page Spelers, which is the address of its current
 * season. It has the picker and the addresses of a season that the other pages have.
 */
export const playersPath = '/spelers'

/**
 * The base address of the theme page Doelpunten of Spelers, which is the address of its current
 * season. Another season and all seasons have an address below it, as on the theme pages of
 * Wedstrijden. `doelpunten` is a reserved address below `/spelers` (see `reservedPlayerSlugs`).
 */
export const playerGoalsPath = `${playersPath}/doelpunten`

/** The address of the list page of every goal scorer of all seasons, under Doelpunten. */
export const allScorersPath = `${playerGoalsPath}/doelpuntenmakers`

/** The list page of every time a player scored twice or more in a match, under Doelpunten. */
export const allMultipleGoalsPath = `${playerGoalsPath}/meerdere-doelpunten`

/** The list page of every player who scored a penalty for us (#2646). */
export const allPenaltyScorersPath = `${playerGoalsPath}/strafschoppen`

/** The list page of the goals of every country (#2646). */
export const allGoalCountriesPath = `${playerGoalsPath}/landen`

/** The address of the list page of every match winner of all seasons, under Doelpunten. */
export const allMatchWinnersPath = `${playerGoalsPath}/matchwinnaars`

/**
 * The base address of the theme page Speeltijd of Spelers, which is the address of its current
 * season. Another season has an address below it. It has no page for all seasons, because only
 * some seasons have line-ups. `speeltijd` is a reserved address below `/spelers`.
 */
export const playerPlayingTimePath = `${playersPath}/speeltijd`

/**
 * The page with the table of all players and all their figures, a child of Speeltijd (#2309).
 * `/spelers/speeltijd/alle-spelers` is the current season, and
 * `/spelers/speeltijd/2025-26/alle-spelers` another. The fixed address comes before the season
 * of `[seizoen]` in the router.
 */
export const allPlayersPath = `${playerPlayingTimePath}/alle-spelers`

/** The address of the page of all players of a season: one address for each season. */
export const allPlayersAddress = (season: string, current: string) =>
  season === current ? allPlayersPath : `${playerPlayingTimePath}/${season.replace('/', '-')}/alle-spelers`

/** Records of the players, over all seasons. */
export const playerRecordsPath = `${playersPath}/records`

/**
 * The address of the theme page Selecties of Spelers, the third one. It has no season and no
 * choice of competition: everything on it counts every season. `selecties` is a reserved
 * address below `/spelers`.
 */
export const playerSquadsPath = `${playersPath}/selecties`

/** The page with the club top scorer of every season, below Selecties (#2061). */
export const clubTopScorersPath = `${playerSquadsPath}/clubtopscorers`

/** The list page of every player by the seasons he was in the squad (#2646). */
export const allSquadSeasonsPath = `${playerSquadsPath}/seizoenen`

/** The address of the overview of all players, by name. The page by country is below it. */
export const playersOverviewPath = `${playersPath}/overzicht`

/** The address of the search for a player. */
export const playersSearchPath = `${playersPath}/zoeken`

/**
 * The matches, the table and the Wikipedia pages of a season, and the seasons to choose from,
 * or what went wrong. A page that throws gets an empty page with a 500 from Next.js, and the
 * text only after JavaScript runs. So the page catches the error and shows the error page
 * itself, in the HTML. The season is checked against the seasons that have matches before its
 * data is asked for, because the data is cached for each season that is asked for and a visitor
 * can make up any address. `cache` makes the page and its metadata share one call per request.
 * `path` is the base address of the page, for the log.
 */
export const loadSeasonPage = cache(async (season: string, path: string) => {
  try {
    const seasons = await getMatchSeasons()

    if (!seasons.includes(season)) {
      return { kind: 'unknown' } as const
    }

    return { data: await getMatchData(season), kind: 'found', seasons } as const
  } catch (error) {
    console.error(`Could not read the matches and the table for ${path}: ${reasonOf(error)}`)

    return { kind: 'error' } as const
  }
})

/** The route that sends the season picker of a page on to its season (`<path>/kies`). */
export const pickerPathOf = (path: string) => `${path}/kies`

/**
 * The answer of the route behind the button "Toon" of the season picker of a page, such as
 * `/wedstrijden/kies?seizoen=2025-26`: it sends the visitor on (303) to the address of that
 * season. A value that isn't a season, one that is given twice and a season without matches go
 * back to the base address, and so does a database that can't be read: the page itself shows
 * what is wrong. The address is relative, so it keeps the host the visitor came to.
 *
 * A page that has a choice of competition (`keepCompetition`) gets the choice of the visitor
 * back in the address it is sent to: `?competitie=eredivisie` stays, and anything else, such as
 * a value that is not known or one given twice, is left out, so the picker never sends a
 * visitor to the page "niet gevonden". A page that can count all seasons (`allSeasons`) sends
 * the value `alle` to `<path>/alle`. Where the base address is the page of all seasons
 * (`seasonsBelow`), the current season has an address below it too, and `alle` goes to the
 * base address.
 */
export async function pickedSeasonResponse(
  request: Request,
  path: string,
  {
    allSeasons = false,
    keepCompetition = false,
    seasonsBelow = false,
  }: { allSeasons?: boolean; keepCompetition?: boolean; seasonsBelow?: boolean } = {},
) {
  const { searchParams } = new URL(request.url)
  const values = searchParams.getAll('seizoen')
  let seasons: string[] = []

  try {
    seasons = await getMatchSeasons()
  } catch (error) {
    console.error(`Could not read the seasons for ${pickerPathOf(path)}: ${reasonOf(error)}`)
  }

  const address = pickedAddress(path, values.length === 1 ? values[0] : undefined, {
    allSeasons,
    // No season is the current one, so each has its own address.
    current: seasonsBelow ? '' : seasonOf(new Date()),
    seasons,
  })
  const choices = searchParams.getAll(competitionParam)
  const competition = keepCompetition && choices.length === 1 ? parseCompetition(choices[0]) : undefined

  return new Response(null, {
    headers: { Location: `${address}${competition === undefined ? '' : competitionQuery(competition)}` },
    status: 303,
  })
}

/**
 * The season of the address part of a page of another season, or the page "niet gevonden" for
 * an address that isn't a season. The current season has one address, the base address, so this
 * one goes there for now. The redirect is not permanent: from 1 July the season that is the
 * current one now is an address of its own.
 */
export function seasonOfAddress(slug: string, path: string) {
  const season = seasonFromSlug(slug)

  if (season === undefined) {
    notFound()
  }

  if (season === seasonOf(new Date())) {
    redirect(path)
  }

  return season
}

/** Whether the part of the address looks like a season, such as `2025-26`, and not a player. */
export const isSeasonAddress = (part: string) => /^\d{4}-\d{2}$/u.test(part)
