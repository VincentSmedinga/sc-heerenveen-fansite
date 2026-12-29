import { statsApiRecordSource } from '@fansite/db/schema'

/**
 * Whether any of the records a page counts comes from the files of TheStatsAPI (#2177). Those
 * line-ups, substitutions, cards and assists are not under CC BY-SA 4.0, so a page that adds up
 * figures from them says so in its credit. It is the one place that compares the name of the
 * source.
 */
export const hasStatsApiRecord = (sources: Iterable<null | string>) => {
  for (const source of sources) {
    if (source === statsApiRecordSource) {
      return true
    }
  }

  return false
}

/** The sentence of the fold that names the second source, for a page of many records. */
const otherSource = 'Opstellingen, wissels, kaarten en assists komen deels van TheStatsAPI.'

/** What the page of one match takes from TheStatsAPI: its record, the figures of the match. */
export type StatsApiMatchParts = { figures: boolean; record: boolean }

/**
 * The same for the page of one match: all of the line-ups, substitutions and cards of a record
 * of TheStatsAPI come from there, so the sentence says no "deels", and so do the figures of
 * the match (the card Cijfers, #2345). One sentence names all that comes from there. The
 * sentence about the licence then names only the results and goals, which come from Wikipedia.
 * A match with neither keeps its page: no props are returned.
 */
export const statsApiMatchCreditProps = ({ figures, record }: StatsApiMatchParts) => {
  if (!figures && !record) {
    return {}
  }

  const otherSource = record
    ? figures
      ? 'Opstellingen, wissels, kaarten en de cijfers van de wedstrijd komen van TheStatsAPI.'
      : 'Opstellingen, wissels en kaarten komen van TheStatsAPI.'
    : 'De cijfers van de wedstrijd komen van TheStatsAPI.'

  return { data: 'uitslagen en doelpunten', otherSource }
}

/**
 * The props of `SourcesDisclosure` for a page with figures from records. With a record of
 * TheStatsAPI the fold names it, and the sentence about the licence names only what comes from
 * Wikipedia: "Onze uitslagen en doelpunten zijn ook CC BY-SA 4.0." `data` is the word the page
 * had for its own data, kept in front when it has one, such as `selectiegegevens`. Without such
 * a record the page keeps its text, so no props are returned.
 */
export const statsApiCreditProps = (fromStatsApi: boolean, data?: string): { data?: string; otherSource?: string } =>
  fromStatsApi
    ? { data: data === undefined ? 'uitslagen en doelpunten' : `${data}, uitslagen en doelpunten`, otherSource }
    : {}
