import { listAllWikipediaPages, listClubSpellings, listStandingsFigures } from '@fansite/db/queries'
import { seasonOf } from '@fansite/db/season'

import { allTimeTableOf, clubNameNowOf } from './alltime-eredivisie'
import { cacheFor } from './cache'
import { getDatabase } from './database'
import { readNameBook } from './season-names'

/**
 * The final standings of our Eredivisie seasons added up, with the Wikipedia pages those
 * standings were read from. Only finished seasons count, so it is kept for an hour, like the
 * data of a season that is over.
 */
export const getAllTimeEredivisie = cacheFor(60 * 60 * 1000, async () => {
  const { db } = getDatabase()
  const [rows, spellings, book, pages] = await Promise.all([
    listStandingsFigures(db),
    listClubSpellings(db),
    readNameBook(db),
    listAllWikipediaPages(db),
  ])
  const now = new Date()
  const table = allTimeTableOf(rows, clubNameNowOf(spellings, book, now.toISOString().slice(0, 10)), seasonOf(now))

  return {
    ...table,
    pages: pages.filter((page) => page.kind === 'standings' && table.seasons.includes(page.season)),
  }
})
