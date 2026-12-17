import { statsApiReportSource } from '@fansite/db/schema'

/**
 * Whether any of the reports a page counts comes from the files of TheStatsAPI (#2177). Those
 * line-ups, substitutions and cards are not under CC BY-SA 4.0, so a page that adds up figures
 * from them says so in its credit. It is the one place that compares the name of the source.
 */
export const hasStatsApiReport = (sources: Iterable<null | string>) => {
  for (const source of sources) {
    if (source === statsApiReportSource) {
      return true
    }
  }

  return false
}

/** The sentence of the fold that names the second source, for a page of many reports. */
const otherSource = 'Opstellingen, wissels en kaarten komen deels van TheStatsAPI.'

/**
 * The same for the page of one match with a report of TheStatsAPI: all of its line-ups,
 * substitutions and cards come from there, so it says no "deels".
 */
export const statsApiMatchCreditProps = {
  data: 'uitslagen en doelpunten',
  otherSource: 'Opstellingen, wissels en kaarten komen van TheStatsAPI.',
}

/**
 * The props of `SourcesDisclosure` for a page with figures from reports. With a report of
 * TheStatsAPI the fold names it, and the sentence about the licence names only what comes from
 * Wikipedia: "Onze uitslagen en doelpunten zijn ook CC BY-SA 4.0." `data` is the word the page
 * had for its own data, kept in front when it has one, such as `selectiegegevens`. Without such
 * a report the page keeps its text, so no props are returned.
 */
export const statsApiCreditProps = (fromStatsApi: boolean, data?: string) =>
  fromStatsApi
    ? { data: data === undefined ? 'uitslagen en doelpunten' : `${data}, uitslagen en doelpunten`, otherSource }
    : {}
