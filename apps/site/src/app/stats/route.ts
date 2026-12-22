import { createStatsHandler } from '#src/stats'

/** Takes a page view from public/stats.js and passes it on to GoatCounter (#2371). */
export const POST = createStatsHandler()
