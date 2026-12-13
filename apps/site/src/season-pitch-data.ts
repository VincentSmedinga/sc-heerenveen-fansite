import { readSeasonLineUps } from '@fansite/db/match-reports'

import { cacheForKey } from './cache'
import { getDatabase } from './database'

/** How long the line-ups of a season are kept: as long as the other figures of its reports. */
const keptFor = 5 * 60 * 1000

/**
 * The line-ups of the played matches of a season, for every choice of competition. The page
 * asks only for a season it has found, so the cache holds a few keys.
 */
export const getSeasonLineUps = cacheForKey(keptFor, (season) => readSeasonLineUps(getDatabase().db, season))
