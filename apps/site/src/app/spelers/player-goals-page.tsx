import type { SearchParams } from '#src/season-page'

import { playerListMetadata, PlayerListPageView } from './player-list-page'

export { leftOutNote, unknownScorersNote } from './player-list-page'

export const playerGoalsMetadata = (slug: string) => playerListMetadata('goals', slug)

/** The page with every goal a player scored for us, per season and per match (#2525). */
export const PlayerGoalsPageView = (props: { searchParams: Promise<SearchParams>; slug: string }) =>
  PlayerListPageView({ kind: 'goals', ...props })
