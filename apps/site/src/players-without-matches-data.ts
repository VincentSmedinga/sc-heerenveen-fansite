import { findSquadCompleteness, listSeasonRoster } from '@fansite/db/queries'

import type { SeasonRoster } from './players-without-matches'

import { cacheForKey } from './cache'
import { type CompetitionChoice, competitionMembers } from './competition'
import { getDatabase } from './database'
import { reasonOf } from './errors'
import { logFailedPart } from './part-failure'
import { forgetWithPlayerPages } from './player-cache'
import { squadKeptFor } from './season-squad'

async function loadRoster(key: string): Promise<SeasonRoster> {
  const [season = '', choice = 'all'] = key.split('|')
  const { db } = getDatabase()
  const [completeness, players] = await Promise.all([
    findSquadCompleteness(db, season),
    listSeasonRoster(db, season, competitionMembers(choice as CompetitionChoice)),
  ])

  return { completeness, players }
}

const rosters = cacheForKey(squadKeptFor, loadRoster)

forgetWithPlayerPages(rosters.clear)

/**
 * The players of a season for the sentence with those who did not play, with who scored in the
 * competitions of the choice, or undefined when they could not be read (the error is logged):
 * the sentence is an extra, and the page is as it is without it. The caller asks for a season
 * it has found, so the cache holds a few keys.
 */
export async function loadSeasonRoster(path: string, season: string, competition: CompetitionChoice) {
  try {
    return await rosters(`${season}|${competition}`)
  } catch (error) {
    logFailedPart(`Could not read the players of the season for ${path}: ${reasonOf(error)}`)

    return undefined
  }
}
