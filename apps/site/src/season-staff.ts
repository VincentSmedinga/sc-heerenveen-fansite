import { listSeasonStaff } from '@fansite/db/queries'

import { cacheForKey } from './cache'
import { getDatabase } from './database'
import { forgetWithPlayerPages } from './player-cache'
import { squadKeptFor } from './season-squad'

/**
 * The staff of a season without the head coaches, for the card Staf on the page Spelers (see
 * `listSeasonStaff`). It is kept as long as the squad, so a change of the editors shows within
 * that time.
 */
export const getSeasonStaff = cacheForKey(squadKeptFor, (season: string) => listSeasonStaff(getDatabase().db, season))

forgetWithPlayerPages(getSeasonStaff.clear)
