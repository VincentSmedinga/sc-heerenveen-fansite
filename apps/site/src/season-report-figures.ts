import type { Competition } from '@fansite/db/schema'

import { listSeasonReports, readPlayerReportStats } from '@fansite/db/match-reports'
import { readUnreportedCards } from '@fansite/db/unreported-cards'

import { cacheForKey } from './cache'
import { type CompetitionChoice, competitionMembers } from './competition'
import { getDatabase } from './database'
import { type ReportFigures, withUnreportedCards } from './report-figures'
import { hasStatsApiReport } from './stats-api-credit'

/** How long the figures of a season are kept: a report is saved by hand, so they can wait. */
const keptFor = 5 * 60 * 1000

/** What the figures are counted over: a choice of the switch, or the KNVB Beker alone. */
type Scope = 'KNVB Beker' | CompetitionChoice

async function loadFigures(key: string): Promise<ReportFigures> {
  const [season = '', scope = 'all'] = key.split('|') as [string?, Scope?]
  const only: readonly Competition[] | undefined = scope === 'KNVB Beker' ? [scope] : competitionMembers(scope)
  const { db } = getDatabase()
  const [reports, reported, unreported] = await Promise.all([
    listSeasonReports(db, season),
    readPlayerReportStats(db, season, only === undefined ? undefined : [...only]),
    readUnreportedCards(db, season, only === undefined ? undefined : [...only]),
  ])
  const players = unreported === undefined ? reported : withUnreportedCards(reported, unreported)
  const played = reports.filter((report) => report.status === 'played')
  const counted =
    only === undefined ? played : played.filter((report) => only.includes(report.competition as Competition))

  const known = counted.filter((report) => report.counted)

  return {
    fromStatsApi: hasStatsApiReport(known.map((report) => report.reportSource)),
    goalsFor: known.reduce((total, report) => total + (report.goalsFor ?? 0), 0),
    known: known.length,
    maxMinutes: known.reduce((total, report) => total + (report.extraTime ? 120 : 90), 0),
    played: counted.length,
    players,
    seasonHasReports: played.some((report) => report.counted),
    ...(unreported === undefined
      ? {}
      : {
          unreported: {
            carded: new Set(unreported.players.map((player) => player.playerId)),
            unattributed: unreported.unattributed,
          },
        }),
  }
}

const seasonFigures = cacheForKey(keptFor, loadFigures)

/**
 * The same figures over the KNVB Beker alone, without the Johan Cruijff Schaal that the choice
 * Beker counts too, for the page of a season of the cup.
 */
export function getSeasonCupFigures(season: string): Promise<ReportFigures> {
  return seasonFigures(`${season}|KNVB Beker`)
}

/**
 * The figures of the players of a season from the match reports that count
 * (`countsForPlayers`), for the competitions of the choice, and how many of the played matches
 * they rest on. The page asks only for a season it has found, so the cache holds a few keys.
 */
export function getSeasonReportFigures(season: string, competition: CompetitionChoice): Promise<ReportFigures> {
  return seasonFigures(`${season}|${competition}`)
}

/**
 * Whether the season has a match report that counts, so the page Spelers has the cards
 * with the figures of the reports and its bar the links to them. A season whose reports can't
 * be read has none: the page logs the error, and the bar stays as it was without the cards.
 */
export async function seasonHasReports(season: string): Promise<boolean> {
  try {
    return (await getSeasonReportFigures(season, 'all')).seasonHasReports
  } catch {
    return false
  }
}
