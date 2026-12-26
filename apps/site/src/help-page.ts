import { loadList } from './app/spelers/player-list-page'
import { loadRatingList } from './app/spelers/player-ratings-page'
import { reasonOf } from './errors'
import { findStoryMatch } from './fans/stories'
import { storyMatchName } from './fans/story-match'
import { type HelpRoute, helpRouteOf, parsePagePath } from './help-routes'
import { getMatchSeasons, hasScoreList } from './matches'
import { getClubPage, hasClubScorers } from './opponents'
import { loadPlayerPage } from './player-page'
import { getPreviewMatch, getPublicReport, getUnknownResultMatch } from './report-data'
import { seasonFromSlug } from './seasons'

/**
 * The page a message of Help mee is about. A player, a match and a club have a name; every
 * other page is named by its address, as is a page whose name could not be read.
 */
export type HelpPage = { name?: string; path: string }

const longDay = new Intl.DateTimeFormat('nl-NL', { dateStyle: 'long', timeZone: 'UTC' })

/**
 * The page of the address a visitor came from, or undefined when the value is not the address
 * of an existing public page of ours. Nothing of a value that is refused goes any further. When
 * the database can't be read, the address stands for the page: it has only the shape of one of
 * our pages.
 */
export async function findHelpPage(value: unknown): Promise<HelpPage | undefined> {
  const path = parsePagePath(value)
  const route = path === undefined ? undefined : helpRouteOf(path)

  if (path === undefined || route === undefined) {
    return undefined
  }

  try {
    return await lookUp(path, route)
  } catch (error) {
    console.error(`Could not read the page a message is about: ${reasonOf(error)}`)

    return { path }
  }
}

async function lookUp(path: string, route: HelpRoute): Promise<HelpPage | undefined> {
  switch (route.kind) {
    case 'club':
    case 'club-scorers':
    case 'club-scores': {
      const found = await getClubPage(route.slug)

      if (
        found === undefined ||
        (route.kind === 'club-scorers' && !hasClubScorers(found.matches)) ||
        (route.kind === 'club-scores' && !hasScoreList(found.matches))
      ) {
        return undefined
      }

      return { name: found.club.name, path }
    }
    case 'match':
    case 'match-stories': {
      const season = seasonFromSlug(route.season)

      if (season === undefined) {
        return undefined
      }

      const found =
        route.kind === 'match-stories'
          ? await findStoryMatch(season, route.match)
          : (
              (await getPublicReport(season, route.match)) ??
              (await getUnknownResultMatch(season, route.match)) ??
              (await getPreviewMatch(season, route.match))
            )?.match

      return found === undefined
        ? undefined
        : { name: `${storyMatchName(found)}, ${longDay.format(new Date(`${found.matchDate}T00:00:00Z`))}`, path }
    }
    case 'player':
    case 'player-list':
    case 'player-stories': {
      const loaded =
        route.kind !== 'player-list'
          ? await loadPlayerPage(route.slug)
          : route.list === 'ratings'
            ? await loadRatingList(route.slug)
            : await loadList(route.list, route.slug)

      if (loaded.kind === 'found') {
        return { name: loaded.page.name, path }
      }

      return loaded.kind === 'error' ? { path } : undefined
    }
    case 'season': {
      const season = seasonFromSlug(route.season)

      return season !== undefined && (await getMatchSeasons()).includes(season) ? { path } : undefined
    }
    case 'static':
      return { path }
  }
}
