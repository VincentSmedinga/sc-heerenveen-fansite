import { reasonOf } from './errors'
import { getReportAddresses } from './report-data'

/**
 * The addresses of the pages of the matches of a season, by `<competition>|<round>` (see
 * `getReportAddresses`), for the lines of the card De nul gehouden that link to a page. A page
 * is more than a link: when they can't be read, the lines have no links and the error is logged
 * with the address of the page (`path`).
 */
export async function readReportAddresses(path: string, season: string) {
  try {
    return await getReportAddresses(season)
  } catch (error) {
    console.error(`Could not read the match reports for ${path}: ${reasonOf(error)}`)

    return undefined
  }
}
