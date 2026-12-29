import type { Competition } from '@fansite/db/schema'

import { listSeasonRecords, readPlayerRecordStats } from '@fansite/db/match-records'
import { readUnrecordedCards } from '@fansite/db/unrecorded-cards'

import { cacheForKey } from './cache'
import { type CompetitionChoice, competitionMembers } from './competition'
import { getDatabase } from './database'
import { type RecordFigures, withUnrecordedCards } from './record-figures'
import { hasStatsApiRecord } from './stats-api-credit'

/** How long the figures of a season are kept: a record is saved by hand, so they can wait. */
const keptFor = 5 * 60 * 1000

async function loadFigures(key: string): Promise<RecordFigures> {
  const [season = '', competition = 'all'] = key.split('|') as [string?, CompetitionChoice?]
  const only = competitionMembers(competition)
  const { db } = getDatabase()
  const [records, recorded] = await Promise.all([
    listSeasonRecords(db, season),
    readPlayerRecordStats(db, season, only === undefined ? undefined : [...only]),
  ])
  const played = records.filter((record) => record.status === 'played')
  const counted =
    only === undefined ? played : played.filter((record) => only.includes(record.competition as Competition))

  const known = counted.filter((record) => record.counted)
  // With line-ups of only some matches, a card of an incomplete line-up counts too (#2834).
  const unrecorded = await readUnrecordedCards(db, season, only === undefined ? undefined : [...only], {
    incompleteRecords: known.length > 0 && known.length < counted.length,
  })
  const players = unrecorded === undefined ? recorded : withUnrecordedCards(recorded, unrecorded)

  return {
    // The files of TheStatsAPI count the assists of which we don't know the goal (#2840).
    fromStatsApi:
      recorded.some((player) => player.assistMatches.some((match) => match.unplaced !== undefined)) ||
      hasStatsApiRecord(known.map((record) => record.recordSource)),
    goalsFor: known.reduce((total, record) => total + (record.goalsFor ?? 0), 0),
    known: known.length,
    maxMinutes: known.reduce((total, record) => total + (record.extraTime ? 120 : 90), 0),
    played: counted.length,
    players,
    seasonHasRecords: played.some((record) => record.counted),
    ...(unrecorded === undefined
      ? {}
      : {
          unrecorded: {
            carded: new Set(unrecorded.players.map((player) => player.playerId)),
            ...(unrecorded.fromRecordsOnly === true ? { fromRecordsOnly: true } : {}),
            unattributed: unrecorded.unattributed,
          },
        }),
  }
}

const seasonFigures = cacheForKey(keptFor, loadFigures)

/**
 * The figures of the players of a season from the match records that count
 * (`countsForPlayers`), for the competitions of the choice, and how many of the played matches
 * they rest on. The page asks only for a season it has found, so the cache holds a few keys.
 */
export function getSeasonRecordFigures(season: string, competition: CompetitionChoice): Promise<RecordFigures> {
  return seasonFigures(`${season}|${competition}`)
}

/**
 * Whether the season has a match record that counts, so the page Spelers has the cards
 * with the figures of the records and its bar the links to them. A season whose records can't
 * be read has none: the page logs the error, and the bar stays as it was without the cards.
 */
export async function seasonHasRecords(season: string): Promise<boolean> {
  try {
    return (await getSeasonRecordFigures(season, 'all')).seasonHasRecords
  } catch {
    return false
  }
}
