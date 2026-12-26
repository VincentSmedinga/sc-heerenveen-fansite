import type { MetadataRoute } from 'next'

import { getPublishedArticles } from '../articles'
import { getDatabase } from '../database'
import { reasonOf } from '../errors'
import { monthPath } from '../fans/fantest'
import { loadArchive } from '../fans/fantest-months'
import { type AllMatch, getAllMatches, hasScoreList } from '../matches'
import { urlOf } from '../metadata'
import { clubScorersAddress, clubScorersMinimum, clubScoresAddress, getClubRecords, opponentsPath } from '../opponents'
import { pages } from '../pages'
import {
  playerAssistsListAddress,
  playerCardsListAddress,
  playerCleanSheetsListAddress,
  playerGoalsListAddress,
  playerRatingsListAddress,
} from '../player-address'
import {
  getPlayerAssistSlugs,
  getPlayerCardSlugs,
  getPlayerCleanSheetSlugs,
  getPlayerGoalSlugs,
  getPlayerRatingSlugs,
  getPlayerSlugs,
  playerAddress,
} from '../player-page'
import { getAllReportAddresses } from '../report-data'

// Reads SITE_ENV on every request, like robots.txt. Without this, Next.js builds sitemap.xml
// once, with the variables of the build.
export const dynamic = 'force-dynamic'

/**
 * The pages of the site, the published articles, the page of each club we played and, for a
 * club we played at least `clubScorersMinimum` times, its page of scorers, for a club whose
 * card of scores is a long one (`hasScoreList`) its page with every score, the page of
 * each match that has one, the page of each player of ours (#1079), the list pages of each
 * player who has one (#2525, #2526) and the months of the
 * Fankwis (#1480), as addresses and nothing else. Without the database the sitemap
 * has the pages alone, and the log says why: a search engine that finds no articles in it
 * doesn't drop them, but a sitemap that fails could be read as a site that is gone.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = pages.map(({ path }) => ({ url: urlOf(path) }))

  try {
    for (const { slug } of await getPublishedArticles()) {
      entries.push({ url: urlOf(`/redactie/${slug}`) })
    }
  } catch (error) {
    console.error(`Could not read the articles for the sitemap: ${reasonOf(error)}`)
  }

  try {
    for (const { played, slug } of await getClubRecords('all')) {
      entries.push({ url: urlOf(`${opponentsPath}/${slug}`) })

      // The page with every scorer is there for the clubs that have the card (#727).
      if (played >= clubScorersMinimum) {
        entries.push({ url: urlOf(clubScorersAddress(slug)) })
      }
    }
  } catch (error) {
    console.error(`Could not read the clubs for the sitemap: ${reasonOf(error)}`)
  }

  // The page with every score is there for the clubs whose card is a long one (#2615).
  try {
    const perClub = new Map<string, AllMatch[]>()

    for (const match of await getAllMatches()) {
      const slug = match.clubSlug

      if (slug !== null) {
        perClub.set(slug, [...(perClub.get(slug) ?? []), match])
      }
    }

    for (const [slug, matches] of perClub) {
      if (hasScoreList(matches)) {
        entries.push({ url: urlOf(clubScoresAddress(slug)) })
      }
    }
  } catch (error) {
    console.error(`Could not read the matches for the sitemap: ${reasonOf(error)}`)
  }

  try {
    for (const address of await getAllReportAddresses()) {
      entries.push({ url: urlOf(address) })
    }
  } catch (error) {
    console.error(`Could not read the match reports for the sitemap: ${reasonOf(error)}`)
  }

  try {
    for (const slug of await getPlayerSlugs()) {
      entries.push({ url: urlOf(playerAddress(slug)) })
    }
  } catch (error) {
    console.error(`Could not read the players for the sitemap: ${reasonOf(error)}`)
  }

  const playerLists = [
    ['goals', getPlayerGoalSlugs, playerGoalsListAddress],
    ['assists', getPlayerAssistSlugs, playerAssistsListAddress],
    ['cards', getPlayerCardSlugs, playerCardsListAddress],
    ['clean sheets', getPlayerCleanSheetSlugs, playerCleanSheetsListAddress],
    ['ratings', getPlayerRatingSlugs, playerRatingsListAddress],
  ] as const

  for (const [what, slugs, address] of playerLists) {
    try {
      for (const slug of await slugs()) {
        entries.push({ url: urlOf(address(slug)) })
      }
    } catch (error) {
      console.error(`Could not read the players with ${what} for the sitemap: ${reasonOf(error)}`)
    }
  }

  // The months of the Fankwis that are over are public: for a visitor the same for everyone.
  try {
    for (const { month, year } of await loadArchive(getDatabase().db)) {
      entries.push({ url: urlOf(monthPath(year, month)) })
    }
  } catch (error) {
    console.error(`Could not read the Fankwis for the sitemap: ${reasonOf(error)}`)
  }

  return entries
}
