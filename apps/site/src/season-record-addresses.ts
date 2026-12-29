import { reasonOf } from './errors'
import { getRecordAddresses } from './record-data'

/**
 * The addresses of the pages of the matches of a season, by `<competition>|<round>` (see
 * `getRecordAddresses`), for the lines of the cards that link to a page. A page is more than a
 * link: when they can't be read, the lines have no links and the error is logged with the
 * address of the page (`path`).
 */
export async function readRecordAddresses(path: string, season: string) {
  try {
    return await getRecordAddresses(season)
  } catch (error) {
    console.error(`Could not read the match records for ${path}: ${reasonOf(error)}`)

    return undefined
  }
}
