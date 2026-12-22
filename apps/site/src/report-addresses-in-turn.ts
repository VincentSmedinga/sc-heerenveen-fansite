import { getReportAddresses } from './report-data'

let before: Promise<unknown> = Promise.resolve()

/**
 * `getReportAddresses` for a page that asks for many seasons, such as the search and the page
 * of a player: one season at a time, over all visits of the server process. Reading them all at
 * once would ask for more queries than may wait for a connection (#2406). A season that is in
 * memory is read from there, after the ones asked for before it.
 */
export function getReportAddressesInTurn(season: string) {
  const addresses = before.then(() => getReportAddresses(season))

  // The next season waits for this one, also when it fails.
  before = addresses.catch(() => undefined)

  return addresses
}
